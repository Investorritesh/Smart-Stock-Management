export type Role = 'ADMIN' | 'MANAGER' | 'EMPLOYEE';
export type MovementType = 'STOCK_IN' | 'STOCK_OUT' | 'ADJUSTMENT';
export type StockStatus = 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK';
export type NotificationType = 'LOW_STOCK' | 'OUT_OF_STOCK';

export type StockOutReason =
  | 'CUSTOMER_SALE'
  | 'DAMAGED_GOODS'
  | 'INTERNAL_USAGE'
  | 'EXPIRED_PRODUCT'
  | 'OTHER';

export type AdjustmentReason =
  | 'PHYSICAL_STOCK_VERIFICATION'
  | 'DAMAGED_INVENTORY_CORRECTION'
  | 'MISSING_INVENTORY_CORRECTION'
  | 'DATA_CORRECTION'
  | 'OTHER';

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  errors?: Record<string, string>;
  timestamp: string;
}

export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
}

export interface User {
  id: number;
  fullName: string;
  email: string;
  role: Role;
  active: boolean;
  createdAt: string;
}

export interface AuthResponse {
  accessToken: string;
  tokenType: string;
  expiresInMs: number;
  user: User;
}

export interface Category {
  id: number;
  name: string;
  description?: string;
  productCount: number;
  createdAt: string;
}

export interface Supplier {
  id: number;
  supplierName: string;
  contactPerson?: string;
  email?: string;
  phone?: string;
  address?: string;
  createdAt: string;
}

export interface Product {
  id: number;
  productName: string;
  sku: string;
  barcode?: string;
  description?: string;
  categoryId: number;
  categoryName: string;
  unit: string;
  currentStock: number;
  minimumStock: number;
  maximumStock: number;
  reorderLevel: number;
  unitCost: number;
  sellingPrice: number;
  stockValue: number;
  stockStatus: StockStatus;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface StockMovement {
  id: number;
  productId: number;
  productName: string;
  sku: string;
  unit: string;
  supplierId?: number;
  supplierName?: string;
  movementType: MovementType;
  previousQuantity: number;
  movementQuantity: number;
  newQuantity: number;
  unitCost?: number;
  referenceNumber?: string;
  reason?: string;
  remarks?: string;
  performedById: number;
  performedByName: string;
  performedByEmail: string;
  resultingStockStatus: StockStatus;
  createdAt: string;
}

export interface NotificationItem {
  id: number;
  productId: number;
  productName: string;
  sku: string;
  categoryName: string;
  currentStock: number;
  reorderLevel: number;
  title: string;
  message: string;
  notificationType: NotificationType;
  isRead: boolean;
  resolved: boolean;
  resolvedAt?: string;
  createdAt: string;
}

export interface DashboardSummary {
  totalProducts: number;
  totalAvailableStock: number;
  lowStockProducts: number;
  outOfStockProducts: number;
  inStockProducts: number;
  totalStockInToday: number;
  totalStockOutToday: number;
  unreadNotifications: number;
  totalInventoryValue: number;
}

export interface StockOverview {
  stockDistribution: { status: string; label: string; count: number }[];
  categoryDistribution: {
    categoryName: string;
    productCount: number;
    totalStock: number;
    inventoryValue: number;
  }[];
  monthlyTrends: {
    month: string;
    stockIn: number;
    stockOut: number;
    adjustments: number;
  }[];
}
