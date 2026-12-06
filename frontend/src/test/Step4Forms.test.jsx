import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import { MemoryRouter, Route, Routes } from "react-router-dom";

const {
  mockLogin,
  mockRegister,
  mockCreateJob,
  mockGetJobById,
  mockUpdateJob,
} = vi.hoisted(() => ({
  mockLogin: vi.fn(),
  mockRegister: vi.fn(),
  mockCreateJob: vi.fn(),
  mockGetJobById: vi.fn(),
  mockUpdateJob: vi.fn(),
}));

vi.mock("../services/auth.service.js", () => ({
  login: mockLogin,
  register: mockRegister,
}));

vi.mock("../services/job.service.js", () => ({
  createJob: mockCreateJob,
  getJobById: mockGetJobById,
  updateJob: mockUpdateJob,
}));

import authReducer from "../features/auth/authSlice.js";
import Login from "../pages/Login.jsx";
import Register from "../pages/Register.jsx";
import CreateJob from "../pages/recruiter/CreateJob.jsx";
import EditJob from "../pages/recruiter/EditJob.jsx";

describe("Step 4 forms (Login, Register, CreateJob, EditJob)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("Login validates and submits credentials", async () => {
    mockLogin.mockResolvedValueOnce({
      message: "Logged in",
      data: { user: { _id: "u1", role: "jobseeker" } },
    });

    const store = configureStore({ reducer: { auth: authReducer } });

    render(
      <Provider store={store}>
        <MemoryRouter>
          <Login />
        </MemoryRouter>
      </Provider>,
    );

    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "user@example.com" },
    });
    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "secret123" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Login" }));

    await waitFor(() => {
      expect(mockLogin).toHaveBeenCalledWith({
        email: "user@example.com",
        password: "secret123",
      });
    });
    expect(store.getState().auth.isAuthenticated).toBe(true);
  });

  it("Register defaults role to jobseeker and validates 6-character password", async () => {
    mockRegister.mockResolvedValueOnce({ message: "Registered" });

    render(
      <MemoryRouter>
        <Register />
      </MemoryRouter>,
    );

    expect(screen.getByLabelText("Job Seeker")).toBeChecked();

    fireEvent.change(screen.getByLabelText("Full Name"), {
      target: { value: "Alice" },
    });
    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "alice@example.com" },
    });
    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "123" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Register" }));

    await waitFor(() => {
      expect(
        screen.getByText("Password must be at least 6 characters"),
      ).toBeInTheDocument();
    });

    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "123456" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Register" }));

    await waitFor(() => {
      expect(mockRegister).toHaveBeenCalledWith({
        name: "Alice",
        email: "alice@example.com",
        password: "123456",
        role: "jobseeker",
      });
    });
  });

  it("CreateJob rejects negative salary and whitespace-only requirements", async () => {
    render(
      <MemoryRouter>
        <CreateJob />
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByLabelText("Job Title"), {
      target: { value: "Backend Dev" },
    });
    fireEvent.change(screen.getByLabelText("Company"), {
      target: { value: "Acme" },
    });
    fireEvent.change(screen.getByLabelText("Location"), {
      target: { value: "Delhi" },
    });
    fireEvent.change(screen.getByLabelText("Salary"), {
      target: { value: "-500" },
    });
    fireEvent.change(screen.getByLabelText("Job Type"), {
      target: { value: "Full-time" },
    });
    fireEvent.change(screen.getByLabelText("Experience Level"), {
      target: { value: "Junior" },
    });
    fireEvent.change(screen.getByLabelText("Description"), {
      target: { value: "Build APIs" },
    });
    fireEvent.change(screen.getByLabelText("Requirements"), {
      target: { value: "  ,   " },
    });

    fireEvent.click(screen.getByRole("button", { name: "Create Job" }));

    await waitFor(() => {
      expect(
        screen.getByText("Salary must be a non-negative number"),
      ).toBeInTheDocument();
      expect(
        screen.getByText("Please enter at least one requirement"),
      ).toBeInTheDocument();
    });
    expect(mockCreateJob).not.toHaveBeenCalled();
  });

  it("EditJob blocks submission while loading and displays prefilled data once loaded", async () => {
    let resolveFetch;
    mockGetJobById.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveFetch = resolve;
        }),
    );

    render(
      <MemoryRouter initialEntries={["/recruiter/edit-job/job-9"]}>
        <Routes>
          <Route path="/recruiter/edit-job/:id" element={<EditJob />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByRole("status")).toHaveTextContent(
      "Loading job details...",
    );
    expect(
      screen.queryByRole("button", { name: "Update Job" }),
    ).not.toBeInTheDocument();

    resolveFetch({
      data: {
        title: "Senior React Dev",
        company: "Acme",
        location: "Mumbai",
        salary: 2000000,
        jobType: "Full-time",
        experienceLevel: "Senior",
        description: "Lead frontend",
        requirements: ["React", "TypeScript"],
      },
    });

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: "Edit Job" }),
      ).toBeInTheDocument();
    });

    expect(screen.getByDisplayValue("Senior React Dev")).toBeInTheDocument();
    expect(screen.getByDisplayValue("React, TypeScript")).toBeInTheDocument();

    mockUpdateJob.mockResolvedValueOnce({ message: "Job updated" });
    fireEvent.change(screen.getByLabelText("Requirements"), {
      target: { value: "React, TypeScript, Vite" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Update Job" }));

    await waitFor(() => {
      expect(mockUpdateJob).toHaveBeenCalledWith(
        "job-9",
        expect.objectContaining({
          title: "Senior React Dev",
          requirements: ["React", "TypeScript", "Vite"],
        }),
      );
    });
  });

  it("EditJob shows error alert and retries loading job details", async () => {
    mockGetJobById
      .mockRejectedValueOnce({ response: { data: { message: "Load error" } } })
      .mockResolvedValueOnce({
        data: {
          title: "Recovered Job",
          company: "Acme",
          location: "Pune",
          salary: 1000000,
          jobType: "Full-time",
          experienceLevel: "Mid-Level",
          description: "Recovered description",
          requirements: ["Node.js"],
        },
      });

    render(
      <MemoryRouter initialEntries={["/recruiter/edit-job/job-10"]}>
        <Routes>
          <Route path="/recruiter/edit-job/:id" element={<EditJob />} />
        </Routes>
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent("Load error");
    });

    fireEvent.click(screen.getByRole("button", { name: "Retry" }));

    await waitFor(() => {
      expect(screen.getByDisplayValue("Recovered Job")).toBeInTheDocument();
    });
  });
});
