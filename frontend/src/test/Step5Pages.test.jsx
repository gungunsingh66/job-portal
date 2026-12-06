import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";

const { mockGetJobApplicants, mockUpdateApplicationStatus } = vi.hoisted(
  () => ({
    mockGetJobApplicants: vi.fn(),
    mockUpdateApplicationStatus: vi.fn(),
  }),
);

vi.mock("../services/application.service.js", () => ({
  getJobApplicants: mockGetJobApplicants,
  updateApplicationStatus: mockUpdateApplicationStatus,
}));

import JobApplicants from "../pages/recruiter/JobApplicants.jsx";
import NotFound from "../pages/NotFound.jsx";

describe("Step 5 pages (JobApplicants, NotFound)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("JobApplicants loads applicants and updates status on Accept", async () => {
    mockGetJobApplicants.mockResolvedValueOnce({
      data: [
        {
          _id: "app-1",
          status: "Pending",
          createdAt: "2026-01-01T00:00:00.000Z",
          resume: "https://example.com/cv.pdf",
          coverLetter: "I am interested.",
          applicant: { name: "Alex", email: "alex@example.com" },
        },
      ],
    });
    mockUpdateApplicationStatus.mockResolvedValueOnce({
      message: "Status updated",
    });

    render(
      <MemoryRouter initialEntries={["/recruiter/jobs/j1/applicants"]}>
        <Routes>
          <Route
            path="/recruiter/jobs/:id/applicants"
            element={<JobApplicants />}
          />
        </Routes>
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText("Alex")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: "Accept Alex" }));

    await waitFor(() => {
      expect(mockUpdateApplicationStatus).toHaveBeenCalledWith(
        "app-1",
        "Accepted",
      );
    });
    expect(screen.getByText("Accepted")).toBeInTheDocument();
  });

  it("NotFound renders heading and link home", () => {
    render(
      <MemoryRouter>
        <NotFound />
      </MemoryRouter>,
    );

    expect(
      screen.getByRole("heading", { name: "404 Page Not Found" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Back to Home" }),
    ).toHaveAttribute("href", "/");
  });
});
