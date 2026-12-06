import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import helmet from "helmet";

import { createCorsOptions } from "./config/cors.js";
import authRoutes from "./routes/auth.routes.js";
import jobRoutes from "./routes/job.routes.js";
import applicationRoutes from "./routes/application.routes.js";
import { createErrorHandler } from "./middleware/error.middleware.js";
import { ApiError } from "./utils/ApiError.js";

export const createApp = (env = process.env) => {
  const app = express();

  app.set("trust proxy", 1);
  app.disable("x-powered-by");
  app.use(helmet());

  app.use(cors(createCorsOptions(env)));
  app.use(express.json({ limit: "16kb" }));
  app.use(cookieParser());

  app.use("/api/v1/auth", authRoutes);
  app.use("/api/v1/jobs", jobRoutes);
  app.use("/api/v1/applications", applicationRoutes);

  app.use((req, res, next) => {
    next(new ApiError(404, `Route not found: ${req.originalUrl}`));
  });

  app.use(createErrorHandler(env));

  return app;
};
