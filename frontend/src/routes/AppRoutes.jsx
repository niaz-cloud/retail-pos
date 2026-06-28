import { Navigate, Route, Routes } from "react-router-dom";
import { ProtectedRoute } from "../components/common/ProtectedRoute.jsx";
import { RequirePermission } from "../components/common/RequirePermission.jsx";
import { DashboardLayout } from "../layouts/DashboardLayout.jsx";
import { AccountsPage } from "../pages/accounts/AccountsPage.jsx";
import { ForgotPasswordPage } from "../pages/auth/ForgotPasswordPage.jsx";
import { LoginPage } from "../pages/auth/LoginPage.jsx";
import { CustomersPage } from "../pages/customers/CustomersPage.jsx";
import { DashboardPage } from "../pages/dashboard/DashboardPage.jsx";
import { ForbiddenPage } from "../pages/ForbiddenPage.jsx";
import { InventoryPage } from "../pages/inventory/InventoryPage.jsx";
import { NotFoundPage } from "../pages/NotFoundPage.jsx";
import { OutletsPage } from "../pages/outlets/OutletsPage.jsx";
import { PosPage } from "../pages/pos/PosPage.jsx";
import { ProductsPage } from "../pages/products/ProductsPage.jsx";
import { PurchasesPage } from "../pages/purchases/PurchasesPage.jsx";
import { ReportsPage } from "../pages/reports/ReportsPage.jsx";
import { SuppliersPage } from "../pages/suppliers/SuppliersPage.jsx";
import { UsersPage } from "../pages/users/UsersPage.jsx";

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/forbidden" element={<ForbiddenPage />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<DashboardLayout />}>
          <Route path="/" element={<DashboardPage />} />
          <Route
            path="/users"
            element={
              <RequirePermission permission="users.view">
                <UsersPage />
              </RequirePermission>
            }
          />
          <Route
            path="/pos"
            element={
              <RequirePermission permission="sales.manage">
                <PosPage />
              </RequirePermission>
            }
          />
          <Route
            path="/products"
            element={
              <RequirePermission permission="products.view">
                <ProductsPage />
              </RequirePermission>
            }
          />
          <Route
            path="/inventory"
            element={
              <RequirePermission permission="inventory.view">
                <InventoryPage />
              </RequirePermission>
            }
          />
          <Route
            path="/purchases"
            element={
              <RequirePermission permission="purchases.view">
                <PurchasesPage />
              </RequirePermission>
            }
          />
          <Route
            path="/customers"
            element={
              <RequirePermission permission="customers.view">
                <CustomersPage />
              </RequirePermission>
            }
          />
          <Route
            path="/suppliers"
            element={
              <RequirePermission permission="suppliers.view">
                <SuppliersPage />
              </RequirePermission>
            }
          />
          <Route
            path="/accounts"
            element={
              <RequirePermission permission="accounts.view">
                <AccountsPage />
              </RequirePermission>
            }
          />
          <Route
            path="/reports"
            element={
              <RequirePermission permission="reports.view">
                <ReportsPage />
              </RequirePermission>
            }
          />
          <Route
            path="/outlets"
            element={
              <RequirePermission permission="outlets.view">
                <OutletsPage />
              </RequirePermission>
            }
          />
        </Route>
      </Route>

      <Route path="/404" element={<NotFoundPage />} />
      <Route path="*" element={<Navigate to="/404" replace />} />
    </Routes>
  );
}
