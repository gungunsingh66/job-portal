import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import { MemoryRouter, Route, Routes, Link } from "react-router-dom";

const { mockGetAllJobs, mockGetJobById, mockCheckApplicationStatus } =
  vi.hoisted(() => ({
    mockGetAllJobs: vi.fn(),
    mockGetJobById: vi.fn(),
    mockCheckApplicationStatus: vi.fn(),
  }));

vi.mock("../services/job.service.js", () => ({
  getAllJobs: mockGetAllJobs,
  getJobById: mockGetJobById,
  getMyJobs: vi.fn().mockResolvedValue({ data: [] }),
  createJob: vi.fn(),
  updateJob: vi.fn(),
  deleteJob: vi.fn(),
}));

vi.mock("../services/application.service.js", () => ({
  applyForJob: vi.fn(),
  checkApplicationStatus: mockCheckApplicationStatus,
  getMyApplications: vi.fn().mockResolvedValue({ data: [] }),
  getJobApplicants: vi.fn().mockResolvedValue({ data: [] }),
  updateApplicationStatus: vi.fn(),
}));

vi.mock("../services/auth.service.js", () => ({
  login: vi.fn(),
  register: vi.fn(),
  logout: vi.fn(),
  getAuthSession: vi.fn(),
  uploadResume: vi.fn(),
  removeResume: vi.fn(),
}));

import authReducer from "../features/auth/authSlice.js";
import Home from "../pages/Home.jsx";
import JobDetails from "../pages/JobDetails.jsx";
import Login from "../pages/Login.jsx";
import Register from "../pages/Register.jsx";
import NotFound from "../pages/NotFound.jsx";
import Profile from "../pages/profile/Profile.jsx";
import RecruiterDashboard from "../pages/recruiter/RecruiterDashboard.jsx";
import { SITE_URL } from "../hooks/useDocumentMeta.js";

const getMetaContent = (attr, value) =>
  document.head
    .querySelector(`meta[${attr}="${value}"]`)
    ?.getAttribute("content");

const getCanonicalHref = () =>
  document.head.querySelector('link[rel="canonical"]')?.getAttribute("href");

const getJsonLd = () => {
  const text = document.head.querySelector(
    'script[data-seo-jsonld="true"]',
  )?.textContent;
  return text ? JSON.parse(text) : null;
};

