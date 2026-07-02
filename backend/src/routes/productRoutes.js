import { Router } from "express";
import {
  getBarcodeImage,
  getProduct,
  getProductByBarcode,
  getProducts,
  patchProduct,
  postProduct,
  removeProduct,
} from "../controllers/productController.js";
import { authenticate, authorize } from "../middleware/authMiddleware.js";

const router = Router();

router.get("/", authenticate, authorize("products.view"), getProducts);
router.post("/", authenticate, authorize("products.manage"), postProduct);
router.get("/barcode/:barcode", authenticate, authorize("products.view"), getProductByBarcode);
router.get("/:id/barcode.png", authenticate, authorize("products.view"), getBarcodeImage);
router.get("/:id", authenticate, authorize("products.view"), getProduct);
router.patch("/:id", authenticate, authorize("products.manage"), patchProduct);
router.delete("/:id", authenticate, authorize("products.manage"), removeProduct);

export default router;
