import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import { MemoryRouter, Route, Routes } from "react-router-dom";

const { mockGetJobById, mockCheckApplicationStatus } = vi.hoisted(() => ({
  mockGetJobById: vi.fn(),
  mockCheckApplicationStatus: vi.fn(),
}));

vi.mock("../services/job.service.js", () => ({
  getJobById: mockGetJobById,
}));

vi.mock("../services/application.service.js", () => ({
  applyForJob: vi.fn(),
  checkApplicationStatus: mockCheckApplicationStatus,
}));

import authReducer from "../features/auth/authSlice.js";
import JobDetails from "../pages/JobDetails.jsx";

const sampleJob = {
  _id: "job-123",
  title: "Full Stack Developer",
  company: "TechCorp",
  location: "Bangalore",
  jobType: "Full-time",
  experienceLevel: "Mid-Level",
  salary: 1800000,
  description: "Build MERN apps",
  requirements: ["React", "Node.js"],
  recruiter: { name: "Bob", email: "bob@techcorp.com" },
};

const renderJobDetails = (authState) => {
  const store = configureStore({
    reducer: { auth: authReducer },
    preloadedState: { auth: authState },
  });

  return render(
    <Provider store={store}>
      <MemoryRouter initialEntries={["/jobs/job-123"]}>
        <Routes>
          <Route path="/jobs/:id" element={<JobDetails />} />
        </Routes>
      </MemoryRouter>
    </Provider>,
  );
};

describe("JobDetails page", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("shows login and register callout to guests without calling checkApplicationStatus", async () => {
    mockGetJobById.mockResolvedValueOnce({ data: sampleJob });

    renderJobDetails({ user: null, isAuthenticated: false, authLoading: false });

    await waitFor(() => {
      expect(screen.getByText("Full Stack Developer")).toBeInTheDocument();
    });

    expect(mockGetJobById).toHaveBeenCalledTimes(1);
    expect(mockCheckApplicationStatus).not.toHaveBeenCalled();
    expect(screen.getByText("Bob")).toBeInTheDocument();
    expect(screen.queryByText("bob@techcorp.com")).not.toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Login to Apply" }),
    ).toHaveAttribute("href", "/login");
    expect(
      screen.getByRole("link", { name: "Create Account" }),
    ).toHaveAttribute("href", "/register");
    expect(
      screen.queryByRole("button", { name: "Apply Now" }),
    ).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Cover Letter")).not.toBeInTheDocument();
  });

  it("hides application controls for authenticated recruiters", async () => {
    mockGetJobById.mockResolvedValueOnce({ data: sampleJob });

    renderJobDetails({
      user: { _id: "r1", role: "recruiter" },
      isAuthenticated: true,
      authLoading: false,
    });

    await waitFor(() => {
      expect(screen.getByText("Full Stack Developer")).toBeInTheDocument();
    });

    expect(mockCheckApplicationStatus).not.toHaveBeenCalled();
    expect(
      screen.queryByRole("button", { name: "Apply Now" }),
    ).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Cover Letter")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "Login to Apply" }),
    ).not.toBeInTheDocument();
  });

  it("checks application status for authenticated job seekers", async () => {
    mockGetJobById.mockResolvedValueOnce({ data: sampleJob });
    mockCheckApplicationStatus.mockResolvedValueOnce({
      data: { applied: true },
    });

    renderJobDetails({
      user: { _id: "u1", role: "jobseeker" },
      isAuthenticated: true,
      authLoading: false,
    });

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: "Already Applied" }),
      ).toBeDisabled();
    });

    expect(mockCheckApplicationStatus).toHaveBeenCalledWith("job-123");
  });
});
