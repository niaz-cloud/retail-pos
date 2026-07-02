import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { ProtectedRoute } from "../components/common/ProtectedRoute.jsx";
import { RequirePermission } from "../components/common/RequirePermission.jsx";
import { LoadingSpinner } from "../components/common/LoadingSpinner.jsx";
import { DashboardLayout } from "../layouts/DashboardLayout.jsx";

const LoginPage = lazy(() => import("../pages/auth/LoginPage.jsx").then((module) => ({ default: module.LoginPage })));
const ForgotPasswordPage = lazy(() =>
  import("../pages/auth/ForgotPasswordPage.jsx").then((module) => ({ default: module.ForgotPasswordPage })),
);
const DashboardPage = lazy(() =>
  import("../pages/dashboard/DashboardPage.jsx").then((module) => ({ default: module.DashboardPage })),
);
const UsersPage = lazy(() => import("../pages/users/UsersPage.jsx").then((module) => ({ default: module.UsersPage })));
const PosPage = lazy(() => import("../pages/pos/PosPage.jsx").then((module) => ({ default: module.PosPage })));
const ProductsPage = lazy(() =>
  import("../pages/products/ProductsPage.jsx").then((module) => ({ default: module.ProductsPage })),
);
const InventoryPage = lazy(() =>
  import("../pages/inventory/InventoryPage.jsx").then((module) => ({ default: module.InventoryPage })),
);
const PurchasesPage = lazy(() =>
  import("../pages/purchases/PurchasesPage.jsx").then((module) => ({ default: module.PurchasesPage })),
);
const CustomersPage = lazy(() =>
  import("../pages/customers/CustomersPage.jsx").then((module) => ({ default: module.CustomersPage })),
);
const SuppliersPage = lazy(() =>
  import("../pages/suppliers/SuppliersPage.jsx").then((module) => ({ default: module.SuppliersPage })),
);
const AccountsPage = lazy(() =>
  import("../pages/accounts/AccountsPage.jsx").then((module) => ({ default: module.AccountsPage })),
);
const ReportsPage = lazy(() =>
  import("../pages/reports/ReportsPage.jsx").then((module) => ({ default: module.ReportsPage })),
);
const OutletsPage = lazy(() =>
  import("../pages/outlets/OutletsPage.jsx").then((module) => ({ default: module.OutletsPage })),
);
const ForbiddenPage = lazy(() =>
  import("../pages/ForbiddenPage.jsx").then((module) => ({ default: module.ForbiddenPage })),
);
const NotFoundPage = lazy(() =>
  import("../pages/NotFoundPage.jsx").then((module) => ({ default: module.NotFoundPage })),
);

const withLoader = (node) => <Suspense fallback={<LoadingSpinner />}>{node}</Suspense>;

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={withLoader(<LoginPage />)} />
      <Route path="/forgot-password" element={withLoader(<ForgotPasswordPage />)} />
      <Route path="/forbidden" element={withLoader(<ForbiddenPage />)} />

      <Route element={<ProtectedRoute />}>
        <Route element={<DashboardLayout />}>
          <Route path="/" element={withLoader(<DashboardPage />)} />
          <Route
            path="/users"
            element={withLoader(
              <RequirePermission permission="users.view">
                <UsersPage />
              </RequirePermission>,
            )}
          />
          <Route
            path="/pos"
            element={withLoader(
              <RequirePermission permission="sales.manage">
                <PosPage />
              </RequirePermission>,
            )}
          />
          <Route
            path="/products"
            element={withLoader(
              <RequirePermission permission="products.view">
                <ProductsPage />
              </RequirePermission>,
            )}
          />
          <Route
            path="/inventory"
            element={withLoader(
              <RequirePermission permission="inventory.view">
                <InventoryPage />
              </RequirePermission>,
            )}
          />
          <Route
            path="/purchases"
            element={withLoader(
              <RequirePermission permission="purchases.view">
                <PurchasesPage />
              </RequirePermission>,
            )}
          />
          <Route
            path="/customers"
            element={withLoader(
              <RequirePermission permission="customers.view">
                <CustomersPage />
              </RequirePermission>,
            )}
          />
          <Route
            path="/suppliers"
            element={withLoader(
              <RequirePermission permission="suppliers.view">
                <SuppliersPage />
              </RequirePermission>,
            )}
          />
          <Route
            path="/accounts"
            element={withLoader(
              <RequirePermission permission="accounts.view">
                <AccountsPage />
              </RequirePermission>,
            )}
          />
          <Route
            path="/reports"
            element={withLoader(
              <RequirePermission permission="reports.view">
                <ReportsPage />
              </RequirePermission>,
            )}
          />
          <Route
            path="/outlets"
            element={withLoader(
              <RequirePermission permission="outlets.view">
                <OutletsPage />
              </RequirePermission>,
            )}
          />
        </Route>
      </Route>

      <Route path="/404" element={withLoader(<NotFoundPage />)} />
      <Route path="*" element={<Navigate to="/404" replace />} />
    </Routes>
  );
}
