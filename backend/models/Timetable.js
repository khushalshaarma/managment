const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const TimetableSchema = new Schema({
  day: { type: String, required: true },
  time: { type: String, required: true },
  subject: { type: Schema.Types.ObjectId, ref: 'Subject', required: true },
  faculty: { type: Schema.Types.ObjectId, ref: 'Faculty', required: true },
  slotIndex: { type: Number }
}, { timestamps: true });

module.exports = mongoose.model('Timetable', TimetableSchema);
