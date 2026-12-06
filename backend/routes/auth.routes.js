import { Router } from "express";
import {
  registerUser,
  loginUser,
  getCurrentUser,
  getAuthSession,
  logoutUser,
  refreshAccessToken,
  uploadResume,
  removeResume,
} from "../controllers/auth.controller.js";
import { verifyJWT } from "../middleware/auth.middleware.js";
import { registerSchema, loginSchema } from "../validators/auth.validator.js";
import { validate } from "../middleware/validate.middleware.js";
import { validatePdfFile } from "../middleware/file.middleware.js";
import { upload } from "../middleware/multer.middleware.js";
import {
  loginLimiter,
  registerLimiter,
  refreshLimiter,
  uploadLimiter,
} from "../middleware/rateLimit.middleware.js";

const router = Router();

router.post(
  "/register",
  registerLimiter,
  validate(registerSchema),
  registerUser,
);
router
  .route("/login")
  .post(loginLimiter, validate(loginSchema), loginUser);
router.route("/session").get(getAuthSession);
router.route("/current-user").get(verifyJWT, getCurrentUser);
router.route("/logout").post(verifyJWT, logoutUser);
router.route("/refresh-token").post(refreshLimiter, refreshAccessToken);
router.post(
  "/upload-resume",
  verifyJWT,
  uploadLimiter,
  upload.single("resume"),
  validatePdfFile,
  uploadResume,
);
router.delete("/remove-resume", verifyJWT, removeResume);

export default router;
