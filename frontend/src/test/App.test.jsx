import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, waitFor } from "@testing-library/react";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import { MemoryRouter } from "react-router-dom";

const { mockGetAuthSession } = vi.hoisted(() => ({
  mockGetAuthSession: vi.fn(),
}));

vi.mock("../services/auth.service", () => ({
  getAuthSession: mockGetAuthSession,
}));

vi.mock("../routes/AppRoutes", () => ({
  default: () => <div>Routes</div>,
}));

import authReducer from "../features/auth/authSlice.js";
import App from "../App.jsx";

const createTestStore = () =>
  configureStore({
    reducer: { auth: authReducer },
  });

describe("App session hydration", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("completes auth check cleanly for unauthenticated visitors via getAuthSession", async () => {
    mockGetAuthSession.mockResolvedValueOnce({
      data: { authenticated: false, user: null },
    });

    const store = createTestStore();

    render(
      <Provider store={store}>
        <MemoryRouter>
          <App />
        </MemoryRouter>
      </Provider>,
    );

    await waitFor(() => {
      expect(store.getState().auth.authLoading).toBe(false);
    });

    expect(mockGetAuthSession).toHaveBeenCalledTimes(1);
    expect(store.getState().auth.isAuthenticated).toBe(false);
    expect(store.getState().auth.user).toBeNull();
  });

  it("hydrates authenticated user when active session exists", async () => {
    const user = { _id: "u1", name: "Jane", role: "jobseeker" };
    mockGetAuthSession.mockResolvedValueOnce({
      data: { authenticated: true, user },
    });

    const store = createTestStore();

    render(
      <Provider store={store}>
        <MemoryRouter>
          <App />
        </MemoryRouter>
      </Provider>,
    );

    await waitFor(() => {
      expect(store.getState().auth.isAuthenticated).toBe(true);
    });

    expect(store.getState().auth.user).toEqual(user);
    expect(store.getState().auth.authLoading).toBe(false);
  });
});
