import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import { MemoryRouter } from "react-router-dom";

const { mockLogout } = vi.hoisted(() => ({
  mockLogout: vi.fn(),
}));

vi.mock("../services/auth.service.js", () => ({
  logout: mockLogout,
}));

import authReducer from "../features/auth/authSlice.js";
import Navbar from "../components/Navbar.jsx";

const renderNavbar = (authState) => {
  const store = configureStore({
    reducer: { auth: authReducer },
    preloadedState: { auth: authState },
  });

  return {
    store,
    ...render(
      <Provider store={store}>
        <MemoryRouter>
          <Navbar />
        </MemoryRouter>
      </Provider>,
    ),
  };
};

describe("Navbar responsiveness and role navigation", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("toggles mobile menu and closes on Escape key", () => {
    renderNavbar({ user: null, isAuthenticated: false, authLoading: false });

    const toggle = screen.getByRole("button", { name: "Open navigation menu" });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(document.getElementById("mobile-nav-menu")).toBeNull();

    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(document.getElementById("mobile-nav-menu")).toBeInTheDocument();

    fireEvent.keyDown(window, { key: "Escape" });
    expect(document.getElementById("mobile-nav-menu")).toBeNull();
  });

  it("renders jobseeker links and handles logout", async () => {
    mockLogout.mockResolvedValueOnce({ message: "Logged out" });

    const { store } = renderNavbar({
      user: { _id: "u1", role: "jobseeker" },
      isAuthenticated: true,
      authLoading: false,
    });

    expect(screen.getByRole("link", { name: "My Applications" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Profile" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Logout" }));

    await waitFor(() => {
      expect(mockLogout).toHaveBeenCalledTimes(1);
    });
    expect(store.getState().auth.isAuthenticated).toBe(false);
  });

  it("renders recruiter Dashboard link", () => {
    renderNavbar({
      user: { _id: "r1", role: "recruiter" },
      isAuthenticated: true,
      authLoading: false,
    });

    expect(screen.getByRole("link", { name: "Dashboard" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "My Applications" })).not.toBeInTheDocument();
  });
});
