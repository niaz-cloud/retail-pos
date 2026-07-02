import { Router } from "express";
import {
  getBalanceSheetReport,
  getCategoryProfit,
  getCustomSales,
  getCustomerDues,
  getDailySalesReport,
  getExcelExport,
  getExpenses,
  getMonthlySales,
  getPdfExport,
  getPurchases,
  getProductProfit,
  getProfit,
  getProfitLoss,
  getStock,
  getSupplierDues,
} from "../controllers/reportController.js";
import { authenticate, authorize } from "../middleware/authMiddleware.js";

const router = Router();

router.get("/sales/daily", authenticate, authorize("reports.view"), getDailySalesReport);
router.get("/sales/monthly", authenticate, authorize("reports.view"), getMonthlySales);
router.get("/sales/custom", authenticate, authorize("reports.view"), getCustomSales);
router.get("/purchases", authenticate, authorize("reports.view"), getPurchases);
router.get("/profit", authenticate, authorize("reports.view"), getProfit);
router.get("/expenses", authenticate, authorize("reports.view"), getExpenses);
router.get("/customer-dues", authenticate, authorize("reports.view"), getCustomerDues);
router.get("/supplier-dues", authenticate, authorize("reports.view"), getSupplierDues);
router.get("/product-profit", authenticate, authorize("reports.view"), getProductProfit);
router.get("/category-profit", authenticate, authorize("reports.view"), getCategoryProfit);
router.get("/stock", authenticate, authorize("reports.view"), getStock);
router.get("/profit-loss", authenticate, authorize("reports.view"), getProfitLoss);
router.get("/balance-sheet", authenticate, authorize("reports.view"), getBalanceSheetReport);
router.get("/export/pdf", authenticate, authorize("reports.view"), getPdfExport);
router.get("/export/excel", authenticate, authorize("reports.view"), getExcelExport);

export default router;