describe("Batch 4 SEO metadata and JobPosting JSON-LD", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    document.head.innerHTML = "";
    document.title = "";
  });

  it("sets indexable metadata and production canonical on Home", async () => {
    mockGetAllJobs.mockResolvedValueOnce({ data: { jobs: [] } });

    render(
      <MemoryRouter>
        <Home />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(document.title).toBe("Job Portal — Find Jobs & Hire Talent");
    });
    expect(getMetaContent("name", "robots")).toBe("index, follow");
    expect(getCanonicalHref()).toBe(`${SITE_URL}/`);
    expect(getMetaContent("property", "og:url")).toBe(`${SITE_URL}/`);
    expect(getJsonLd()).toBeNull();
  });

  it("sets JobPosting JSON-LD from actual job data and removes it on navigation to Login/NotFound", async () => {
    mockGetJobById.mockResolvedValueOnce({
      data: {
        _id: "job-42",
        title: "Backend Engineer",
        company: "Acme Corp",
        location: "Bengaluru",
        jobType: "Full-time",
        experienceLevel: "Mid-Level",
        salary: 1500000,
        description: "Design scalable Node.js APIs.",
        requirements: ["Node.js", "MongoDB"],
        createdAt: "2026-12-01T10:00:00.000Z",
      },
    });

    const store = configureStore({ reducer: { auth: authReducer } });

    render(
      <Provider store={store}>
        <MemoryRouter initialEntries={["/jobs/job-42"]}>
          <nav>
            <Link to="/login">Go Login</Link>
            <Link to="/missing">Go 404</Link>
          </nav>
          <Routes>
            <Route path="/jobs/:id" element={<JobDetails />} />
            <Route path="/login" element={<Login />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </MemoryRouter>
      </Provider>,
    );

    await waitFor(() => {
      expect(document.title).toBe("Backend Engineer at Acme Corp | Job Portal");
    });

    expect(getMetaContent("name", "robots")).toBe("index, follow");
    expect(getCanonicalHref()).toBe(`${SITE_URL}/jobs/job-42`);

    const jsonLd = getJsonLd();
    expect(jsonLd).toEqual({
      "@context": "https://schema.org",
      "@type": "JobPosting",
      title: "Backend Engineer",
      description: "Design scalable Node.js APIs.",
      hiringOrganization: {
        "@type": "Organization",
        name: "Acme Corp",
      },
      url: `${SITE_URL}/jobs/job-42`,
      datePosted: "2026-12-01T10:00:00.000Z",
      employmentType: "FULL_TIME",
      jobLocation: {
        "@type": "Place",
        address: {
          "@type": "PostalAddress",
          addressLocality: "Bengaluru",
        },
      },
      skills: "Node.js, MongoDB",
    });

    screen.getByRole("link", { name: "Go Login" }).click();
    await waitFor(() => {
      expect(document.title).toBe("Login | Job Portal");
    });
    expect(getMetaContent("name", "robots")).toBe("noindex, follow");
    expect(getCanonicalHref()).toBeUndefined();
    expect(getJsonLd()).toBeNull();

    screen.getByRole("link", { name: "Go 404" }).click();
    await waitFor(() => {
      expect(document.title).toBe("Page Not Found | Job Portal");
    });
    expect(getMetaContent("name", "robots")).toBe("noindex, nofollow");
    expect(getCanonicalHref()).toBeUndefined();
    expect(getJsonLd()).toBeNull();
  });

  it("sets noindex, nofollow and omits JSON-LD when job fetch fails or job is closed", async () => {
    mockGetJobById.mockRejectedValueOnce({
      response: { data: { message: "Job not found" } },
    });

    const store = configureStore({ reducer: { auth: authReducer } });

    const { unmount } = render(
      <Provider store={store}>
        <MemoryRouter initialEntries={["/jobs/missing-id"]}>
          <Routes>
            <Route path="/jobs/:id" element={<JobDetails />} />
          </Routes>
        </MemoryRouter>
      </Provider>,
    );

    await waitFor(() => {
      expect(document.title).toBe("Job Not Found | Job Portal");
    });
    expect(getMetaContent("name", "robots")).toBe("noindex, nofollow");
    expect(getCanonicalHref()).toBeUndefined();
    expect(getJsonLd()).toBeNull();
    unmount();

    mockGetJobById.mockResolvedValueOnce({
      data: {
        _id: "closed-1",
        title: "Closed Role",
        company: "Acme Corp",
        description: "No longer accepting applications.",
        status: "closed",
      },
    });

    render(
      <Provider store={store}>
        <MemoryRouter initialEntries={["/jobs/closed-1"]}>
          <Routes>
            <Route path="/jobs/:id" element={<JobDetails />} />
          </Routes>
        </MemoryRouter>
      </Provider>,
    );

    await waitFor(() => {
      expect(document.title).toBe("Job Not Found | Job Portal");
    });
    expect(getMetaContent("name", "robots")).toBe("noindex, nofollow");
    expect(getJsonLd()).toBeNull();
  });

  it("marks Register as noindex, follow and authenticated pages as noindex, nofollow", async () => {
    const store = configureStore({
      reducer: { auth: authReducer },
      preloadedState: {
        auth: {
          isAuthenticated: true,
          authLoading: false,
          user: { _id: "u1", name: "Alice", email: "a@b.com", role: "jobseeker" },
        },
      },
    });

    const { unmount } = render(
      <MemoryRouter>
        <Register />
      </MemoryRouter>,
    );
    expect(document.title).toBe("Create Account | Job Portal");
    expect(getMetaContent("name", "robots")).toBe("noindex, follow");
    unmount();

    const { unmount: unmountProfile } = render(
      <Provider store={store}>
        <MemoryRouter>
          <Profile />
        </MemoryRouter>
      </Provider>,
    );
    expect(document.title).toBe("My Profile | Job Portal");
    expect(getMetaContent("name", "robots")).toBe("noindex, nofollow");
    unmountProfile();

    render(
      <Provider store={store}>
        <MemoryRouter>
          <RecruiterDashboard />
        </MemoryRouter>
      </Provider>,
    );
    await waitFor(() => {
      expect(document.title).toBe("Recruiter Dashboard | Job Portal");
    });
    expect(getMetaContent("name", "robots")).toBe("noindex, nofollow");
  });
});
