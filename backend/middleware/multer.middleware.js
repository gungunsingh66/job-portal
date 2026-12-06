import multer from "multer";
import { ApiError } from "../utils/ApiError.js";

const storage = multer.memoryStorage();

const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024,
  },
  fileFilter: (req, file, cb) => {
    const allowedMimeType = "application/pdf";
    const allowedExtension = ".pdf";

    const dotIndex = file.originalname.lastIndexOf(".");
    const extension =
      dotIndex >= 0 ? file.originalname.toLowerCase().slice(dotIndex) : "";

    if (file.mimetype !== allowedMimeType || extension !== allowedExtension) {
      return cb(new ApiError(400, "Only PDF files are allowed"));
    }

    cb(null, true);
  },
});

export { upload };
