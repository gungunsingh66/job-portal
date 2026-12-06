# Job Portal (MERN Stack)

A full-stack **MERN Job Portal** connecting **Job Seekers** and **Recruiters** through a role-based web application featuring dual-cookie JWT authentication, Zod request and environment validation, filtered and paginated job discovery, Cloudinary PDF resume management, and end-to-end application tracking.

---

## Live Deployment

| Service | Platform | URL |
| :--- | :--- | :--- |
| **Frontend** | Vercel | https://job-portal-self-beta.vercel.app |
| **Backend API** | Render | https://job-portal-backend-n86i.onrender.com |

> [!NOTE]
> - The Vercel frontend uses [vercel.json](frontend/vercel.json) rewrites so client-side React Router paths resolve cleanly on page reload.
> - Because the backend is hosted on Render's free tier, the first request after inactivity may experience a brief cold start; the frontend displays a cold-start notice after 4 seconds and automatically retries transient `GET` failures (`502`/`503`/`504`, network errors, or timeouts).

---

## Key Features

### Job Seekers
- Register (defaults to `jobseeker`) and log in via HTTP-only cookie sessions.
- Browse public job listings with debounced keyword search (title and company), dynamic location filtering, job type and experience-level filters, and server-backed pagination.
- View full job details, recruiter name, required skills, salary, and application status.
- Upload, view, replace, and delete a **PDF resume** (up to 5 MB) stored on Cloudinary.
- Apply to jobs using the profile's uploaded resume URL and an optional plain-text cover letter (up to 5,000 characters), with duplicate-application and self-application prevention.
- Track submitted applications and statuses (`Pending`, `Reviewed`, `Accepted`, `Rejected`) in **My Applications**.

### Recruiters
- Register and log in with the `recruiter` role.
- Create, edit, and delete job postings using a shared validated form with loading/error/retry handling and inline delete confirmation.
- Manage posted jobs from the **Recruiter Dashboard**.
- Review applicants per job, open applicant resumes, read submitted cover letters, and accept or reject pending applications.

### Platform & Security
- **Cookie-Based JWT Authentication:** Short-lived access tokens and rotated refresh tokens stored in `httpOnly` cookies (`SameSite=None; Secure` in production, `SameSite=Lax` in development/test).
- **Silent Session Hydration & Auto-Refresh:** `GET /api/v1/auth/session` restores sessions on page reload and rotates expired access tokens when a valid refresh token cookie is present; Axios intercepts expired-token `401` responses with single-flight refresh retry.
- **Validation & Authorization:** Zod validation for auth, job, application, and startup environment configuration; `verifyJWT`, role-based guards (`authorizeRoles`), MongoDB ObjectId validation, and recruiter ownership checks (`assertJobOwner`).
- **Hardening & File Safety:** Helmet security headers, disabled `X-Powered-By`, strict origin-allowlisted CORS, `16kb` JSON payload limit, endpoint rate limiting (`express-rate-limit`), and PDF verification by `.pdf` extension, `application/pdf` MIME type, and `%PDF-` magic-byte header.
- **Accessibility & Responsive UI:** Skip-to-content link, semantic landmarks, mobile drawer navigation with `Escape` handling, associated form labels, `aria-invalid`/`aria-describedby`/`role="alert"` error announcements, and accessible file upload controls.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, Vite 8, React Router v7, Redux Toolkit, React Redux, Axios, React Hook Form, Tailwind CSS v4 (`@tailwindcss/vite`), React Hot Toast, Lucide React |
| **Backend** | Node.js (v22+), Express 5, Mongoose 9, `jsonwebtoken`, `bcrypt`, Zod, Multer, Cloudinary, Helmet, `cookie-parser`, `cors`, `express-rate-limit`, `dotenv` |
| **Database & Storage** | MongoDB, Cloudinary (PDF resumes) |
| **Testing & Linting** | Vitest, React Testing Library, `jsdom`, `oxlint` |
| **Hosting** | Vercel (Frontend), Render (Backend) |

---

## Project Structure

