const express = require('express');
const router = express.Router();
const Faculty = require('../models/Faculty');
const Subject = require('../models/Subject');
const Timetable = require('../models/Timetable');
const scheduler = require('../utils/scheduler');
const { analyzeTimetable } = require('../utils/analyzeTimetable');

// GET current timetable
router.get('/', async (req, res) => {
  try {
    const entries = await Timetable.find().populate('subject faculty').sort({ day: 1, slotIndex: 1 });
    res.json(entries);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET analysis for current timetable (does not regenerate)
router.get('/analysis', async (req, res) => {
  try {
    const entries = await Timetable.find().populate('subject faculty').sort({ day: 1, slotIndex: 1 });
    const plain = entries.map(e => ({ day: e.day, time: e.time, subject: (e.subject && (e.subject.name || e.subject)) || String(e.subject), faculty: (e.faculty && (e.faculty.name || e.faculty)) || String(e.faculty), slotIndex: e.slotIndex }));
    let analysis = null;
    try {
      analysis = await analyzeTimetable(plain);
    } catch (err) {
      analysis = { error: String(err) };
    }
    res.json({ ok: true, analysis });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET diagnostics for subject/faculty mismatches
router.get('/diagnostics', async (req, res) => {
  try {
    const subjects = await Subject.find();
    const faculties = await Faculty.find();

    const subjMap = new Map(subjects.map(s => [s._id.toString(), s]));
    const facMap = new Map(faculties.map(f => [f._id.toString(), f]));

    const entriesRaw = await Timetable.find();
    const entriesPop = await Timetable.find().populate('subject faculty').sort({ day: 1, slotIndex: 1 });
    const popMap = new Map(entriesPop.map(e => [e._id.toString(), e]));

    const report = entriesRaw.map(e => {
      const id = e._id.toString();
      const subjId = e.subject ? String(e.subject) : null;
      const facId = e.faculty ? String(e.faculty) : null;
      const pop = popMap.get(id) || {};

      const subjIsSubject = subjId ? subjMap.has(subjId) : false;
      const subjIsFaculty = subjId ? facMap.has(subjId) : false;
      const facIsFaculty = facId ? facMap.has(facId) : false;
      const facIsSubject = facId ? subjMap.has(facId) : false;

      const problems = [];
      let suggestedFix = null;

      if (!subjId) problems.push('subject_missing');
      if (!facId) problems.push('faculty_missing');

      if (subjIsFaculty && facIsSubject) {
        problems.push('swapped_ids');
        suggestedFix = { action: 'swap', subjectId: subjId, facultyId: facId };
      } else {
        if (subjIsFaculty) problems.push('subject_points_to_faculty');
        if (!subjIsSubject && !subjIsFaculty) problems.push('subject_unknown_id');
        if (facIsSubject) problems.push('faculty_points_to_subject');
        if (!facIsFaculty && !facIsSubject) problems.push('faculty_unknown_id');
      }

      return {
        id,
        day: e.day,
        time: e.time,
        rawSubjectId: subjId,
        rawFacultyId: facId,
        populatedSubjectName: pop.subject && (pop.subject.name || null),
        populatedFacultyName: pop.faculty && (pop.faculty.name || null),
        subjIsSubject,
        subjIsFaculty,
        facIsFaculty,
        facIsSubject,
        problems,
        suggestedFix
      };
    });

    const summary = { totalEntries: report.length, problemEntries: report.filter(r => r.problems.length > 0).length };

    res.json({ ok: true, summary, report, subjects: subjects.map(s => ({ id: s._id.toString(), name: s.name })), faculties: faculties.map(f => ({ id: f._id.toString(), name: f.name })) });
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

// POST /api/generate -> generate and persist timetable
router.post('/', async (req, res) => {
  try {
    const { options = {} } = req.body;
    const faculties = await Faculty.find();
    const subjects = await Subject.find();

    // Try scheduler with a few progressive option relaxations to avoid a hard 400 when possible
    const optionCandidates = [
      options,
      Object.assign({}, options, { slotsPerDay: 7 }),
      Object.assign({}, options, { slotsPerDay: 8 }),
      Object.assign({}, options, { slotsPerDay: 8, maxLecturesPerDay: 6 })
    ];

    let finalResult = null;
    let usedOptions = null;
    const errors = [];
    for (const opt of optionCandidates) {
      const attempt = await scheduler.generateTimetable({ faculties, subjects, options: opt });
      if (attempt.success) { finalResult = attempt; usedOptions = opt; break; }
      errors.push(attempt.error || 'unknown');
    }

    if (!finalResult) {
      // return helpful composite error
      return res.status(400).json({ error: `Unable to generate timetable. Attempts: ${errors.join(' | ')}` });
    }

    // replace existing timetable
    await Timetable.deleteMany({});
    const docs = finalResult.schedule.map(item => ({
      day: item.day,
      time: item.time,
      subject: item.subject,
      faculty: item.faculty,
      slotIndex: item.slotIndex
    }));
    await Timetable.insertMany(docs);

    const entries = await Timetable.find().populate('subject faculty').sort({ day: 1, slotIndex: 1 });
    // Run AI analysis (Gemini) on the generated timetable
    let analysis = null;
    try {
      // send a lightweight plain object array to Gemini (avoid mongoose objects)
      const plain = entries.map(e => ({ day: e.day, time: e.time, subject: (e.subject && (e.subject.name || e.subject)) || String(e.subject), faculty: (e.faculty && (e.faculty.name || e.faculty)) || String(e.faculty), slotIndex: e.slotIndex }));
      analysis = await analyzeTimetable(plain);
    } catch (err) {
      analysis = { error: String(err) };
    }

    const responsePayload = { ok: true, timetable: entries, analysis };
    if (finalResult.warnings) responsePayload.warnings = finalResult.warnings;
    if (usedOptions) responsePayload.usedOptions = usedOptions;
    res.json(responsePayload);
  } catch (err) {
    console.error('generate error', err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
