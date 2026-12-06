const DEFAULT_ACCESS_MS = 15 * 60 * 1000;
const DEFAULT_REFRESH_MS = 7 * 24 * 60 * 60 * 1000;

export const DURATION_REGEX =
  /^(\d+(?:\.\d+)?)\s*(ms|s|sec|secs|second|seconds|m|min|mins|minute|minutes|h|hr|hrs|hour|hours|d|day|days)$/i;

export const isValidDuration = (value) => {
  if (typeof value === "number") {
    return Number.isFinite(value) && value > 0;
  }

  if (typeof value !== "string") {
    return false;
  }

  const trimmed = value.trim();
  if (!trimmed) {
    return false;
  }

  if (/^\d+$/.test(trimmed)) {
    return Number(trimmed) > 0;
  }

  const match = trimmed.match(DURATION_REGEX);
  return Boolean(match && Number(match[1]) > 0);
};

export const parseDurationToMs = (value, fallbackMs) => {
  if (typeof value === "number" && Number.isFinite(value) && value > 0) {
    return value * 1000;
  }

  if (typeof value !== "string") {
    return fallbackMs;
  }

  const trimmed = value.trim().toLowerCase();
  if (!trimmed) {
    return fallbackMs;
  }

  if (/^\d+$/.test(trimmed)) {
    const seconds = Number(trimmed);
    return seconds > 0 ? seconds * 1000 : fallbackMs;
  }

  const match = trimmed.match(DURATION_REGEX);

  if (!match) {
    return fallbackMs;
  }

  const amount = Number(match[1]);
  if (!Number.isFinite(amount) || amount <= 0) {
    return fallbackMs;
  }

  const unit = match[2].toLowerCase();

  if (unit === "ms") return Math.round(amount);
  if (unit.startsWith("s")) return Math.round(amount * 1000);
  if (unit.startsWith("m")) return Math.round(amount * 60 * 1000);
  if (unit.startsWith("h")) return Math.round(amount * 60 * 60 * 1000);
  if (unit.startsWith("d")) return Math.round(amount * 24 * 60 * 60 * 1000);

  return fallbackMs;
};

const resolveDurationMs = (value, fallbackMs, env, label) => {
  if (env.NODE_ENV === "production" && !isValidDuration(value)) {
    throw new Error(`Invalid ${label} duration in production`);
  }

  return parseDurationToMs(value, fallbackMs);
};

const getBaseCookieOptions = (env = process.env) => {
  const isProduction = env.NODE_ENV === "production";

  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? "none" : "lax",
    path: "/",
  };
};

export const getAccessTokenCookieOptions = (env = process.env) => ({
  ...getBaseCookieOptions(env),
  maxAge: resolveDurationMs(
    env.ACCESS_TOKEN_EXPIRY,
    DEFAULT_ACCESS_MS,
    env,
    "ACCESS_TOKEN_EXPIRY",
  ),
});

export const getRefreshTokenCookieOptions = (env = process.env) => ({
  ...getBaseCookieOptions(env),
  maxAge: resolveDurationMs(
    env.REFRESH_TOKEN_EXPIRY,
    DEFAULT_REFRESH_MS,
    env,
    "REFRESH_TOKEN_EXPIRY",
  ),
});

export const getClearCookieOptions = (env = process.env) =>
  getBaseCookieOptions(env);