```text
job-portal/
├── .gitignore
├── README.md
├── backend/
│   ├── config/
│   │   ├── cloudinary.js
│   │   ├── cors.js
│   │   ├── db.js
│   │   └── env.js
│   ├── controllers/
│   │   ├── application.controller.js
│   │   ├── auth.controller.js
│   │   └── job.controller.js
│   ├── middleware/
│   │   ├── auth.middleware.js
│   │   ├── error.middleware.js
│   │   ├── file.middleware.js
│   │   ├── multer.middleware.js
│   │   ├── rateLimit.middleware.js
│   │   ├── role.middleware.js
│   │   └── validate.middleware.js
│   ├── models/
│   │   ├── application.model.js
│   │   ├── job.model.js
│   │   └── user.model.js
│   ├── routes/
│   │   ├── application.routes.js
│   │   ├── auth.routes.js
│   │   └── job.routes.js
│   ├── tests/
│   │   ├── auth.controller.test.js
│   │   ├── auth.validator.test.js
│   │   ├── cookieOptions.test.js
│   │   ├── env.test.js
│   │   ├── job.controller.test.js
│   │   └── security.integration.test.js
│   ├── utils/
│   │   ├── ApiError.js
│   │   ├── ApiResponse.js
│   │   ├── asyncHandler.js
│   │   ├── authorization.js
│   │   └── cookieOptions.js
│   ├── validators/
│   │   ├── application.validator.js
│   │   ├── auth.validator.js
│   │   └── job.validator.js
│   ├── .gitignore
│   ├── app.js
│   ├── package.json
│   └── server.js
└── frontend/
    ├── public/
    │   └── favicon.svg
    ├── src/
    │   ├── api/
    │   │   └── axios.js
    │   ├── app/
    │   │   └── store.js
    │   ├── components/
    │   │   ├── JobCard.jsx
    │   │   ├── JobForm.jsx
    │   │   ├── JobSeekerRoutes.jsx
    │   │   ├── Loader.jsx
    │   │   ├── Navbar.jsx
    │   │   ├── ProtectedRoute.jsx
    │   │   └── RecruiterRoute.jsx
    │   ├── features/
    │   │   └── auth/
    │   │       └── authSlice.js
    │   ├── layouts/
    │   │   └── MainLayout.jsx
    │   ├── pages/
    │   │   ├── profile/
    │   │   │   └── Profile.jsx
    │   │   ├── recruiter/
    │   │   │   ├── CreateJob.jsx
    │   │   │   ├── EditJob.jsx
    │   │   │   ├── JobApplicants.jsx
    │   │   │   └── RecruiterDashboard.jsx
    │   │   ├── Home.jsx
    │   │   ├── JobDetails.jsx
    │   │   ├── Login.jsx
    │   │   ├── MyApplications.jsx
    │   │   ├── NotFound.jsx
    │   │   └── Register.jsx
    │   ├── routes/
    │   │   └── AppRoutes.jsx
    │   ├── services/
    │   │   ├── application.service.js
    │   │   ├── auth.service.js
    │   │   └── job.service.js
    │   ├── test/
    │   │   ├── Accessibility.test.jsx
    │   │   ├── App.test.jsx
    │   │   ├── Home.test.jsx
    │   │   ├── JobDetails.test.jsx
    │   │   ├── Navbar.test.jsx
    │   │   ├── Step3Pages.test.jsx
    │   │   ├── Step4Forms.test.jsx
    │   │   ├── Step5Pages.test.jsx
    │   │   ├── axios.test.js
    │   │   └── setup.js
    │   ├── utils/
    │   │   └── validation.js
    │   ├── App.jsx
    │   ├── index.css
    │   └── main.jsx
    ├── .gitignore
    ├── .oxlintrc.json
    ├── index.html
    ├── package.json
    ├── vercel.json
    ├── vite.config.js
    └── vitest.config.js
```

---

## Local Setup & Installation

