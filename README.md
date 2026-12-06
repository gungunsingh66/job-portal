# Job Portal

A full-stack **MERN Job Portal** that connects job seekers and recruiters through a role-based platform for discovering jobs, posting opportunities, submitting applications, and managing resumes.

The application provides separate workflows for **Job Seekers** and **Recruiters**, with JWT-based authentication, protected APIs, job management, application tracking, and cloud-based resume/cover-letter uploads.

---

## Features

### Job Seeker

* User registration and login
* JWT-based authentication
* Browse available jobs
* View job details
* Apply for jobs
* Upload resume
* Upload cover letter
* Track submitted applications
* Manage profile information

### Recruiter

* Recruiter registration and login
* JWT-based authentication
* Create job postings
* Update job postings
* Delete job postings
* View posted jobs
* View applications received for jobs
* Review candidate information and uploaded documents

### Authentication & Authorization

* JWT-based authentication
* Password hashing using bcrypt
* Protected backend routes
* Role-based authorization
* Authentication middleware
* Secure environment-variable configuration
* CORS configuration for frontend-backend communication

### File Upload

* Resume upload
* Cover letter upload
* Multipart form-data handling using Multer
* Cloudinary integration for cloud-based file storage
* Uploaded file URLs stored with application/user data

---

## Tech Stack

### Frontend

* React.js
* Vite
* JavaScript
* HTML5
* CSS3
* Axios
* React Router

### Backend

* Node.js
* Express.js
* REST APIs
* JWT
* bcrypt
* Multer
* CORS

### Database

* MongoDB
* Mongoose

### Cloud & Development Tools

* Cloudinary
* Git
* GitHub
* Postman
* VS Code

---

## Application Architecture

```text
                    ┌─────────────────────┐
                    │   React Frontend    │
                    │       + Vite        │
                    └──────────┬──────────┘
                               │
                         HTTP / REST API
                               │
                               ▼
                    ┌─────────────────────┐
                    │   Express.js API    │
                    │     / Node.js       │
                    └──────────┬──────────┘
                               │
                 ┌─────────────┴─────────────┐
                 │                           │
                 ▼                           ▼
        ┌─────────────────┐        ┌─────────────────┐
        │ Authentication  │        │   Controllers   │
        │   Middleware    │        │ & Business Logic│
        └─────────────────┘        └────────┬────────┘
                                            │
                                            ▼
                                   ┌─────────────────┐
                                   │    MongoDB      │
                                   │   + Mongoose    │
                                   └─────────────────┘

                    File Upload Flow
                           │
                           ▼
                    ┌─────────────┐
                    │   Multer    │
                    └──────┬──────┘
                           │
                           ▼
                    ┌─────────────┐
                    │  Cloudinary │
                    └─────────────┘
```

---

## How the Application Works

### Authentication Flow

```text
User
  ↓
Register / Login
  ↓
Backend API
  ↓
Validate User Credentials
  ↓
bcrypt Password Verification
  ↓
JWT Generated
  ↓
Authenticated User
  ↓
Access Protected APIs
```

When a user logs in, the backend verifies the credentials and generates a JWT. Protected API requests are authenticated using the token before the requested operation is performed.

---

### Job Posting Flow

```text
Recruiter
   ↓
Login
   ↓
Create Job
   ↓
Frontend sends API request
   ↓
JWT Authentication
   ↓
Authorization Check
   ↓
Job Controller
   ↓
MongoDB
   ↓
Job Created
```

Recruiters can manage the jobs they have posted through the application.

---

### Job Application Flow

```text
Job Seeker
    ↓
Browse Jobs
    ↓
View Job Details
    ↓
Apply for Job
    ↓
Upload Resume / Cover Letter
    ↓
Multer Processes Files
    ↓
Cloudinary Upload
    ↓
File URLs Obtained
    ↓
Application Stored in MongoDB
    ↓
Recruiter Reviews Application
```

---

## Database Design

The application uses **MongoDB with Mongoose** for data persistence.

### User

The User model stores information related to registered users, including authentication and role information.

Typical information includes:

* Name
* Email
* Password
* Role
* Profile information
* Resume information

### Job

The Job model stores information about job postings.

Typical information includes:

* Job title
* Job description
* Requirements
* Location
* Salary
* Job type
* Recruiter information

### Application

The Application model connects job seekers with jobs they have applied for.

It contains information related to:

* Applicant
* Job
* Resume
* Cover letter
* Application status
* Application details

