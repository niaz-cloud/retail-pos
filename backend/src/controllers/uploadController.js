import multer from "multer";
import { asyncHandler } from "../utils/asyncHandler.js";
import { apiResponse } from "../utils/apiResponse.js";
import { env } from "../config/env.js";
import { ApiError } from "../utils/ApiError.js";
import { saveUploadedFile } from "../services/uploadService.js";

export const uploadMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: env.maxUploadSizeMb * 1024 * 1024,
  },
});

export const postUpload = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new ApiError(400, "A file is required");
  }

  const asset = await saveUploadedFile({
    file: req.file,
    category: req.params.category,
    userId: req.user?.id,
  });

  res.status(201).json(
    apiResponse({
      message: "File uploaded successfully",
      data: asset,
    }),
  );
});
