# CareerConnect AI
*Connecting Talent with Opportunities Through AI.*

MERN stack (MongoDB, Express, React, Node) job and internship portal with AI resume analysis and job matching.

## Roles
- **Student**: profile, resume, find/apply/save jobs, track applications, AI recommendations
- **Recruiter**: post jobs, manage applications, shortlist (later phase)
- **Admin**: manage users, recruiters, jobs (later phase)

## Roadmap (Student Section first)
| Step | What we build | Status |
|------|---------------|--------|
| 1 | Backend setup, User model, student register/login (JWT) | Done |
| 2 | Student profile APIs: personal info, skills, education | Next |
| 3 | Resume upload (multer) | |
| 4 | Jobs model + seed data, search and filters | |
| 5 | Apply, save jobs, My Applications + status tracking | |
| 6 | Resume Analyzer + skill extraction + recommendations (AI) | |
| 7 | React frontend: auth pages, dashboard layout, all 7 sections | |
| 8 | Settings, polish, deployment | |

## Run the backend
```bash
cd server
npm install
cp .env.example .env      # then edit values
npm run dev
```
Requires MongoDB running locally (or a MongoDB Atlas URI in `MONGO_URI`).

## Auth API (Step 1)
| Method | Endpoint | Body | Auth |
|--------|----------|------|------|
| POST | /api/auth/register | name, email, password | No |
| POST | /api/auth/login | email, password | No |
| GET | /api/auth/me | none | Bearer token |
