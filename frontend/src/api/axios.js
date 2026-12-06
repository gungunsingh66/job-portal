import axios from "axios";

const DEFAULT_TIMEOUT_MS = 15000;
const MAX_GET_RETRIES = 2;
const RETRY_BASE_DELAY_MS = 1500;
const TRANSIENT_STATUS_CODES = new Set([502, 503, 504]);
const EXPIRED_TOKEN_MESSAGES = new Set([
  "Invalid or expired access token",
  "jwt expired",
]);

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  withCredentials: true,
  timeout: DEFAULT_TIMEOUT_MS,
});

let refreshPromise = null;

const waitForRetry = (delayMs, signal) =>
  new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new axios.CanceledError("Request aborted"));
      return;
    }

    const onAbort = () => {
      clearTimeout(timer);
      reject(new axios.CanceledError("Request aborted"));
    };

    const timer = setTimeout(() => {
      if (signal) {
        signal.removeEventListener("abort", onAbort);
      }
      resolve();
    }, delayMs);

    if (signal) {
      signal.addEventListener("abort", onAbort, { once: true });
    }
  });

const isTransientGetError = (error, config) => {
  if (!config || axios.isCancel(error) || config.signal?.aborted) {
    return false;
  }

  if (config.method?.toLowerCase() !== "get" || config._skipTransientRetry) {
    return false;
  }

  const retryCount = config._transientRetryCount || 0;
  if (retryCount >= MAX_GET_RETRIES) {
    return false;
  }

  return (
    !error.response ||
    error.code === "ECONNABORTED" ||
    TRANSIENT_STATUS_CODES.has(error.response.status)
  );
};

api.interceptors.response.use(
  (response) => response,

  async (error) => {
    const originalRequest = error.config;

    if (isTransientGetError(error, originalRequest)) {
      originalRequest._transientRetryCount =
        (originalRequest._transientRetryCount || 0) + 1;
      const delayMs = RETRY_BASE_DELAY_MS * originalRequest._transientRetryCount;

      await waitForRetry(delayMs, originalRequest.signal);
      return api(originalRequest);
    }

    const responseMessage = error.response?.data?.message;

    if (
      error.response?.status === 401 &&
      EXPIRED_TOKEN_MESSAGES.has(responseMessage) &&
      !originalRequest?._retry &&
      !originalRequest?._skipAuthRefresh &&
      originalRequest?.url !== "/auth/refresh-token"
    ) {
      originalRequest._retry = true;

      try {
        if (!refreshPromise) {
          refreshPromise = axios
            .post(
              `${import.meta.env.VITE_API_URL}/auth/refresh-token`,
              {},
              {
                withCredentials: true,
                timeout: DEFAULT_TIMEOUT_MS,
              },
            )
            .finally(() => {
              refreshPromise = null;
            });
        }

        await refreshPromise;

        return api(originalRequest);
      } catch (refreshError) {
        if (
          typeof window !== "undefined" &&
          window.location.pathname !== "/login"
        ) {
          window.location.href = "/login";
        }

        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  },
);

export default api;
