import { Router } from "express";
import { verifyJWT } from "../middleware/auth.middleware.js";
import {
  createJob,
  getAllJobs,
  getJobById,
  updateJob,
  deleteJob,
  getMyJobs,
} from "../controllers/job.controller.js";
import { authorizeRoles } from "../middleware/role.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import {
  createJobSchema,
  updateJobSchema,
} from "../validators/job.validator.js";

const router = Router();

router.route("/").get(getAllJobs);

router
  .route("/create")
  .post(
    verifyJWT,
    authorizeRoles("recruiter"),
    validate(createJobSchema),
    createJob,
  );

router
  .route("/my-jobs")
  .get(verifyJWT, authorizeRoles("recruiter"), getMyJobs);

router
  .route("/:id")
  .get(getJobById)
  .put(
    verifyJWT,
    authorizeRoles("recruiter"),
    validate(updateJobSchema),
    updateJob,
  )
  .delete(verifyJWT, authorizeRoles("recruiter"), deleteJob);

export default router;
