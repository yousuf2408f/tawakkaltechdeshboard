import { Routes, Route, Navigate } from 'react-router-dom';
import { LoginPage } from '../pages/LoginPage';
import { ForgotPasswordPage } from '../pages/ForgotPasswordPage';
import { ChangePasswordPage } from '../pages/ChangePasswordPage';
import { DashboardHomePage } from '../pages/dashboard/DashboardHomePage';
import { SalesPage } from '../pages/dashboard/SalesPage';
import { PurchasesPage } from '../pages/dashboard/PurchasesPage';
import { InventoryPage } from '../pages/dashboard/InventoryPage';
import { CustomersPage } from '../pages/dashboard/CustomersPage';
import { SuppliersPage } from '../pages/dashboard/SuppliersPage';
import { ExpensesPage } from '../pages/dashboard/ExpensesPage';
import { ReportsPage } from '../pages/dashboard/ReportsPage';
import { SettingsPage } from '../pages/dashboard/SettingsPage';
import { NotificationsPage } from '../pages/dashboard/NotificationsPage';
import { AccountingPage } from '../pages/dashboard/AccountingPage';
import { CashBankPage } from '../pages/dashboard/CashBankPage';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { ProtectedRoute } from './ProtectedRoute';
import { PublicRoute } from './PublicRoute';
import { ROUTES } from '../utils/constants';

export function AppRoutes() {
  return (
    <Routes>
      <Route
        path={ROUTES.LOGIN}
        element={
          <PublicRoute>
            <LoginPage />
          </PublicRoute>
        }
      />
      <Route
        path={ROUTES.FORGOT_PASSWORD}
        element={
          <PublicRoute>
            <ForgotPasswordPage />
          </PublicRoute>
        }
      />
      <Route path={ROUTES.CHANGE_PASSWORD} element={<ChangePasswordPage />} />
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<DashboardHomePage />} />
        <Route path="sales" element={<SalesPage />} />
        <Route path="purchases" element={<PurchasesPage />} />
        <Route path="inventory" element={<InventoryPage />} />
        <Route path="customers" element={<CustomersPage />} />
        <Route path="suppliers" element={<SuppliersPage />} />
        <Route path="expenses" element={<ExpensesPage />} />
        <Route path="accounting" element={<AccountingPage />} />
        <Route path="cash-bank" element={<CashBankPage />} />
        <Route path="reports" element={<ReportsPage />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="notifications" element={<NotificationsPage />} />
      </Route>
      <Route path="*" element={<Navigate to={ROUTES.LOGIN} replace />} />
    </Routes>
  );
}
