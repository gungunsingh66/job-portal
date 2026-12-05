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
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    );

    // Resolve newer request first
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
        },
      });
    });

    // Resolve older request later; must NOT overwrite fresh results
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
        },
      });
    });

    expect(screen.getByText("Mid-Level Node Engineer")).toBeInTheDocument();
    expect(screen.queryByText("Stale Job")).not.toBeInTheDocument();
  });

  it("renders empty state and allows resetting filters", async () => {
    mockGetAllJobs.mockResolvedValue({ data: { jobs: [] } });

    renderHome();

    await waitFor(() => {
      expect(screen.getByText("No jobs found.")).toBeInTheDocument();
    });

    const selects = screen.getAllByRole("combobox");
    fireEvent.change(selects[0], { target: { value: "Mumbai" } });

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: "Reset Filters" }),
      ).toBeInTheDocument();
    });
  });
});
