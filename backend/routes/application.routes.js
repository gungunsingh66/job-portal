import { Router } from "express";
import { verifyJWT } from "../middleware/auth.middleware.js";
import {
  applyForJob,
  getMyApplications,
  getJobApplicants,
  updateApplicationStatus,
  checkApplicationStatus,
} from "../controllers/application.controller.js";
import { authorizeRoles } from "../middleware/role.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import {
  applyForJobSchema,
  updateApplicationStatusSchema,
} from "../validators/application.validator.js";

const router = Router();

router
  .route("/my")
  .get(verifyJWT, authorizeRoles("jobseeker"), getMyApplications);

router
  .route("/:id/apply")
  .post(
    verifyJWT,
    authorizeRoles("jobseeker"),
    validate(applyForJobSchema),
    applyForJob,
  );

router
  .route("/:id/status")
  .get(verifyJWT, authorizeRoles("jobseeker"), checkApplicationStatus);

router
  .route("/job/:id")
  .get(verifyJWT, authorizeRoles("recruiter"), getJobApplicants);

router
  .route("/:applicationId/status")
  .patch(
    verifyJWT,
    authorizeRoles("recruiter"),
    validate(updateApplicationStatusSchema),
    updateApplicationStatus,
  );

export default router;
