import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import axios from "axios";
import api from "../api/axios.js";

describe("api axios instance & interceptors", () => {
  let originalAdapter;
  let postSpy;

  beforeEach(() => {
    vi.useFakeTimers();
    originalAdapter = api.defaults.adapter;
    postSpy = vi.spyOn(axios, "post");
  });

  afterEach(() => {
    api.defaults.adapter = originalAdapter;
    postSpy.mockRestore();
    vi.useRealTimers();
  });

  it("configures timeout and withCredentials", () => {
    expect(api.defaults.timeout).toBe(15000);
    expect(api.defaults.withCredentials).toBe(true);
  });

  it("retries transient GET 503 errors (e.g. cold start) and succeeds", async () => {
    let attempts = 0;
    api.defaults.adapter = vi.fn(async (config) => {
      attempts += 1;
      if (attempts < 3) {
        const err = new Error("Service Unavailable");
        err.config = config;
        err.response = { status: 503, data: {} };
        throw err;
      }
      return {
        data: { success: true },
        status: 200,
        statusText: "OK",
        headers: {},
        config,
      };
    });

    const requestPromise = api.get("/jobs");
    await vi.runAllTimersAsync();
    const response = await requestPromise;

    expect(attempts).toBe(3);
    expect(response.data).toEqual({ success: true });
  });

  it("does not retry non-idempotent POST requests on transient errors", async () => {
    let attempts = 0;
    api.defaults.adapter = vi.fn(async (config) => {
      attempts += 1;
      const err = new Error("Service Unavailable");
      err.config = config;
      err.response = { status: 503, data: {} };
      throw err;
    });

    await expect(api.post("/applications/1/apply", {})).rejects.toThrow(
      "Service Unavailable",
    );
    expect(attempts).toBe(1);
  });

  it("refreshes expired access token on 'Invalid or expired access token' and retries once", async () => {
    let attempts = 0;
    api.defaults.adapter = vi.fn(async (config) => {
      attempts += 1;
      if (attempts === 1) {
        const err = new Error("Unauthorized");
        err.config = config;
        err.response = {
          status: 401,
          data: { message: "Invalid or expired access token" },
        };
        throw err;
      }
      return {
        data: { ok: true },
        status: 200,
        statusText: "OK",
        headers: {},
        config,
      };
    });

    postSpy.mockResolvedValueOnce({ data: { success: true } });

    const response = await api.get("/jobs/my-jobs");

    expect(postSpy).toHaveBeenCalledTimes(1);
    expect(attempts).toBe(2);
    expect(response.data).toEqual({ ok: true });
  });

  it("does not attempt token refresh on 401 'Authentication required' for guests", async () => {
    api.defaults.adapter = vi.fn(async (config) => {
      const err = new Error("Unauthorized");
      err.config = config;
      err.response = {
        status: 401,
        data: { message: "Authentication required" },
      };
      throw err;
    });

    await expect(api.get("/applications/1/status")).rejects.toThrow(
      "Unauthorized",
    );
    expect(postSpy).not.toHaveBeenCalled();
  });
});
