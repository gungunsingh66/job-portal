import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor, act } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

const { mockGetAllJobs } = vi.hoisted(() => ({
  mockGetAllJobs: vi.fn(),
}));

vi.mock("../services/job.service.js", () => ({
  getAllJobs: mockGetAllJobs,
}));

import Home from "../pages/Home.jsx";

const renderHome = () =>
  render(
    <MemoryRouter>
      <Home />
    </MemoryRouter>,
  );

describe("Home page public job listings", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("shows loading state and cold-start notice, then renders job cards", async () => {
    vi.useFakeTimers();

    let resolveJobs;
    mockGetAllJobs.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveJobs = resolve;
        }),
    );

    renderHome();

    expect(screen.getByRole("status")).toHaveTextContent("Loading jobs...");

    await act(async () => {
      vi.advanceTimersByTime(4100);
    });

    expect(screen.getByRole("status")).toHaveTextContent(
      "Server is waking up, please wait...",
    );

    await act(async () => {
      resolveJobs({
        data: {
          jobs: [
            {
              _id: "job-1",
              title: "Frontend Developer",
              company: "Acme Corp",
              location: "Bangalore",
              salary: 1200000,
            },
          ],
          currentPage: 1,
          totalPages: 1,
        },
      });
    });

    expect(screen.getByText("Frontend Developer")).toBeInTheDocument();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("shows error state and retries successfully when Retry is clicked", async () => {
    mockGetAllJobs
      .mockRejectedValueOnce(new Error("Network Error"))
      .mockResolvedValueOnce({
        data: {
          jobs: [
            {
              _id: "job-2",
              title: "Backend Engineer",
              company: "Beta Tech",
              location: "Delhi",
              salary: 1500000,
            },
          ],
          currentPage: 1,
          totalPages: 1,
        },
      });

    renderHome();

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(
        "Unable to load jobs right now. Please try again.",
      );
    });

    fireEvent.click(screen.getByRole("button", { name: "Retry" }));

    await waitFor(() => {
      expect(screen.getByText("Backend Engineer")).toBeInTheDocument();
    });
    expect(mockGetAllJobs).toHaveBeenCalledTimes(2);
  });

  it("passes experienceLevel filter and ignores stale out-of-order responses", async () => {
    let resolveFirst;
    let resolveSecond;

    mockGetAllJobs
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolveFirst = resolve;
          }),
      )
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolveSecond = resolve;
          }),
      );

    renderHome();

    const selects = screen.getAllByRole("combobox");
    const experienceSelect = selects[2];

    fireEvent.change(experienceSelect, { target: { value: "Mid-Level" } });

    expect(mockGetAllJobs).toHaveBeenLastCalledWith(
      "",
      "",
      "",
      "Mid-Level",
      expect.objectContaining({ page: 1, signal: expect.any(AbortSignal) }),
    );

    await act(async () => {
      resolveSecond({
        data: {
          jobs: [
            {
              _id: "fresh",
              title: "Mid-Level Node Engineer",
              company: "Fresh Co",
              location: "Mumbai",
              salary: 1400000,
            },
          ],
          currentPage: 1,
          totalPages: 1,
        },
      });
    });

    await act(async () => {
      resolveFirst({
        data: {
          jobs: [
            {
              _id: "stale",
              title: "Stale Job",
              company: "Old Co",
              location: "Delhi",
              salary: 500000,
            },
          ],
          currentPage: 1,
          totalPages: 1,
        },
      });
    });

    expect(screen.getByText("Mid-Level Node Engineer")).toBeInTheDocument();
    expect(screen.queryByText("Stale Job")).not.toBeInTheDocument();
  });

  it("populates location filter dynamically and resets filters on empty state", async () => {
    mockGetAllJobs.mockResolvedValue({
      data: {
        jobs: [],
        availableLocations: ["Hyderabad", "Pune"],
      },
    });

    renderHome();

    await waitFor(() => {
      expect(screen.getByText("No jobs found.")).toBeInTheDocument();
    });

    expect(
      screen.getByRole("option", { name: "Hyderabad" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Pune" })).toBeInTheDocument();
    expect(
      screen.queryByRole("option", { name: "Bangalore" }),
    ).not.toBeInTheDocument();

    const locationSelect = screen.getByLabelText("Filter by location");
    fireEvent.change(locationSelect, { target: { value: "Hyderabad" } });

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: "Reset Filters" }),
      ).toBeInTheDocument();
    });
  });

  it("supports pagination controls and resets page to 1 when filters change", async () => {
    mockGetAllJobs
      .mockResolvedValueOnce({
        data: {
          jobs: [
            {
              _id: "j1",
              title: "Job Page 1",
              company: "Acme",
              location: "Hyderabad",
              salary: 800000,
            },
          ],
          currentPage: 1,
          totalPages: 3,
          availableLocations: ["Hyderabad", "Pune"],
        },
      })
      .mockResolvedValueOnce({
        data: {
          jobs: [
            {
              _id: "j2",
              title: "Job Page 2",
              company: "Beta",
              location: "Pune",
              salary: 900000,
            },
          ],
          currentPage: 2,
          totalPages: 3,
          availableLocations: ["Hyderabad", "Pune"],
        },
      })
      .mockResolvedValueOnce({
        data: {
          jobs: [
            {
              _id: "j3",
              title: "Filtered Pune Job",
              company: "Gamma",
              location: "Pune",
              salary: 1000000,
            },
          ],
          currentPage: 1,
          totalPages: 1,
          availableLocations: ["Hyderabad", "Pune"],
        },
      });

    renderHome();

    await waitFor(() => {
      expect(screen.getByText("Job Page 1")).toBeInTheDocument();
    });

    expect(screen.getByText("Page 1 of 3")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Previous" })).toBeDisabled();

    fireEvent.click(screen.getByRole("button", { name: "Next" }));

    await waitFor(() => {
      expect(screen.getByText("Job Page 2")).toBeInTheDocument();
    });
    expect(screen.getByText("Page 2 of 3")).toBeInTheDocument();
    expect(mockGetAllJobs).toHaveBeenNthCalledWith(
      2,
      "",
      "",
      "",
      "",
      expect.objectContaining({ page: 2 }),
    );

    // Changing a filter on page 2 should reset to page 1 in a single request
    fireEvent.change(screen.getByLabelText("Filter by location"), {
      target: { value: "Pune" },
    });

    await waitFor(() => {
      expect(screen.getByText("Filtered Pune Job")).toBeInTheDocument();
    });

    expect(mockGetAllJobs).toHaveBeenCalledTimes(3);
    expect(mockGetAllJobs).toHaveBeenLastCalledWith(
      "",
      "Pune",
      "",
      "",
      expect.objectContaining({ page: 1 }),
    );
  });
});