### Prerequisites
- **Node.js v22+** (the backend `dev` script uses Node's built-in `node --watch server.js`)
- **npm**
- **MongoDB** connection string (local or MongoDB Atlas)
- **Cloudinary** account (required in `production`, and needed locally when testing PDF resume upload/deletion)

### 1. Clone the Repository

```bash
git clone https://github.com/gungunsingh66/job-portal.git
cd job-portal
```

### 2. Install Dependencies

```bash
# Backend
cd backend
npm install

# Frontend (from project root or a separate terminal)
cd ../frontend
npm install
```

### 3. Configure Environment Variables

Never commit `.env` files or real credentials.

#### Backend (`backend/.env`)

Validated at startup by [env.js](backend/config/env.js):

```env
PORT=5000
NODE_ENV=development

MONGODB_URI=mongodb+srv://<username>:<password>@<cluster-url>/job-portal

FRONTEND_URL=http://localhost:5173
CORS_ALLOWED_ORIGINS=http://localhost:5173
ALLOW_VERCEL_PREVIEWS=false
# Required only when ALLOW_VERCEL_PREVIEWS=true:
# VERCEL_PROJECT_SLUG=your_vercel_project_slug
# VERCEL_TEAM_SLUG=your_vercel_team_slug

ACCESS_TOKEN_SECRET=replace_with_a_long_random_access_secret
ACCESS_TOKEN_EXPIRY=15m
REFRESH_TOKEN_SECRET=replace_with_a_long_random_refresh_secret
REFRESH_TOKEN_EXPIRY=7d

# Optional in development/test; required when NODE_ENV=production:
CLOUDINARY_CLOUD_NAME=your_cloudinary_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret
```

| Variable | Condition | Notes |
| :--- | :--- | :--- |
| `PORT` | Optional | Defaults to `5000` (positive integer). |
| `NODE_ENV` | Optional | `development` \| `test` \| `production` (defaults to `development`). |
| `MONGODB_URI` | Required | Non-empty MongoDB connection string. |
| `FRONTEND_URL` | Required | Valid URL; added to the CORS allowlist. |
| `CORS_ALLOWED_ORIGINS` | Optional | Comma-separated additional allowed origins (defaults to `""`). |
| `ALLOW_VERCEL_PREVIEWS` | Optional | `"true"` or `"false"` (defaults to `"false"`). |
| `VERCEL_PROJECT_SLUG`, `VERCEL_TEAM_SLUG` | Conditional | Required when `ALLOW_VERCEL_PREVIEWS=true`. |
| `ACCESS_TOKEN_SECRET`, `REFRESH_TOKEN_SECRET` | Required | Non-empty JWT signing secrets. |
| `ACCESS_TOKEN_EXPIRY`, `REFRESH_TOKEN_EXPIRY` | Required | Positive duration string (e.g., `15m`, `15min`, `7d`, `3600`). |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Conditional | Required when `NODE_ENV=production`; optional in `development`/`test`. |

#### Frontend (`frontend/.env`)

```env
VITE_API_URL=http://localhost:5000/api/v1
```

In production (Vercel), set `VITE_API_URL` to `https://job-portal-backend-n86i.onrender.com/api/v1`.

### 4. Run the Application Locally

Start the backend (`http://localhost:5000`):

```bash
cd backend
npm run dev
```

Start the frontend (`http://localhost:5173`):

```bash
cd frontend
npm run dev
```

---

## Authentication & Authorization Workflow

1. **Registration:** `POST /api/v1/auth/register` validates input with Zod (`registerSchema`), hashes passwords using `bcrypt` (10 rounds), and creates the user with role `jobseeker` or `recruiter`. No auth cookies are issued on signup; the user logs in explicitly.
2. **Login & Cookie Issuance:** `POST /api/v1/auth/login` verifies credentials, mints an access JWT and refresh JWT, persists the latest `refreshToken` in MongoDB, and sets `accessToken` and `refreshToken` as `httpOnly` cookies (`secure: true, sameSite: "none"` in production; `sameSite: "lax"` in development/test).
3. **Session Hydration:** On mount, `App.jsx` calls `GET /api/v1/auth/session`. If `accessToken` is valid, the current user is restored into Redux (`authSlice`). If expired and a matching `refreshToken` cookie is present, the backend rotates both tokens/cookies and returns `{ authenticated: true, user }`; otherwise stale cookies are cleared.
4. **Automatic Refresh Interceptor:** [axios.js](frontend/src/api/axios.js) intercepts expired-token `401` responses, triggers a single-flight `POST /api/v1/auth/refresh-token` request, and replays the original request.
5. **Protected Routes & Ownership:** `verifyJWT` authenticates requests via `accessToken` cookie (or `Authorization: Bearer` fallback), `authorizeRoles(...)` restricts routes by role (`jobseeker` vs `recruiter`), and `assertJobOwner` prevents recruiters from modifying jobs or reviewing applicants belonging to another recruiter.
6. **Rate Limiting:** `loginLimiter` (10 req / 15 min), `registerLimiter` (5 req / 1 hr), `refreshLimiter` (30 req / 15 min), and `uploadLimiter` (10 req / 15 min).

---

## API Reference

All endpoints are mounted under **`/api/v1`**.

### Authentication (`/api/v1/auth`)

| Method | Endpoint | Access / Middleware | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/auth/register` | Public (`registerLimiter`, `registerSchema`) | Register a new `jobseeker` or `recruiter` |
| `POST` | `/api/v1/auth/login` | Public (`loginLimiter`, `loginSchema`) | Authenticate user and set `httpOnly` auth cookies |
| `GET` | `/api/v1/auth/session` | Public | Hydrate session or transparently rotate expired access token |
| `GET` | `/api/v1/auth/current-user` | Authenticated (`verifyJWT`) | Fetch currently authenticated user profile |
| `POST` | `/api/v1/auth/logout` | Authenticated (`verifyJWT`) | Unset stored refresh token and clear auth cookies |
| `POST` | `/api/v1/auth/refresh-token` | Public with refresh token (`refreshLimiter`) | Rotate refresh token and issue new access/refresh cookies |
| `POST` | `/api/v1/auth/upload-resume` | Authenticated (`verifyJWT`, `uploadLimiter`, `upload.single("resume")`, `validatePdfFile`) | Upload/replace PDF resume (≤ 5 MB) on Cloudinary |
| `DELETE` | `/api/v1/auth/remove-resume` | Authenticated (`verifyJWT`) | Remove user resume (deletes from Cloudinary if unused by any application) |

### Jobs (`/api/v1/jobs`)

| Method | Endpoint | Access / Middleware | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/jobs` | Public | List jobs with `keyword`, `location`, `jobType`, `experienceLevel`, `page`, and `limit` (max 50) plus `availableLocations` |
| `GET` | `/api/v1/jobs/:id` | Public | Fetch single job details by valid ObjectId |
| `POST` | `/api/v1/jobs/create` | Recruiter (`verifyJWT`, `authorizeRoles("recruiter")`, `createJobSchema`) | Create a new job posting |
| `GET` | `/api/v1/jobs/my-jobs` | Recruiter (`verifyJWT`, `authorizeRoles("recruiter")`) | List jobs posted by the authenticated recruiter |
| `PUT` | `/api/v1/jobs/:id` | Recruiter owner (`verifyJWT`, `authorizeRoles("recruiter")`, `updateJobSchema`) | Update an owned job posting |
| `DELETE` | `/api/v1/jobs/:id` | Recruiter owner (`verifyJWT`, `authorizeRoles("recruiter")`) | Delete an owned job posting |

### Applications (`/api/v1/applications`)

| Method | Endpoint | Access / Middleware | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/v1/applications/my` | Job Seeker (`verifyJWT`, `authorizeRoles("jobseeker")`) | List applications submitted by the current job seeker |
| `POST` | `/api/v1/applications/:id/apply` | Job Seeker (`verifyJWT`, `authorizeRoles("jobseeker")`, `applyForJobSchema`) | Apply to a job using stored resume URL and optional plain-text `coverLetter` |
| `GET` | `/api/v1/applications/:id/status` | Job Seeker (`verifyJWT`, `authorizeRoles("jobseeker")`) | Check whether the current job seeker has already applied |
| `GET` | `/api/v1/applications/job/:id` | Recruiter job owner (`verifyJWT`, `authorizeRoles("recruiter")`) | List applicants for an owned job |
| `PATCH` | `/api/v1/applications/:applicationId/status` | Recruiter job owner (`verifyJWT`, `authorizeRoles("recruiter")`, `updateApplicationStatusSchema`) | Update application status (`Pending`, `Reviewed`, `Accepted`, `Rejected`) |

---

## Testing, Linting & Build Commands

### Backend (`backend/`)

```bash
cd backend
npm test       # Run Vitest unit & security integration suite (vitest run)
npm run dev    # Start development server with Node watch mode (node --watch server.js)
npm start      # Start production server (node server.js)
```

### Frontend (`frontend/`)

```bash
cd frontend
npm test       # Run Vitest + React Testing Library suite (vitest run)
npm run lint   # Run oxlint across frontend source files
npm run build  # Build production bundle into frontend/dist (vite build)
npm run preview # Preview production build locally (vite preview)
```

---

## Screenshots

No screenshot images are currently committed to the repository. Capture and place screenshots in `docs/screenshots/` before linking them below:

- **Home & Job Search / Filters:** _Placeholder (`docs/screenshots/home-job-listings.png`)_
- **Job Details & Application Form:** _Placeholder (`docs/screenshots/job-details-apply.png`)_
- **Job Seeker Profile & Resume Upload:** _Placeholder (`docs/screenshots/profile-resume.png`)_
- **Recruiter Dashboard & Applicants Review:** _Placeholder (`docs/screenshots/recruiter-dashboard.png`)_

---

## Future Improvements

- Email notifications when application statuses change
- Saved / bookmarked jobs for job seekers
- Recruiter analytics (application volume and status breakdown)
- Multi-device session management (`refreshTokens` per device / active session revocation)
- GitHub Actions CI pipeline running `npm test`, `npm run lint`, and `npm run build` on pull requests

---

## Author

**Gungun Singh** — B.Tech Computer Science & Engineering

GitHub: https://github.com/gungunsingh66 | Repository: https://github.com/gungunsingh66/job-portal
