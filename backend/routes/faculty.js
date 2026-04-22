const express = require('express');
const router = express.Router();
const Faculty = require('../models/Faculty');

router.get('/', async (req, res) => {
  try {
    const list = await Faculty.find().populate('subjects');
    res.json(list);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const { name, subjects = [], maxHours = 20 } = req.body;
    const faculty = new Faculty({ name, subjects, maxHours });
    await faculty.save();
    const full = await Faculty.findById(faculty._id).populate('subjects');
    res.json(full);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const { name, subjects, maxHours } = req.body;
    const updated = await Faculty.findByIdAndUpdate(req.params.id, { name, subjects, maxHours }, { new: true }).populate('subjects');
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    await Faculty.findByIdAndDelete(req.params.id);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
