// FINAL POLISHED TIMETABLE GENERATOR (BALANCED + FULL LOOK)

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const TIMES = ['09:00', '10:00', '11:00', '12:00', '14:00', '15:00'];

function normalizeFaculties(faculties) {
  return faculties.map(f => {
    // Normalize subject references to plain id strings. Support cases where
    // `f.subjects` may contain ObjectIds, strings, or populated Subject docs.
    const subjIds = (f.subjects || []).map(s => {
      if (!s) return null;
      if (typeof s === 'string') return s;
      if (s._id) return s._id.toString();
      try { return s.toString(); } catch (e) { return String(s); }
    }).filter(Boolean);

    return {
      id: f._id.toString(),
      name: f.name,
      subjects: subjIds,
      maxHours: f.maxHours || 20
    };
  });
}

function normalizeSubjects(subjects) {
  return subjects.map(s => ({
    id: s._id.toString(),
    name: s.name,
    hoursPerWeek: s.hoursPerWeek
  }));
}

function shuffle(arr) {
  return arr.sort(() => Math.random() - 0.5);
}

function isSameAsPrevious(grid, dayIdx, slotIdx, subjectId) {
  if (slotIdx === 0) return false;
  return grid[dayIdx][slotIdx - 1]?.subject === subjectId;
}

