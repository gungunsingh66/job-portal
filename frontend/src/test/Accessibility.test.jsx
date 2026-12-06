import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import { MemoryRouter, Route, Routes } from "react-router-dom";

const { mockGetAllJobs, mockGetJobById, mockRemoveResume, mockCreateJob } =
  vi.hoisted(() => ({
    mockGetAllJobs: vi.fn(),
    mockGetJobById: vi.fn(),
    mockRemoveResume: vi.fn(),
    mockCreateJob: vi.fn(),
  }));

vi.mock("../services/job.service.js", () => ({
  getAllJobs: mockGetAllJobs,
  getJobById: mockGetJobById,
  createJob: mockCreateJob,
  updateJob: vi.fn(),
}));

vi.mock("../services/auth.service.js", () => ({
  login: vi.fn(),
  register: vi.fn(),
  logout: vi.fn(),
  uploadResume: vi.fn(),
  removeResume: mockRemoveResume,
}));

vi.mock("../services/application.service.js", () => ({
  applyForJob: vi.fn(),
  checkApplicationStatus: vi.fn(),
}));

import authReducer from "../features/auth/authSlice.js";
import MainLayout from "../layouts/MainLayout.jsx";
import Home from "../pages/Home.jsx";
import Login from "../pages/Login.jsx";
import Register from "../pages/Register.jsx";
import CreateJob from "../pages/recruiter/CreateJob.jsx";
import JobDetails from "../pages/JobDetails.jsx";
import Profile from "../pages/profile/Profile.jsx";

