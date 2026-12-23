# CareerConnect AI

**Connecting Talent with Opportunities Through AI**

A full-stack MERN job and internship portal with three roles, a resume analyzer and skill-based job recommendations.

## Roles

| Role | How the account is made | Home page | What they can do |
| --- | --- | --- | --- |
| Student | Register page ("I am a student") | `/dashboard` | Build a profile, upload a resume, search and save jobs, apply, track applications, analyze a resume, get recommended jobs |
| Recruiter | Register page ("I am hiring") | `/recruiter` | Set up a company, post and manage jobs, review applicants with match scores, change application status |
| Admin | `npm run create-admin` only | `/admin` | See platform statistics, manage users, verify recruiters, moderate jobs |

Admins can never be created through the website.

## Progress

| Part | What we built | Status |
| --- | --- | --- |
| Student | Auth, profile, resume upload, jobs and filters, apply and save, resume analyzer, recommendations, dashboard | Done |
| Recruiter | Company profile, post/edit/close/delete jobs, applicants list and detail, status changes with notes | Done |
| Admin | Overview statistics, user management, recruiter verification, job moderation, first-admin script | Done |
| Deployment | Single Render service with MongoDB Atlas | Done |

## Tech stack

- **Frontend:** React 18, Vite, React Router, plain CSS
- **Backend:** Node.js, Express, Mongoose
- **Database:** MongoDB (Atlas in production)
- **Auth:** JWT in the `Authorization: Bearer` header, passwords hashed with bcrypt
- **Files:** multer for resume upload, pdf-parse and mammoth for reading PDF and DOCX resumes

## Run it locally

Backend:

```bash
cd server
npm install
cp .env.example .env      # then edit the values
npm run dev
```

Frontend (second terminal):

```bash
cd client
npm install
npm run dev
```

`server/.env` needs `MONGO_URI`, `JWT_SECRET`, `CLIENT_URL` and `PORT`. Use a local MongoDB or a MongoDB Atlas connection string.

## Create the first admin

From the `server` folder (PowerShell):

```powershell
$env:ADMIN_NAME="Your Name"; $env:ADMIN_EMAIL="admin@example.com"; $env:ADMIN_PASSWORD="a-strong-password"
npm run create-admin
```

If the email already exists, that account becomes an admin and gets the new password.

## Auth API

| Method | Endpoint | Body | Auth |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | name, email, password (recruiters also send `role: "recruiter"` and `companyName`) | No |
| POST | `/api/auth/login` | email, password | No |
| GET | `/api/auth/me` | none | Bearer token |
## Student API

Everything under `/api/student`, `/api/applications` and `/api/saved` needs a student token. The jobs list is public: if a valid token is sent, each job also shows whether it is saved and whether the student applied.

### Profile and account (`/api/student`)

| Method | Endpoint | What it does |
| --- | --- | --- |
| GET | `/api/student/overview` | Dashboard summary |
| GET / PUT | `/api/student/profile` | Read or update personal info (phone, headline, about) |
| POST | `/api/student/skills` | Add skills |
| DELETE | `/api/student/skills/:skill` | Remove a skill |
| POST | `/api/student/education` | Add an education entry |
| PUT / DELETE | `/api/student/education/:eduId` | Edit or delete an education entry |
| PUT | `/api/student/preferences` | Update job preferences |
| PUT | `/api/student/account/password` | Body `{ currentPassword, newPassword }` (at least 6 characters) |
| DELETE | `/api/student/account` | Deactivate the account |

### Jobs (`/api/jobs`, public)

| Method | Endpoint | What it does |
| --- | --- | --- |
| GET | `/api/jobs/meta/filters` | Values for the filter dropdowns |
| GET | `/api/jobs` | Search and filter jobs |
| GET | `/api/jobs/:id` | One job |

### Applications (`/api/applications`)

| Method | Endpoint | What it does |
| --- | --- | --- |
| POST | `/api/applications` | Apply to a job |
| GET | `/api/applications` | My applications |
| GET | `/api/applications/:id` | One application with its status history |
| DELETE | `/api/applications/:id` | Withdraw an application |

### Saved jobs (`/api/saved`)

| Method | Endpoint | What it does |
| --- | --- | --- |
| GET | `/api/saved` | My saved jobs |
| POST | `/api/saved/:jobId` | Save a job |
| DELETE | `/api/saved/:jobId` | Remove a saved job |

Resume upload and the resume analyzer are in `resumeRoutes.js` and `aiRoutes.js`. Send me those two files if you want them listed too.
## Recruiter API

All routes need a recruiter token. A recruiter can only see and change their own company, jobs and applicants.

| Method | Endpoint | What it does |
| --- | --- | --- |
| GET / PUT | `/api/recruiter/company` | Read or update the company profile |
| GET | `/api/recruiter/overview` | Job and applicant counts, recent applicants, top jobs |
| GET / POST | `/api/recruiter/jobs` | List own jobs, or post a new one |
| GET / PUT / DELETE | `/api/recruiter/jobs/:id` | Read, edit, or delete a job (delete only when it has no applications) |
| PUT | `/api/recruiter/jobs/:id/status` | Close or reopen a job |
| GET | `/api/recruiter/applications` | Applicants. Query: `job`, `status`, `sort` (`newest` or `match`), `page` |
| GET | `/api/recruiter/applications/:id` | One applicant with match breakdown and status history |
| PUT | `/api/recruiter/applications/:id/status` | Body `{ status, note }` |
| GET | `/api/recruiter/applications/:id/resume` | Download the applicant's resume |

## Admin API

All routes need an admin token.

| Method | Endpoint | What it does |
| --- | --- | --- |
| GET | `/api/admin/overview` | User, job and application totals, newest accounts and jobs |
| GET | `/api/admin/users` | List users. Query: `search`, `role`, `status`, `page`, `limit` |
| GET | `/api/admin/users/:id` | One user with their activity |
| PUT | `/api/admin/users/:id/status` | Body `{ isActive }`. Deactivating a recruiter also closes their jobs. Admins cannot be changed. |
| PUT | `/api/admin/users/:id/verified` | Body `{ verified }` (recruiters only) |
| GET | `/api/admin/jobs` | List all jobs. Query: `search`, `state`, `recruiter`, `page`, `limit` |
| PUT | `/api/admin/jobs/:id/status` | Body `{ isActive }` |
| DELETE | `/api/admin/jobs/:id` | Delete a job that has no applications |
| PUT | `/api/admin/account/password` | Body `{ currentPassword, newPassword }` |

## Deploy on Render

One service serves both the API and the built React app.

- Build command: `npm run build`
- Start command: `npm start`
- Environment: `NODE_ENV=production`, `MONGO_URI`, `JWT_SECRET`, `CLIENT_URL`, `NODE_VERSION`

Render's free plan has a temporary disk, so uploaded resumes can disappear when the service restarts.