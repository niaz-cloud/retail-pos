import { Router } from "express";
import { getIncomes, postIncome } from "../controllers/accountingController.js";
import { authenticate, authorize } from "../middleware/authMiddleware.js";

const router = Router();

router.get("/", authenticate, authorize("accounts.view"), getIncomes);
router.post("/", authenticate, authorize("accounts.manage"), postIncome);

export default router;