describe("Phase 3A Accessibility", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("MainLayout provides skip link, header, nav, and main landmarks", () => {
    const store = configureStore({ reducer: { auth: authReducer } });

    render(
      <Provider store={store}>
        <MemoryRouter>
          <Routes>
            <Route element={<MainLayout />}>
              <Route path="/" element={<div>Content</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      </Provider>,
    );

    const skipLink = screen.getByRole("link", { name: "Skip to main content" });
    expect(skipLink).toHaveAttribute("href", "#main-content");
    expect(screen.getByRole("banner")).toBeInTheDocument();
    expect(
      screen.getByRole("navigation", { name: "Main navigation" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("main")).toHaveAttribute("id", "main-content");
  });

  it("Home associates accessible labels with search/filters and JobCard links", async () => {
    mockGetAllJobs.mockResolvedValueOnce({
      data: {
        jobs: [
          {
            _id: "j1",
            title: "Frontend Engineer",
            company: "Acme",
            location: "Delhi",
            salary: 1000000,
          },
        ],
      },
    });

    render(
      <MemoryRouter>
        <Home />
      </MemoryRouter>,
    );

    expect(
      screen.getByLabelText("Search jobs by title or company"),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Filter by location")).toBeInTheDocument();
    expect(screen.getByLabelText("Filter by job type")).toBeInTheDocument();
    expect(
      screen.getByLabelText("Filter by experience level"),
    ).toBeInTheDocument();

    await waitFor(() => {
      expect(
        screen.getByRole("link", {
          name: "View details for Frontend Engineer at Acme",
        }),
      ).toBeInTheDocument();
    });
  });

  it("Login, Register, and CreateJob associate labels and announce validation errors", async () => {
    const store = configureStore({ reducer: { auth: authReducer } });

    const { unmount } = render(
      <Provider store={store}>
        <MemoryRouter>
          <Login />
        </MemoryRouter>
      </Provider>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Login" }));
    await waitFor(() => {
      expect(screen.getAllByRole("alert")).toHaveLength(2);
    });
    expect(screen.getByLabelText("Email")).toHaveAttribute(
      "aria-invalid",
      "true",
    );
    unmount();

    const { unmount: unmountRegister } = render(
      <MemoryRouter>
        <Register />
      </MemoryRouter>,
    );
    expect(
      screen.getByRole("group", { name: "Register As" }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Register" }));
    await waitFor(() => {
      expect(screen.getAllByRole("alert").length).toBeGreaterThanOrEqual(3);
    });
    unmountRegister();

    render(
      <MemoryRouter>
        <CreateJob />
      </MemoryRouter>,
    );
    mockCreateJob.mockResolvedValueOnce({ message: "Created" });
    fireEvent.change(screen.getByLabelText("Job Title"), {
      target: { value: "Software Engineer" },
    });
    fireEvent.change(screen.getByLabelText("Company"), {
      target: { value: "Acme" },
    });
    fireEvent.change(screen.getByLabelText("Location"), {
      target: { value: "Bangalore" },
    });
    fireEvent.change(screen.getByLabelText("Salary"), {
      target: { value: "1200000" },
    });
    fireEvent.change(screen.getByLabelText("Job Type"), {
      target: { value: "Full-time" },
    });
    fireEvent.change(screen.getByLabelText("Experience Level"), {
      target: { value: "Junior" },
    });
    fireEvent.change(screen.getByLabelText("Description"), {
      target: { value: "Build web apps" },
    });
    fireEvent.change(screen.getByLabelText("Requirements"), {
      target: { value: "React, Node.js" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Create Job" }));

    await waitFor(() => {
      expect(mockCreateJob).toHaveBeenCalledWith(
        expect.objectContaining({
          title: "Software Engineer",
          company: "Acme",
          location: "Bangalore",
          requirements: ["React", "Node.js"],
        }),
      );
    });
  });

  it("JobDetails associates Cover Letter label and renders skills as a list", async () => {
    mockGetJobById.mockResolvedValueOnce({
      data: {
        _id: "j1",
        title: "API Engineer",
        company: "Beta",
        location: "Mumbai",
        jobType: "Full-time",
        experienceLevel: "Junior",
        salary: 900000,
        description: "Build APIs",
        requirements: ["Node.js", "MongoDB"],
        recruiter: { name: "Bob", email: "bob@beta.com" },
      },
    });

    const store = configureStore({
      reducer: { auth: authReducer },
      preloadedState: {
        auth: {
          isAuthenticated: true,
          authLoading: false,
          user: { _id: "u1", role: "jobseeker" },
        },
      },
    });
    render(
      <Provider store={store}>
        <MemoryRouter initialEntries={["/jobs/j1"]}>
          <Routes>
            <Route path="/jobs/:id" element={<JobDetails />} />
          </Routes>
        </MemoryRouter>
      </Provider>,
    );

    await waitFor(() => {
      expect(screen.getByLabelText("Cover Letter")).toBeInTheDocument();
    });
    expect(screen.getByRole("list")).toBeInTheDocument();
  });

  it("Profile provides accessible file input and inline remove confirmation", async () => {
    mockRemoveResume.mockResolvedValueOnce({ message: "Resume removed" });

    const store = configureStore({
      reducer: { auth: authReducer },
      preloadedState: {
        auth: {
          isAuthenticated: true,
          authLoading: false,
          user: {
            _id: "u1",
            name: "Gungun",
            email: "g@example.com",
            role: "jobseeker",
            resume: { url: "https://example.com/cv.pdf" },
          },
        },
      },
    });

    render(
      <Provider store={store}>
        <MemoryRouter>
          <Profile />
        </MemoryRouter>
      </Provider>,
    );

    const fileInput = screen.getByLabelText("Choose Resume");
    expect(fileInput).toHaveClass("sr-only");
    expect(fileInput).not.toHaveClass("hidden");

    fireEvent.click(screen.getByRole("button", { name: "Remove Resume" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Remove your resume?");

    fireEvent.click(screen.getByRole("button", { name: "Confirm Remove" }));
    await waitFor(() => {
      expect(mockRemoveResume).toHaveBeenCalledTimes(1);
    });
    expect(store.getState().auth.user.resume).toBeNull();
  });
});
