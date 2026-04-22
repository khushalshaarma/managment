const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const FacultySchema = new Schema({
  name: { type: String, required: true },
  subjects: [{ type: Schema.Types.ObjectId, ref: 'Subject' }],
  maxHours: { type: Number, default: 20 }
}, { timestamps: true });

module.exports = mongoose.model('Faculty', FacultySchema);
