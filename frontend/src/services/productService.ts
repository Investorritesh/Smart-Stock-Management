import { api } from './api';
import type { ApiResponse, PageResponse, Product, StockStatus } from '../types';

export interface ProductFilterParams {
  search?: string;
  categoryId?: number | '';
  stockStatus?: StockStatus | '';
  active?: boolean | '';
  page?: number;
  size?: number;
  sortBy?: string;
  sortDir?: 'asc' | 'desc';
}

export interface ProductCreatePayload {
  productName: string;
  sku: string;
  barcode?: string;
  description?: string;
  categoryId: number;
  unit: string;
  initialStock?: number;
  minimumStock: number;
  maximumStock: number;
  reorderLevel: number;
  unitCost: number;
  sellingPrice: number;
  active?: boolean;
}

export interface ProductUpdatePayload {
  productName: string;
  sku: string;
  barcode?: string;
  description?: string;
  categoryId: number;
  unit: string;
  minimumStock: number;
  maximumStock: number;
  reorderLevel: number;
  unitCost: number;
  sellingPrice: number;
  active: boolean;
}

export const productService = {
  async list(params: ProductFilterParams = {}): Promise<PageResponse<Product>> {
    const cleanParams: Record<string, unknown> = {};
    if (params.search) cleanParams.search = params.search;
    if (params.categoryId !== '' && params.categoryId !== undefined) cleanParams.categoryId = params.categoryId;
    if (params.stockStatus) cleanParams.stockStatus = params.stockStatus;
    if (params.active !== '' && params.active !== undefined) cleanParams.active = params.active;
    cleanParams.page = params.page ?? 0;
    cleanParams.size = params.size ?? 10;
    cleanParams.sortBy = params.sortBy ?? 'createdAt';
    cleanParams.sortDir = params.sortDir ?? 'desc';
    const res = await api.get<ApiResponse<PageResponse<Product>>>('/products', { params: cleanParams });
    return res.data.data;
  },
  async getById(id: number): Promise<Product> {
    const res = await api.get<ApiResponse<Product>>(`/products/${id}`);
    return res.data.data;
  },
  async create(payload: ProductCreatePayload): Promise<Product> {
    const res = await api.post<ApiResponse<Product>>('/products', payload);
    return res.data.data;
  },
  async update(id: number, payload: ProductUpdatePayload): Promise<Product> {
    const res = await api.put<ApiResponse<Product>>(`/products/${id}`, payload);
    return res.data.data;
  },
  async updateThresholds(id: number, payload: { minimumStock: number; reorderLevel: number; maximumStock: number }): Promise<Product> {
    const res = await api.put<ApiResponse<Product>>(`/products/${id}/thresholds`, payload);
    return res.data.data;
  },
  async deactivate(id: number): Promise<void> {
    await api.delete(`/products/${id}`);
  },
};
