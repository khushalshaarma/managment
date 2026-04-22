const express = require('express');
const router = express.Router();
// node-fetch removed; this route is intentionally disabled
const Faculty = require('../models/Faculty');
const Subject = require('../models/Subject');
const Timetable = require('../models/Timetable');
const scheduler = require('../utils/scheduler');

// The old AI command parsing was removed. This route is intentionally disabled.
router.post('/', async (req, res) => {
  res.status(410).json({ error: 'AI command endpoint disabled. Use /api/generate for analysis.' });
});
module.exports = router;
