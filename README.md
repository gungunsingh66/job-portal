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

When a user logs in, the backend verifies the credentials and generates a JWT. Protected API requests are authenticated using the token before the reque
