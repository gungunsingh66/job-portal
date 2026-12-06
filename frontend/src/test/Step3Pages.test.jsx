import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import { MemoryRouter } from "react-router-dom";

const { mockGetMyJobs, mockDeleteJob, mockGetMyApplications } = vi.hoisted(
  () => ({
    mockGetMyJobs: vi.fn(),
    mockDeleteJob: vi.fn(),
    mockGetMyApplications: vi.fn(),
  }),
);

vi.mock("../services/job.service.js", () => ({
  getMyJobs: mockGetMyJobs,
  deleteJob: mockDeleteJob,
}));

vi.mock("../services/application.service.js", () => ({
  getMyApplications: mockGetMyApplications,
}));

import authReducer from "../features/auth/authSlice.js";
import RecruiterDashboard from "../pages/recruiter/RecruiterDashboard.jsx";
import MyApplications from "../pages/MyApplications.jsx";
import Profile from "../pages/profile/Profile.jsx";

describe("Step 3 pages (RecruiterDashboard, MyApplications, Profile)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("RecruiterDashboard renders jobs and deletes a job", async () => {
    mockGetMyJobs.mockResolvedValueOnce({
      data: [
        {
          _id: "j1",
          title: "React Engineer",
          company: "Acme",
          location: "Bangalore",
        },
      ],
    });
    mockDeleteJob.mockResolvedValueOnce({ message: "Deleted" });

    render(
      <MemoryRouter>
        <RecruiterDashboard />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText("React Engineer")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: "Delete React Engineer" }));
    expect(screen.getByRole("alert")).toHaveTextContent('Delete "React Engineer"?');

    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(mockDeleteJob).not.toHaveBeenCalled();
    expect(screen.getByText("React Engineer")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Delete React Engineer" }));
    fireEvent.click(screen.getByRole("button", { name: "Confirm Delete" }));

    await waitFor(() => {
      expect(mockDeleteJob).toHaveBeenCalledWith("j1");
    });
    expect(screen.queryByText("React Engineer")).not.toBeInTheDocument();
  });

  it("MyApplications displays applications cleanly", async () => {
    mockGetMyApplications.mockResolvedValueOnce({
      data: [
        {
          _id: "a1",
          status: "Pending",
          createdAt: "2026-01-01T00:00:00.000Z",
          job: {
            title: "Node Developer",
            company: "CloudTech",
            location: "Delhi",
            salary: 900000,
            jobType: "Full-time",
            recruiter: { name: "Sarah" },
          },
        },
      ],
    });

    render(
      <MemoryRouter>
        <MyApplications />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText("Node Developer")).toBeInTheDocument();
    });
    expect(screen.getByText("Pending")).toBeInTheDocument();
  });

  it("Profile renders personal details and resume controls", () => {
    const store = configureStore({
      reducer: { auth: authReducer },
      preloadedState: {
        auth: {
          isAuthenticated: true,
          authLoading: false,
          user: {
            _id: "u1",
            name: "Gungun",
            email: "gungun@example.com",
            role: "jobseeker",
            resume: { url: "https://example.com/resume.pdf" },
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

    expect(screen.getByText("gungun@example.com")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /View Current Resume/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Remove Resume" })).toBeInTheDocument();
  });
});
