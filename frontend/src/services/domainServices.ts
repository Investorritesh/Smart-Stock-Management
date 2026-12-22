import { api } from './api';
import type {
  ApiResponse,
  Category,
  DashboardSummary,
  NotificationItem,
  PageResponse,
  Product,
  Role,
  StockMovement,
  StockOverview,
  Supplier,
  User,
} from '../types';

export const dashboardService = {
  async getSummary(): Promise<DashboardSummary> {
    const res = await api.get<ApiResponse<DashboardSummary>>('/dashboard/summary');
    return res.data.data;
  },
  async getOverview(months = 6): Promise<StockOverview> {
    const res = await api.get<ApiResponse<StockOverview>>('/dashboard/stock-overview', { params: { months } });
    return res.data.data;
  },
  async getRecentActivities(limit = 10): Promise<StockMovement[]> {
    const res = await api.get<ApiResponse<StockMovement[]>>('/dashboard/recent-activities', { params: { limit } });
    return res.data.data;
  },
  async getLowStock(limit = 10): Promise<Product[]> {
    const res = await api.get<ApiResponse<Product[]>>('/dashboard/low-stock', { params: { limit } });
    return res.data.data;
  },
};

export const notificationService = {
  async list(params: { unreadOnly?: boolean; activeOnly?: boolean; page?: number; size?: number } = {}): Promise<PageResponse<NotificationItem>> {
    const res = await api.get<ApiResponse<PageResponse<NotificationItem>>>('/notifications', { params });
    return res.data.data;
  },
  async getUnreadCount(): Promise<number> {
    const res = await api.get<ApiResponse<{ unreadCount: number }>>('/notifications/unread-count');
    return res.data.data.unreadCount;
  },
  async markAsRead(id: number): Promise<NotificationItem> {
    const res = await api.put<ApiResponse<NotificationItem>>(`/notifications/${id}/read`);
    return res.data.data;
  },
  async markAllAsRead(): Promise<number> {
    const res = await api.put<ApiResponse<{ updatedCount: number }>>('/notifications/read-all');
    return res.data.data.updatedCount;
  },
};

export const categoryService = {
  async list(): Promise<Category[]> {
    const res = await api.get<ApiResponse<Category[]>>('/categories');
    return res.data.data;
  },
  async create(payload: { name: string; description?: string }): Promise<Category> {
    const res = await api.post<ApiResponse<Category>>('/categories', payload);
    return res.data.data;
  },
  async update(id: number, payload: { name: string; description?: string }): Promise<Category> {
    const res = await api.put<ApiResponse<Category>>(`/categories/${id}`, payload);
    return res.data.data;
  },
  async remove(id: number): Promise<void> {
    await api.delete(`/categories/${id}`);
  },
};

export const supplierService = {
  async list(search = '', page = 0, size = 20): Promise<PageResponse<Supplier>> {
    const res = await api.get<ApiResponse<PageResponse<Supplier>>>('/suppliers', { params: { search, page, size } });
    return res.data.data;
  },
  async listAll(): Promise<Supplier[]> {
    const res = await api.get<ApiResponse<Supplier[]>>('/suppliers/all');
    return res.data.data;
  },
  async create(payload: Omit<Supplier, 'id' | 'createdAt'>): Promise<Supplier> {
    const res = await api.post<ApiResponse<Supplier>>('/suppliers', payload);
    return res.data.data;
  },
  async update(id: number, payload: Omit<Supplier, 'id' | 'createdAt'>): Promise<Supplier> {
    const res = await api.put<ApiResponse<Supplier>>(`/suppliers/${id}`, payload);
    return res.data.data;
  },
  async remove(id: number): Promise<void> {
    await api.delete(`/suppliers/${id}`);
  },
};

export const userService = {
  async list(search = '', page = 0, size = 20): Promise<PageResponse<User>> {
    const res = await api.get<ApiResponse<PageResponse<User>>>('/users', { params: { search, page, size } });
    return res.data.data;
  },
  async lookup(): Promise<User[]> {
    const res = await api.get<ApiResponse<PageResponse<User>>>('/users/lookup');
    return res.data.data.content;
  },
  async create(payload: { fullName: string; email: string; password: string; role: Role; active: boolean }): Promise<User> {
    const res = await api.post<ApiResponse<User>>('/users', payload);
    return res.data.data;
  },
  async update(id: number, payload: { fullName: string; role: Role; active: boolean; newPassword?: string }): Promise<User> {
    const res = await api.put<ApiResponse<User>>(`/users/${id}`, payload);
    return res.data.data;
  },
};
