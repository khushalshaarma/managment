const { GoogleGenAI } = require('@google/genai');

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }

async function analyzeTimetable(timetable) {
  try {
    console.log('Using NEW Gemini SDK');

    if (!process.env.GEMINI_API_KEY) return { error: 'GEMINI_API_KEY not configured' };

    const prompt = `You are an expert timetable analyst. You will be given a JSON array named "timetable" where each entry has at least these fields: { day, time, subject, faculty, slotIndex }.

Analyze the timetable thoroughly and return STRICT JSON only (no prose, no markdown, no backticks) with the following schema:

{
  "balance": {
    "perDay": { "Monday": 0, "Tuesday": 0, "Wednesday": 0, "Thursday": 0, "Friday": 0, "Saturday": 0 },
    "perFaculty": {},
    "notes": "brief note"
  },
  "issues": [ { "type": "faculty_overload|clustering|gap|unassigned", "message": "short description", "detail": {} } ],
  "suggestions": [ "short suggestion strings" ],
  "verdict": "OK|IMPROVE|REGENERATE",
  "summary": "one sentence"
}

Provide concrete, actionable suggestions and identify problematic days/faculty if any. Use the provided 'timetable' JSON to compute counts.

Return only JSON. Timetable: ${JSON.stringify(timetable)}`;

    // Use the new SDK. Try a small list of preferred models (allow override via GEMINI_MODEL).
    const preferred = [process.env.GEMINI_MODEL, 'gemini-2.5-flash', 'gemini-2.0-flash', 'gemini-1.5-flash'].filter(Boolean);
    let response = null;
    let lastErr = null;
    let usedModel = null;

    const rateLimited = [];
    const transientFailed = [];
    const otherFailed = [];

    const MAX_RETRIES = Number(process.env.GENAI_MAX_RETRIES) || 3; // per-model attempts
    const BACKOFF_BASE_MS = Number(process.env.GENAI_BACKOFF_MS) || 1000;

    function parseRetrySecFromErr(e) {
      try {
        const details = e?.details || e?.error?.details || (e?.error && e.error.details);
        if (Array.isArray(details)) {
          for (const d of details) {
            if (!d) continue;
            const t = d['@type'] || d.type || '';
            if (String(t).includes('RetryInfo')) {
              if (typeof d.retryDelay === 'string') {
                const m = d.retryDelay.match(/(\d+(?:\.\d+)?)s/);
                if (m) return parseFloat(m[1]);
              } else if (d.retryDelay && typeof d.retryDelay.seconds !== 'undefined') {
                return Number(d.retryDelay.seconds);
              }
            }
          }
        }
      } catch (ex) {
        // ignore parse errors
      }
      // fallback: try to parse message like 'Please retry in 20.4s' or 'retry in 20s'
      const m = String(e || '').match(/retry\s*(?:in)?\s*(\d+(?:\.\d+)?)s/i);
      if (m) return parseFloat(m[1]);
      return null;
    }

    function isModelNotFound(e) {
      const msg = String(e || '');
      return /not found|NOT_FOUND|is not found|not supported/i.test(msg) || (e && e?.error && e.error.code === 404);
    }

    function isRateLimitErr(e) {
      const msg = String(e || '');
      return /RESOURCE_EXHAUSTED|quota exceeded|exceeded your current quota|429|QuotaFailure|generate_content_free_tier_requests/i.test(msg) || (e && e?.error && e.error.code === 429);
    }

    function isTransientErr(e) {
      const msg = String(e || '');
      return /UNAVAILABLE|503|temporarily unavailable|high demand|timeout|ETIMEDOUT|ECONNRESET|EAI_AGAIN|network error|temporarily unavailable/i.test(msg) || (e && e?.error && e.error.code === 503);
    }

    // Try each preferred model with retries for transient errors. If a model is rate-limited
    // or not found, move to the next model and record the condition for diagnostics.
    for (const modelId of preferred) {
      for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
        try {
          console.log(`Attempting Gemini model: ${modelId} (attempt ${attempt + 1}/${MAX_RETRIES})`);
          response = await ai.models.generateContent({ model: modelId, contents: prompt });
          usedModel = modelId;
          break;
        } catch (err) {
          lastErr = err;
          const msg = String(err || '');

          if (isModelNotFound(err)) {
            console.warn(`Model ${modelId} not available: ${msg}`);
            otherFailed.push({ model: modelId, reason: 'not_found', msg });
            break; // try next model
          }

          if (isRateLimitErr(err)) {
            const retrySec = parseRetrySecFromErr(err);
            rateLimited.push({ model: modelId, retrySec, msg });
            console.warn(`Model ${modelId} rate-limited: ${msg}` + (retrySec ? ` (retry in ${retrySec}s)` : ''));
            break; // try next model
          }

          if (isTransientErr(err)) {
            if (attempt < MAX_RETRIES - 1) {
              const delayMs = BACKOFF_BASE_MS * Math.pow(2, attempt) + Math.floor(Math.random() * 500);
              console.warn(`Transient error for model ${modelId}: ${msg}. Retrying in ${delayMs}ms (attempt ${attempt + 1})`);
              await sleep(delayMs);
              continue; // retry same model
            } else {
              transientFailed.push({ model: modelId, msg });
              console.warn(`Transient failure after ${MAX_RETRIES} attempts for ${modelId}: ${msg}`);
              break; // move to next model
            }
          }

          // Unknown/unhandled error: rethrow so caller can see stack.
          otherFailed.push({ model: modelId, msg });
          throw err;
        }
      }
      if (response) break;
    }

    // If no response yet but we observed rate limits, wait the earliest suggested delay and retry once across preferred models.
    if (!response && rateLimited.length > 0) {
      const earliest = rateLimited.reduce((acc, r) => (r.retrySec != null ? Math.min(acc, r.retrySec) : acc), Infinity);
      const waitSec = Number.isFinite(earliest) ? earliest : 5;
      console.log(`Rate-limited: waiting ${waitSec}s before a single retry cycle across preferred models...`);
      await sleep(Math.ceil(waitSec * 1000 + Math.random() * 500));
      for (const modelId of preferred) {
        try {
          console.log('Retrying (post-rate-limit) Gemini model:', modelId);
          response = await ai.models.generateContent({ model: modelId, contents: prompt });
          usedModel = modelId;
          break;
        } catch (err2) {
          lastErr = err2;
          console.warn(`Retry (post-rate-limit) failed for ${modelId}: ${String(err2)}`);
          continue;
        }
      }
    }

    if (!response) {
      // Try listing available models to help debugging and return helpful info.
      try {
        console.log('No preferred model worked; listing available models...');
        const pager = await ai.models.list({ config: { pageSize: 200 } });
        const models = [];
        for await (const m of pager) models.push(m);
        return { error: 'No available Gemini model from preferred list', lastError: String(lastErr), rateLimited, transientFailed, otherFailed, availableModels: models.map((m) => m.name || m.displayName) };
      } catch (listErr) {
        return { error: 'No available Gemini model and failed to list models', lastError: String(lastErr), listError: String(listErr), rateLimited, transientFailed, otherFailed };
      }
    }

    console.log('AI response received', usedModel ? `(model: ${usedModel})` : '');

    // Extract text from common shapes
    let out = null;
    if (response == null) out = null;
    else if (typeof response === 'string') out = response;
    else if (response.text) out = response.text;
    else if (response.output && response.output_text) out = response.output_text;
    else if (response.output && Array.isArray(response.output) && response.output[0] && response.output[0].content) out = response.output[0].content;
    else if (response.candidates && Array.isArray(response.candidates) && response.candidates[0]) out = response.candidates[0].content || JSON.stringify(response.candidates[0]);
    else out = JSON.stringify(response);

    if (!out) return { error: 'Empty response from Gemini SDK', raw: response };

    // Clean fences and trim
    out = String(out).replace(/```json/g, '').replace(/```/g, '').trim();

    // try to extract JSON
    const m = out.match(/(\{[\s\S]*\}|\[[\s\S]*\])/);
    if (!m) return { parseError: 'No JSON found in model response', raw: out };

    try {
      const parsed = JSON.parse(m[0]);
      return parsed;
    } catch (err) {
      return { parseError: String(err), raw: out };
    }
  } catch (err) {
    return { error: String(err) };
  }
}

module.exports = { analyzeTimetable };
