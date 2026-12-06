import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import { MemoryRouter } from "react-router-dom";

vi.mock("../services/job.service.js", () => ({
  getAllJobs: vi.fn().mockResolvedValue({ data: { jobs: [] } }),
  getJobById: vi.fn(),
  getMyJobs: vi.fn(),
  createJob: vi.fn(),
  updateJob: vi.fn(),
  deleteJob: vi.fn(),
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
import AppRoutes from "../routes/AppRoutes.jsx";

describe("AppRoutes lazy loading and Suspense fallback", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders Home eagerly on / without waiting for lazy route chunks", async () => {
    const store = configureStore({ reducer: { auth: authReducer } });

    render(
      <Provider store={store}>
        <MemoryRouter initialEntries={["/"]}>
          <AppRoutes />
        </MemoryRouter>
      </Provider>,
    );

    expect(
      screen.getByRole("heading", { name: "Latest Jobs" }),
    ).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText("No jobs found.")).toBeInTheDocument();
    });
  });

  it("loads lazy routes through Suspense cleanly", async () => {
    const store = configureStore({ reducer: { auth: authReducer } });

    render(
      <Provider store={store}>
        <MemoryRouter initialEntries={["/login"]}>
          <AppRoutes />
        </MemoryRouter>
      </Provider>,
    );

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: "Login" }),
      ).toBeInTheDocument();
    });
  });
});