---

## Authentication & Security

The application implements authentication using **JSON Web Tokens (JWT)**.

### Registration

```text
User Registration
       ↓
Receive user details
       ↓
Validate input
       ↓
Hash password using bcrypt
       ↓
Store user in MongoDB
```

### Login

```text
Login Request
      ↓
Find User
      ↓
Compare Password using bcrypt
      ↓
Generate JWT
      ↓
Authenticated Session
```

Protected routes use authentication middleware to verify the user's identity before allowing access to protected resources.

Role-based authorization is used to ensure that functionality intended for recruiters or job seekers is accessed by the appropriate user.

---

## File Upload Architecture

Resume and cover-letter files are handled using **Multer** and uploaded to **Cloudinary**.

```text
Frontend
   ↓
multipart/form-data
   ↓
Express API
   ↓
Multer
   ↓
Cloudinary
   ↓
Cloudinary File URL
   ↓
MongoDB
```

This approach avoids storing uploaded files directly inside the application server and allows the application to reference the files using their cloud URLs.

---

## Project Structure

```text
job-portal/
│
├── backend/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── utils/
│   ├── app.js
│   ├── server.js
│   ├── package.json
│   └── .env
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── ...
│   │
│   ├── package.json
│   └── vite.config.js
│
├── .gitignore
└── README.md
```

---

## Installation

### 1. Clone the Repository

```bash
git clone https://github.com/gungunsingh66/job-portal.git
cd job-portal
```

### 2. Install Backend Dependencies

```bash
cd backend
npm install
```

### 3. Install Frontend Dependencies

Open another terminal:

```bash
cd frontend
npm install
```

---

## Environment Variables

Create a `.env` file inside the `backend` directory.

```env
PORT=5000
NODE_ENV=development

MONGODB_URI=your_mongodb_connection_string

ACCESS_TOKEN_SECRET=your_access_token_secret
ACCESS_TOKEN_EXPIRY=15m
REFRESH_TOKEN_SECRET=your_refresh_token_secret
REFRESH_TOKEN_EXPIRY=7d

CLOUDINARY_CLOUD_NAME=your_cloudinary_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret

FRONTEND_URL=http://localhost:5173
CORS_ALLOWED_ORIGINS=http://localhost:5173
ALLOW_VERCEL_PREVIEWS=false
# Required only when ALLOW_VERCEL_PREVIEWS=true:
# VERCEL_PROJECT_SLUG=your_vercel_project_slug
# VERCEL_TEAM_SLUG=your_vercel_team_slug
```

Replace the placeholder values with your own credentials.

**Do not commit your `.env` file or secret credentials to GitHub.**

---

## Running the Application

### Start the Backend

```bash
cd backend
npm run dev
```

### Start the Frontend

Open another terminal:

```bash
cd frontend
npm run dev
```

The frontend runs on the Vite development server, typically:

```text
http://localhost:5173
```

---

## API Overview

The backend exposes REST APIs for authentication, jobs, users, and applications.

### Authentication

```text
POST   /api/auth/register
POST   /api/auth/login
GET    /api/auth/check-auth
```

### Jobs

```text
GET    /api/jobs
GET    /api/jobs/:id
POST   /api/jobs
PUT    /api/jobs/:id
DELETE /api/jobs/:id
```

### Applications

```text
POST   /api/applications
GET    /api/applications
PUT    /api/applications/:id
```

> The exact API paths may vary depending on the current backend route configuration.

---

## Key Learning Outcomes

Through this project, I strengthened my understanding of:

* Full-stack MERN development
* React application development
* REST API development
* Node.js and Express.js
* MongoDB and Mongoose
* JWT authentication
* Password hashing with bcrypt
* Protected routes
* Role-based authorization
* File uploads using Multer
* Cloudinary integration
* Frontend-backend communication
* API integration using Axios
* Database modeling
* Environment variables
* CORS configuration
* Debugging and deployment

---

## Future Improvements

Potential improvements for the project include:

* Advanced job search and filtering
* Pagination
* Real-time notifications using Socket.IO
* Email notifications
* Recruiter analytics
* Improved application-status workflow
* Job recommendation system
* Admin dashboard
* Advanced candidate filtering
* Enhanced validation and error handling

---

## Author

**Gungun Singh**

B.Tech Computer Science & Engineering

GitHub: https://github.com/gungunsingh66

---

## Project Repository

GitHub: https://github.com/gungunsingh66/job-portal

