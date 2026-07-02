import { Router } from "express";
import { postUpload, uploadMiddleware } from "../controllers/uploadController.js";
import { authenticate } from "../middleware/authMiddleware.js";
import { ApiError } from "../utils/ApiError.js";

const router = Router();

const enforceUploadPermission = (req, res, next) => {
  const category = req.params.category;
  const permissions = req.user?.permissions ?? [];

  if (req.user?.role === "Super Admin") {
    return next();
  }

  if (category === "USER_AVATAR") {
    return next();
  }

  if (category === "PRODUCT_IMAGE" && permissions.includes("products.manage")) {
    return next();
  }

  if (category === "COMPANY_LOGO" && permissions.includes("outlets.manage")) {
    return next();
  }

  if (category === "DOCUMENT" && (permissions.includes("purchases.manage") || permissions.includes("users.manage"))) {
    return next();
  }

  return next(new ApiError(403, "You do not have permission to upload this file category"));
};

router.post(
  "/:category",
  authenticate,
  enforceUploadPermission,
  uploadMiddleware.single("file"),
  postUpload,
);

export default router;
