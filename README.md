# AI Question Generator

[![React](https://img.shields.io/badge/React-18-149eca?logo=react&logoColor=white)](https://react.dev/)
[![Node.js](https://img.shields.io/badge/Node.js-ESM-339933?logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![Express](https://img.shields.io/badge/Express-4-000000?logo=express&logoColor=white)](https://expressjs.com/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-47A248?logo=mongodb&logoColor=white)](https://www.mongodb.com/)
[![Groq](https://img.shields.io/badge/AI-Groq-F55036)](https://groq.com/)

A full-stack application for organizing subjects and question banks, generating questions with Groq, and assembling question papers.

**Repository:** [piyushhh-04/Ai-Question-Generator](https://github.com/piyushhh-04/Ai-Question-Generator)

## Project Overview

AI Question Generator provides a browser-based workspace for creating and managing educational questions and papers. Signed-in users can keep their own subjects, topics, and questions, then assemble papers manually or ask the application to select questions from their bank. Groq-powered question generation is available when a Groq API key is configured; manual question entry and paper creation do not depend on that integration.

## Problem Statement

Preparing assessments involves maintaining a reusable question bank and selecting questions that fit a subject, question type, and marks budget. This project brings those tasks into one interface, with optional AI-assisted question drafting and paper assembly from saved questions.

## Key Features

- Register and sign in with an email and password.
- Dashboard with subject, question, and paper counts, a chart, and recent papers.
- Create subjects with optional codes and descriptions; add topics to a subject.
- Create questions manually as multiple-choice, short-answer, long-answer, or true/false.
- Filter the question list by subject and question type.
- Generate questions through the Groq API with a selected subject, optional topic text, type, count, and marks.
- Create a paper by selecting questions or by randomly selecting from the saved question bank using a question-type mix and marks budget.
- Browse saved papers and expand them to view their questions.
- Keep subjects, questions, and papers scoped to the signed-in user.

## Technology Stack

| Area | Technologies |
| --- | --- |
| Frontend | React 18, React Router, Vite, Tailwind CSS, Recharts |
| Backend | Node.js (ES modules), Express 4 |
| Database | MongoDB with Mongoose |
| Authentication | JSON Web Tokens (`jsonwebtoken`), password hashing with `bcryptjs` |
| Validation and middleware | `express-validator`, `cors`, `dotenv` |
| AI integration | Groq Chat Completions API; configured model defaults to `llama-3.1-8b-instant` |

## System Architecture

```mermaid
flowchart LR
    Browser["Browser<br/>React + Vite"] -->|" /api requests<br/>Bearer token "| API["Express API"]
    API -->|"Mongoose models"| DB[("MongoDB")]
    API -->|"Question generation<br/>when configured"| Groq["Groq API"]
    Vite["Vite dev server"] -. "proxies /api to :5001" .-> API
```

In local development, the Vite server runs on port `5173` and proxies `/api` requests to the Express server on port `5001`. The backend connects to MongoDB before registering its API routes and starting to listen.

## Application Workflow

```mermaid
flowchart TD
    A["Register or sign in"] --> B["Create a subject"]
    B --> C["Optionally organize it with topics"]
    C --> D{"Add questions"}
    D -->|"Manual entry"| E["Save questions to the bank"]
    D -->|"AI generation + Groq key"| E
    E --> F{"Build a paper"}
    F -->|"Choose questions"| G["Save paper"]
    F -->|"Auto-generate"| H["Select randomly by type within marks budget"]
    H --> G
    G --> I["View paper and its questions"]
```

The auto-generation action builds a paper from questions already in the selected subject; it does not call the AI provider. AI question generation is a separate operation on the Questions page.

## Project Structure

```text
.
├── backend/
│   ├── middleware/
│   │   └── auth.js
│   ├── models/
│   │   ├── Paper.js
│   │   ├── Question.js
│   │   ├── Subject.js
│   │   ├── Topic.js
│   │   └── User.js
│   ├── routes/
│   │   ├── auth.js
│   │   ├── papers.js
│   │   ├── questions.js
│   │   ├── subjects.js
│   │   └── users.js
│   ├── .env.example
│   ├── package-lock.json
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   └── Layout.jsx
│   │   ├── context/
│   │   │   └── AuthContext.jsx
│   │   ├── lib/
│   │   │   └── api.js
│   │   ├── pages/
│   │   │   ├── CreatePaper.jsx
│   │   │   ├── Dashboard.jsx
│   │   │   ├── Login.jsx
│   │   │   ├── Papers.jsx
│   │   │   ├── Questions.jsx
│   │   │   ├── Register.jsx
│   │   │   └── Subjects.jsx
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── index.html
│   ├── package-lock.json
│   ├── package.json
│   ├── postcss.config.js
│   ├── tailwind.config.js
│   └── vite.config.js
├── scripts/
│   └── start.sh
├── .gitignore
└── 00_START_HERE_FIRST.md
```

## Prerequisites

- Node.js 18 or later and npm.
- A MongoDB instance, either local or hosted on MongoDB Atlas.
- A Groq API key only if you want to use AI question generation.

## Installation and Setup

Clone the repository and install dependencies for each application:

```bash
git clone https://github.com/piyushhh-04/Ai-Question-Generator.git
cd Ai-Question-Generator

cd backend
npm install
cp .env.example .env
```

Edit `backend/.env` with your MongoDB connection string and a private JWT secret. Add a Groq API key if you plan to use AI generation. The variable names and defaults are listed below.

In a second terminal, install the frontend dependencies:

```bash
cd Ai-Question-Generator/frontend
npm install
```

The optional `bash scripts/start.sh` script installs dependencies in both directories and prints the commands to start each server. It does not create or configure `backend/.env`.

## Environment Variables

Set these in `backend/.env`. The backend loads that specific file at startup.

| Variable | Required | Default / example | Purpose |
| --- | --- | --- | --- |
| `PORT` | No | `5001` | Port used by the Express API. |
| `MONGODB_URI` | No | `mongodb://localhost:27017/ai-question-generator` | MongoDB connection string. |
| `JWT_SECRET` | **Yes** | No default; set a private random value of at least 16 characters. | Signs and verifies login tokens. The server exits if it is missing or shorter than 16 characters. |
| `GROQ_API_KEY` | Only for AI generation | No default | Groq API key used by the backend. Keep it out of frontend code and version control. |
| `GROQ_MODEL` | No | `llama-3.1-8b-instant` | Model identifier sent to the Groq Chat Completions API. |
| `FRONTEND_ORIGIN` | No | `http://localhost:5173` | Browser origin allowed by the backend CORS configuration. |

Example configuration (replace placeholders locally; do not commit secrets):

```dotenv
PORT=5001
MONGODB_URI=mongodb://localhost:27017/ai-question-generator
JWT_SECRET=replace-with-a-random-secret-of-at-least-16-characters
GROQ_API_KEY=your-groq-api-key
GROQ_MODEL=llama-3.1-8b-instant
FRONTEND_ORIGIN=http://localhost:5173
```

The committed `backend/.env.example` includes placeholders for `GROQ_API_KEY` and `GROQ_MODEL`. `FRONTEND_ORIGIN` is supported by the server but is not currently listed there; its default matches the Vite development server.

## Running the Application Locally

Start the backend from the `backend` directory:

```bash
npm run dev
```

The development command uses Node's watch mode. The server connects to MongoDB before listening on `http://localhost:5001`.

Start the frontend from the `frontend` directory in another terminal:

```bash
npm run dev
```

Open [http://localhost:5173](http://localhost:5173), register an account, and create a subject before adding questions or papers.

For a frontend production build:

```bash
cd frontend
npm run build
npm run preview
```

The backend also has an `npm start` script (`node server.js`). No deployment configuration is included in the repository.

## API Endpoints

All routes are prefixed with `/api`. Endpoints marked **Protected** require `Authorization: Bearer <token>`. Register and login return a JWT with a seven-day expiry.

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Returns API status and a timestamp. |
| `POST` | `/api/auth/register` | Public | Register with `name`, `email`, and `password`; returns account details and a token. |
| `POST` | `/api/auth/login` | Public | Sign in with `email` and `password`; returns account details and a token. |
| `GET` | `/api/users/me` | Protected | Return the authenticated user's profile (excluding the password hash). |
| `GET` | `/api/subjects` | Protected | List the authenticated user's subjects. |
| `POST` | `/api/subjects` | Protected | Create a subject; `name` is required; `code` and `description` are optional. |
| `GET` | `/api/subjects/:id/topics` | Protected | List topics for an owned subject. |
| `POST` | `/api/subjects/:id/topics` | Protected | Add a topic with a `name` to an owned subject. |
| `GET` | `/api/questions` | Protected | List the authenticated user's questions. Optional query filters: `subject`, `type`, `topic`, and `difficulty`. |
| `POST` | `/api/questions` | Protected | Create a question in the user's subject. Supports `mcq`, `short`, `long`, and `true-false`. |
| `POST` | `/api/questions/generate` | Protected | Generate and save questions using Groq. Accepts `subjectId` or a subject name, and optional `topic`, `type`, `count`, and `marks`. |
| `GET` | `/api/papers` | Protected | List the authenticated user's papers, with populated subject and question data. |
| `POST` | `/api/papers` | Protected | Create a paper from selected question IDs. |
| `POST` | `/api/papers/auto-generate` | Protected | Create a paper by selecting existing questions based on the requested question-type counts and available marks. |
| `GET` | `/api/papers/:id` | Protected | Return one of the authenticated user's papers with populated references. |

The API validates submitted data and returns JSON. Protected endpoints use the token issued at registration or login. For AI generation, a missing or invalid Groq configuration causes the generation request to fail; other question-bank features remain separate from this integration.

## Database Architecture

MongoDB documents are modeled with Mongoose. ObjectId references connect related records, and the models use creation/update timestamps.

| Model / collection | Main fields | Relationships |
| --- | --- | --- |
| `User` | Name, email, password hash, role | Owns subjects, questions, and papers through their `createdBy` references. |
| `Subject` | Name, optional code and description | References its creator (`User`). |
| `Topic` | Name | References a subject (`Subject`). |
| `Question` | Text, type, marks, options, correct answer, difficulty | References a subject, optional topic, and creator. |
| `Paper` | Title, total marks, duration | References a subject, an array of questions, and creator. |

Question types are `mcq`, `short`, `long`, and `true-false`; difficulty values are `easy`, `medium`, and `hard`. A user's subject, question, and paper lists are queried using that user's ID. A topic belongs to a subject and does not have a separate creator field.

## Authentication and Security

- Passwords are hashed with `bcryptjs` (10 salt rounds) before persistence.
- JWTs are signed with `JWT_SECRET` and expire after seven days.
- The frontend stores the JWT and basic user details in browser `localStorage`, then sends the token in the `Authorization` header for API calls.
- Express middleware verifies the token and loads the corresponding user for protected routes.
- The API scopes subject, question, and paper operations to the authenticated user; it also checks ownership when a paper references a subject or questions.
- Registration requires a password of at least six characters. The server requires `JWT_SECRET` to be at least 16 characters.
- CORS allows the configured `FRONTEND_ORIGIN`; JSON request bodies are limited to 100 KB.

The application defines `admin`, `teacher`, and `student` role values, with newly registered users defaulting to `teacher`. The current routes do not implement separate role-based permissions; authenticated access is not differentiated by role.

## Screenshots

Screenshots are not currently included in the repository. Add real application captures here when available:

| Dashboard | Subjects and question bank | Paper creation |
| --- | --- | --- |
| _Screenshot pending_ | _Screenshot pending_ | _Screenshot pending_ |

## Future Enhancements

These are ideas for future work, not features currently implemented:

- Add edit and delete workflows for subjects, topics, questions, and papers.
- Export papers to printable formats and provide a separate answer key.
- Add role-specific permissions and student-facing paper workflows.
- Add automated backend and frontend tests.
- Add pagination and richer search for large question banks.

## Author

**Piyush** — [GitHub profile](https://github.com/piyushhh-04)

Project repository: [github.com/piyushhh-04/Ai-Question-Generator](https://github.com/piyushhh-04/Ai-Question-Generator)
