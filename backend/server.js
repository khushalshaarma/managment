const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const mongoose = require('mongoose');
dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 4000;

// Connect to MongoDB
const mongoUri = process.env.MONGO_URI || 'mongodb://localhost:27017/faculty_timetable';
mongoose.connect(mongoUri, { useNewUrlParser: true, useUnifiedTopology: true })
  .then(() => console.log('MongoDB connected'))
  .catch(err => console.error('MongoDB connection error', err));

// Mount routes
app.use('/api/faculty', require('./routes/faculty'));
app.use('/api/subjects', require('./routes/subjects'));
app.use('/api/generate', require('./routes/generate'));
app.use('/api/ai-command', require('./routes/ai'));

app.get('/', (req, res) => res.json({ status: 'Faculty Timetable API', version: '1.0' }));

app.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
});
