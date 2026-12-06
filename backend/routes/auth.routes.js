import { Router } from "express";
import { registerUser, loginUser, getCurrentUser, getAuthSession, logoutUser, refreshAccessToken, uploadResume, removeResume } from "../controllers/auth.controller.js";
import { verifyJWT } from "../middleware/auth.middleware.js";
import { registerSchema } from "../validators/auth.validator.js";
import { loginSchema } from "../validators/auth.validator.js";
import { validate } from "../middleware/validate.middleware.js";
import { validatePdfFile } from "../middleware/file.middleware.js";

import { upload } from "../middleware/multer.middleware.js";

const router = Router();

router.post(
    "/register",
    validate(registerSchema),
    registerUser
);
router.route("/login").post(validate(loginSchema), loginUser);
router.route("/session").get(getAuthSession);
router.route("/current-user").get(verifyJWT, getCurrentUser);
router.route("/logout").post(verifyJWT,logoutUser);
router.route("/refresh-token").post(refreshAccessToken);
router.post(
    "/upload-resume",
    verifyJWT,
    upload.single("resume"),
    validatePdfFile,
    uploadResume
);
router.delete(
    "/remove-resume",
    verifyJWT,
    removeResume
);

export default router;