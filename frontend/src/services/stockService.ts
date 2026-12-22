import { api } from './api';
import type {
  AdjustmentReason,
  ApiResponse,
  MovementType,
  PageResponse,
  Product,
  StockMovement,
  StockOutReason,
} from '../types';

export interface HistoryParams {
  search?: string;
  productId?: number | '';
  movementType?: MovementType | '';
  performedById?: number | '';
  fromDate?: string;
  toDate?: string;
  page?: number;
  size?: number;
  sortDir?: 'asc' | 'desc';
}

function cleanHistoryParams(params: HistoryParams) {
  const clean: Record<string, unknown> = {};
  if (params.search) clean.search = params.search;
  if (params.productId) clean.productId = params.productId;
  if (params.movementType) clean.movementType = params.movementType;
  if (params.performedById) clean.performedById = params.performedById;
  if (params.fromDate) clean.fromDate = new Date(`${params.fromDate}T00:00:00.000Z`).toISOString();
  if (params.toDate) clean.toDate = new Date(`${params.toDate}T23:59:59.999Z`).toISOString();
  clean.sortDir = params.sortDir ?? 'desc';
  return clean;
}

export const stockService = {
  async stockIn(payload: {
    productId: number;
    quantity: number;
    supplierId?: number | null;
    referenceNumber?: string;
    unitCost?: number;
    remarks?: string;
  }): Promise<StockMovement> {
    const res = await api.post<ApiResponse<StockMovement>>('/stock/in', payload);
    return res.data.data;
  },
  async stockOut(payload: {
    productId: number;
    quantity: number;
    reason: StockOutReason;
    referenceNumber?: string;
    remarks?: string;
  }): Promise<StockMovement> {
    const res = await api.post<ApiResponse<StockMovement>>('/stock/out', payload);
    return res.data.data;
  },
  async adjustStock(payload: {
    productId: number;
    actualPhysicalStock: number;
    reason: AdjustmentReason;
    referenceNumber?: string;
    remarks?: string;
  }): Promise<StockMovement> {
    const res = await api.post<ApiResponse<StockMovement>>('/stock/adjustment', payload);
    return res.data.data;
  },
  async getCurrentStock(search?: string, size = 100): Promise<PageResponse<Product>> {
    const res = await api.get<ApiResponse<PageResponse<Product>>>('/stock/current', {
      params: { search, size, sortBy: 'productName', sortDir: 'asc' },
    });
    return res.data.data;
  },
  async getHistory(params: HistoryParams = {}): Promise<PageResponse<StockMovement>> {
    const clean = {
      ...cleanHistoryParams(params),
      page: params.page ?? 0,
      size: params.size ?? 15,
    };
    const res = await api.get<ApiResponse<PageResponse<StockMovement>>>('/stock/history', { params: clean });
    return res.data.data;
  },
  async getMovementById(id: number): Promise<StockMovement> {
    const res = await api.get<ApiResponse<StockMovement>>(`/stock/history/${id}`);
    return res.data.data;
  },
  async exportCsv(params: HistoryParams = {}): Promise<void> {
    const clean = cleanHistoryParams(params);
    const res = await api.get('/reports/export/csv', {
      params: clean,
      responseType: 'blob',
    });
    const url = window.URL.createObjectURL(new Blob([res.data], { type: 'text/csv;charset=utf-8;' }));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `stock-movements-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  },
};
