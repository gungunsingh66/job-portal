import { ApiError } from "../utils/ApiError.js";

const normalizeOrigin = (origin) => origin.trim().replace(/\/+$/, "");

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const createCorsOptions = (env = process.env) => {
  const allowedOrigins = new Set();

  if (typeof env.FRONTEND_URL === "string" && env.FRONTEND_URL.trim()) {
    allowedOrigins.add(normalizeOrigin(env.FRONTEND_URL));
  }

  if (
    typeof env.CORS_ALLOWED_ORIGINS === "string" &&
    env.CORS_ALLOWED_ORIGINS.trim()
  ) {
    for (const origin of env.CORS_ALLOWED_ORIGINS.split(",")) {
      const cleaned = normalizeOrigin(origin);
      if (cleaned) {
        allowedOrigins.add(cleaned);
      }
    }
  }

  const projectSlug =
    typeof env.VERCEL_PROJECT_SLUG === "string"
      ? env.VERCEL_PROJECT_SLUG.trim()
      : "";
  const teamSlug =
    typeof env.VERCEL_TEAM_SLUG === "string"
      ? env.VERCEL_TEAM_SLUG.trim()
      : "";

  const allowPreviews =
    env.ALLOW_VERCEL_PREVIEWS === "true" &&
    Boolean(projectSlug) &&
    Boolean(teamSlug);

  const previewOriginPattern = allowPreviews
    ? new RegExp(
        `^https://${escapeRegex(projectSlug)}-[a-z0-9-]+-${escapeRegex(teamSlug)}\\.vercel\\.app$`,
      )
    : null;

  return {
    origin: (requestOrigin, callback) => {
      // Allow non-browser requests (health checks, curl, server-to-server)
      if (!requestOrigin) {
        return callback(null, true);
      }

      const normalized = normalizeOrigin(requestOrigin);

      if (allowedOrigins.has(normalized)) {
        return callback(null, true);
      }

      if (previewOriginPattern && previewOriginPattern.test(normalized)) {
        return callback(null, true);
      }

      return callback(new ApiError(403, "Origin not allowed by CORS"));
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  };
};