async function generateTimetable({ faculties, subjects }) {
  try {
    const facs = normalizeFaculties(faculties);
    const subs = normalizeSubjects(subjects);
    const warnings = [];

    const daysUsed = DAYS;
    const SLOTS_PER_DAY = TIMES.length;

    const totalRequired = subs.reduce((a, b) => a + b.hoursPerWeek, 0);
    const totalCells = daysUsed.length * SLOTS_PER_DAY;

    // 🎯 eligibility
    const eligible = {};
    subs.forEach(s => {
      eligible[s.id] = facs
        .filter(f => (f.subjects || []).includes(s.id))
        .map(f => f.id);
    });

    // If any subject has no assigned faculty, fall back to allowing any faculty
    // to teach it but record a warning. This avoids a hard failure when users
    // add subjects but forget to assign faculties via the UI.
    const missing = subs.filter(s => (eligible[s.id] || []).length === 0);
    if (missing.length > 0) {
      const names = missing.map(m => m.name || m.id).join(', ');
      warnings.push(`The following subjects have no assigned faculty and will be considered eligible for all faculties: ${names}. Consider assigning proper faculties to avoid mismatches.`);
      missing.forEach(s => {
        eligible[s.id] = facs.map(f => f.id);
      });
    }

    // quick pre-check: compute assigned hours based on faculty.subjects and warn if exceeding maxHours
    const subjById = {};
    subs.forEach(s => { subjById[s.id] = s });

    const assignedHours = {};
    facs.forEach(f => assignedHours[f.id] = 0);
    facs.forEach(f => {
      (f.subjects || []).forEach(sId => {
        const sObj = subjById[sId];
        if (sObj) assignedHours[f.id] += sObj.hoursPerWeek || 0;
      })
    });

    facs.forEach(f => {
      const a = assignedHours[f.id] || 0;
      if (a > f.maxHours) {
        warnings.push(`Faculty '${f.name}' has ${a} assigned hours via subject assignments but maxHours is ${f.maxHours}.`);
        // If any subject assigned to this faculty is exclusively eligible for them, scheduling is impossible
        const soleSubjects = (f.subjects || []).filter(sId => (eligible[sId] || []).length === 1 && eligible[sId][0] === f.id);
        if (soleSubjects.length > 0) {
          const names = soleSubjects.map(id => (subjById[id] && subjById[id].name) || id).join(', ');
          return { success: false, error: `Faculty '${f.name}' cannot cover subjects (${names}) — required ${a}h but max ${f.maxHours}.` };
        }
      }
    });

    // remaining
    const remaining = {};
    subs.forEach(s => remaining[s.id] = s.hoursPerWeek);

    // grid
    const grid = Array.from({ length: daysUsed.length }, () =>
      Array.from({ length: SLOTS_PER_DAY }, () => null)
    );

    // tracking
    const facultyDaily = {};
    const facultyWeekly = {};
    const dayLoad = Array(daysUsed.length).fill(0);

    facs.forEach(f => {
      facultyDaily[f.id] = Array(daysUsed.length).fill(0);
      facultyWeekly[f.id] = 0;
    });

    // 🎯 PERFECT BALANCE LIMITS
    const minPerDay = Math.floor(totalRequired / daysUsed.length);
    const maxPerDay = Math.ceil(totalRequired / daysUsed.length);
    // Max lectures a faculty can take per day (requirement)
    const MAX_LECTURES_PER_DAY_PER_FACULTY = 3;

    // 🔥 ROUND ROBIN
    function cellToCoord(idx) {
      const dayIdx = idx % daysUsed.length;
      const slotIdx = Math.floor(idx / daysUsed.length);
      return { dayIdx, slotIdx };
    }

    function sumRemaining() {
      return Object.values(remaining).reduce((a, b) => a + b, 0);
    }

    // Map of faculty -> maxHours
    const facultyMax = {};
    facs.forEach(f => { facultyMax[f.id] = f.maxHours || 20 });

    // Aliases for required tracking names
    const facultyDailyCount = facultyDaily;
    const facultyTotalCount = facultyWeekly;

    function canAssign(fId, dayIdx, slotIdx) {
      // daily limit
      if (facultyDailyCount[fId][dayIdx] >= MAX_LECTURES_PER_DAY_PER_FACULTY) return false;
      // overall weekly limit
      if (facultyTotalCount[fId] >= (facultyMax[fId] || 20)) return false;
      // ensure we don't overfill the day's desired load
      if (dayLoad[dayIdx] >= maxPerDay) return false;
      // previous slot check will be done by caller (needs slotIdx)
      return true;
    }

    function attempt(cellIdx) {
      if (sumRemaining() === 0) return true;
      if (cellIdx >= totalCells) return false;

      const { dayIdx, slotIdx } = cellToCoord(cellIdx);

      // 🔥 PRIORITY: fill underloaded days first
      if (dayLoad[dayIdx] < minPerDay) {
        // continue normally (priority auto achieved)
      }

      const shuffledSubs = shuffle(subs.slice());

      for (const s of shuffledSubs) {
        if (remaining[s.id] <= 0) continue;

        // Do not allow the same subject to be placed twice consecutively in same slot chain if previous subject is same
        if (isSameAsPrevious(grid, dayIdx, slotIdx, s.id)) continue;

        // If a subject already has a primary faculty assigned, prefer that faculty only
        // (enforces "each sub only one teacher"). We'll still backtrack and try alternatives
        // if that choice leads to dead-end.
        const primary = s._primaryFaculty || null;

        // Build candidate faculty list: if primary exists, try it first, otherwise try all eligible sorted by load
        let candidates = [];
        if (primary) {
          candidates = [primary, ...eligible[s.id].filter(id => id !== primary)];
        } else {
          candidates = eligible[s.id].slice();
        }

        // sort candidates by current total load (ascending), then by daily load for this day
        candidates.sort((a, b) => {
          const totalA = facultyTotalCount[a] || 0;
          const totalB = facultyTotalCount[b] || 0;
          if (totalA !== totalB) return totalA - totalB;
          const dayA = facultyDailyCount[a][dayIdx] || 0;
          const dayB = facultyDailyCount[b][dayIdx] || 0;
          if (dayA !== dayB) return dayA - dayB;
          return a.localeCompare(b);
        });

        for (const fId of candidates) {
          // enforce constraints prior to assignment
          if (!canAssign(fId, dayIdx, slotIdx)) continue;
          // no consecutive slots for same faculty
          if (slotIdx > 0 && grid[dayIdx][slotIdx - 1] && grid[dayIdx][slotIdx - 1].faculty === fId) continue;

          // track whether we set a new primary for this subject in this branch
          let assignedPrimary = false;
          if (!primary) {
            // set primary
            s._primaryFaculty = fId;
            assignedPrimary = true;
          }

          // assign
          grid[dayIdx][slotIdx] = { subject: s.id, faculty: fId };
          remaining[s.id]--;
          facultyDailyCount[fId][dayIdx]++;
          facultyTotalCount[fId]++;
          dayLoad[dayIdx]++;

          if (attempt(cellIdx + 1)) return true;

          // backtrack
          grid[dayIdx][slotIdx] = null;
          remaining[s.id]++;
          facultyDailyCount[fId][dayIdx]--;
          facultyTotalCount[fId]--;
          dayLoad[dayIdx]--;

          if (assignedPrimary) delete s._primaryFaculty;
        }
      }

      // allow empty only if safe
      if (sumRemaining() < (totalCells - cellIdx)) {
        if (attempt(cellIdx + 1)) return true;
      }

      return false;
    }

    const success = attempt(0);
    if (!success) {
      return { success: false, error: "Unable to generate timetable", warnings };
    }

    // output
    const schedule = [];

    for (let d = 0; d < daysUsed.length; d++) {
      for (let t = 0; t < SLOTS_PER_DAY; t++) {
        const cell = grid[d][t];
        if (cell) {
          schedule.push({
            day: daysUsed[d],
            time: TIMES[t],
            subject: cell.subject,
            faculty: cell.faculty,
            slotIndex: t
          });
        }
      }
    }

    return { success: true, schedule, warnings };

  } catch (err) {
    return { success: false, error: err.message };
  }
}

module.exports = { generateTimetable };
