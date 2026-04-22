Backend API for Faculty Workload & Timetable Management System

Environment variables (.env):
- MONGO_URI - MongoDB connection string
- PORT - server port (default 4000)
- GEMINI_API_KEY - (optional) Google Gemini / Generative Language API key (Bearer token)

Endpoints:
- GET /api/faculty
- POST /api/faculty
- PUT /api/faculty/:id
- DELETE /api/faculty/:id
- GET /api/subjects
- POST /api/subjects
- PUT /api/subjects/:id
- DELETE /api/subjects/:id
- GET /api/generate - fetch timetable
- POST /api/generate - generate new timetable
- POST /api/ai-command - parse/execute AI text commands
