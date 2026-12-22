import React from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { AppLayout } from '../layouts/AppLayout';
import { ProtectedRoute } from './ProtectedRoute';
import { LoginPage } from '../pages/LoginPage';
import { DashboardPage } from '../pages/DashboardPage';
import { ProductsPage } from '../pages/ProductsPage';
import { ProductFormPage } from '../pages/ProductFormPage';
import { ProductDetailPage } from '../pages/ProductDetailPage';
import { CategoriesPage } from '../pages/CategoriesPage';
import { StockInPage } from '../pages/StockInPage';
import { StockOutPage } from '../pages/StockOutPage';
import { StockAdjustmentPage } from '../pages/StockAdjustmentPage';
import { StockHistoryPage } from '../pages/StockHistoryPage';
import { LowStockAlertsPage } from '../pages/LowStockAlertsPage';
import { SuppliersPage } from '../pages/SuppliersPage';
import { ReportsPage } from '../pages/ReportsPage';
import { UsersPage } from '../pages/UsersPage';
import { SettingsPage } from '../pages/SettingsPage';

export const AppRoutes: React.FC = () => {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />

      <Route
        path="/"
        element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<DashboardPage />} />
        <Route path="products" element={<ProductsPage />} />
        <Route
          path="products/new"
          element={
            <ProtectedRoute roles={['ADMIN', 'MANAGER']}>
              <ProductFormPage />
            </ProtectedRoute>
          }
        />
        <Route path="products/:id" element={<ProductDetailPage />} />
        <Route
          path="products/:id/edit"
          element={
            <ProtectedRoute roles={['ADMIN', 'MANAGER']}>
              <ProductFormPage />
            </ProtectedRoute>
          }
        />
        <Route path="categories" element={<CategoriesPage />} />
        <Route path="stock-in" element={<StockInPage />} />
        <Route path="stock-out" element={<StockOutPage />} />
        <Route
          path="stock-adjustment"
          element={
            <ProtectedRoute roles={['ADMIN', 'MANAGER']}>
              <StockAdjustmentPage />
            </ProtectedRoute>
          }
        />
        <Route path="stock-history" element={<StockHistoryPage />} />
        <Route path="alerts" element={<LowStockAlertsPage />} />
        <Route path="suppliers" element={<SuppliersPage />} />
        <Route
          path="reports"
          element={
            <ProtectedRoute roles={['ADMIN', 'MANAGER']}>
              <ReportsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="users"
          element={
            <ProtectedRoute roles={['ADMIN']}>
              <UsersPage />
            </ProtectedRoute>
          }
        />
        <Route path="settings" element={<SettingsPage />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};
