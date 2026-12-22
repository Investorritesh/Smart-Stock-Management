import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Plus,
  Search,
  Eye,
  Edit3,
  PowerOff,
  ArrowUpDown,
  Package,
} from 'lucide-react';
import { productService } from '../services/productService';
import { categoryService } from '../services/domainServices';
import { getApiErrorMessage } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { useDebounce } from '../hooks/useDebounce';
import type { Category, PageResponse, Product, StockStatus } from '../types';
import {
  ConfirmDialog,
  EmptyState,
  LoadingSpinner,
  PageHeader,
  Pagination,
  StockStatusBadge,
} from '../components/ui';
import { formatCurrency, formatNumber } from '../utils/formatters';

export const ProductsPage: React.FC = () => {
  const { hasRole } = useAuth();
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const debouncedSearch = useDebounce(search, 300);
  const [categoryId, setCategoryId] = useState<number | ''>('');
  const [stockStatus, setStockStatus] = useState<StockStatus | ''>('');
  const [activeFilter, setActiveFilter] = useState<'true' | 'false' | 'all'>('true');
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(0);
  const size = 10;

  const [categories, setCategories] = useState<Category[]>([]);
  const [data, setData] = useState<PageResponse<Product> | null>(null);
  const [loading, setLoading] = useState(true);
  const [deactivateTarget, setDeactivateTarget] = useState<Product | null>(null);
  const [deactivating, setDeactivating] = useState(false);

  useEffect(() => {
    const paramQ = searchParams.get('search');
    if (paramQ !== null && paramQ !== search) {
      setSearch(paramQ);
      setPage(0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  useEffect(() => {
    categoryService.list().then(setCategories).catch(() => {});
  }, []);

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const res = await productService.list({
        search: debouncedSearch,
        categoryId,
        stockStatus,
        active: activeFilter === 'all' ? '' : activeFilter === 'true',
        page,
        size,
        sortBy,
        sortDir,
      });
      setData(res);
    } catch (err) {
      toast.error('Failed to load products', getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch, categoryId, stockStatus, activeFilter, page, sortBy, sortDir]);

  const toggleSort = (field: string) => {
    if (sortBy === field) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(field);
      setSortDir('asc');
    }
    setPage(0);
  };

  const handleDeactivate = async () => {
    if (!deactivateTarget) return;
    setDeactivating(true);
    try {
      await productService.deactivate(deactivateTarget.id);
      toast.success('Product deactivated', `${deactivateTarget.productName} is now inactive.`);
      setDeactivateTarget(null);
      fetchProducts();
    } catch (err) {
      toast.error('Deactivation failed', getApiErrorMessage(err));
    } finally {
      setDeactivating(false);
    }
  };

  const canManage = hasRole('ADMIN', 'MANAGER');

  return (
    <div>
      <PageHeader
        title="Products"
        subtitle="Manage catalog metadata, pricing, SKUs, and reorder thresholds."
        actions={
          canManage && (
            <Link to="/products/new" className="btn-primary">
              <Plus className="h-4 w-4" /> Add Product
            </Link>
          )
        }
      />

      {/* Filters bar */}
      <div className="card mb-5 p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-5">
          <div className="relative xl:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(0);
                if (searchParams.has('search')) setSearchParams({});
              }}
              placeholder="Search by product name, SKU, or barcode..."
              className="input-field pl-9"
            />
          </div>

          <select
            value={categoryId}
            onChange={(e) => {
              setCategoryId(e.target.value ? Number(e.target.value) : '');
              setPage(0);
            }}
            className="input-field"
          >
            <option value="">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            value={stockStatus}
            onChange={(e) => {
              setStockStatus(e.target.value as StockStatus | '');
              setPage(0);
            }}
            className="input-field"
          >
            <option value="">All Stock States</option>
            <option value="IN_STOCK">In Stock</option>
            <option value="LOW_STOCK">Low Stock</option>
            <option value="OUT_OF_STOCK">Out of Stock</option>
          </select>

          <select
            value={activeFilter}
            onChange={(e) => {
              setActiveFilter(e.target.value as 'true' | 'false' | 'all');
              setPage(0);
            }}
            className="input-field"
          >
            <option value="true">Active Only</option>
            <option value="false">Inactive Only</option>
            <option value="all">All Statuses</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        {loading ? (
          <LoadingSpinner label="Loading products..." />
        ) : !data || data.content.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={<Package className="h-6 w-6" />}
              title="No products found"
              description="Try adjusting your search or filters, or add a new product to your catalog."
              action={
                canManage && (
                  <Link to="/products/new" className="btn-primary">
                    <Plus className="h-4 w-4" /> Add Product
                  </Link>
                )
              }
            />
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-3">
                      <button onClick={() => toggleSort('productName')} className="inline-flex items-center gap-1 hover:text-slate-900">
                        Product <ArrowUpDown className="h-3 w-3" />
                      </button>
                    </th>
                    <th className="px-4 py-3">SKU</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3 text-right">
                      <button onClick={() => toggleSort('currentStock')} className="inline-flex items-center gap-1 hover:text-slate-900">
                        Stock <ArrowUpDown className="h-3 w-3" />
                      </button>
                    </th>
                    <th className="px-4 py-3 text-right">Reorder</th>
                    <th className="px-4 py-3 text-right">Unit Cost</th>
                    <th className="px-4 py-3 text-right">Selling Price</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.content.map((p) => (
                    <tr key={p.id} className="transition hover:bg-slate-50/70">
                      <td className="px-5 py-3.5">
                        <Link
                          to={`/products/${p.id}`}
                          className="font-semibold text-slate-900 hover:text-indigo-600"
                        >
                          {p.productName}
                        </Link>
                        {!p.active && (
                          <span className="ml-2 rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-slate-600">
                            Inactive
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-xs text-slate-600">{p.sku}</td>
                      <td className="px-4 py-3.5 text-slate-600">{p.categoryName}</td>
                      <td className="tabular-nums px-4 py-3.5 text-right font-bold text-slate-900">
                        {formatNumber(p.currentStock)}{' '}
                        <span className="text-xs font-normal text-slate-400">{p.unit}</span>
                      </td>
                      <td className="tabular-nums px-4 py-3.5 text-right text-slate-500">
                        {p.reorderLevel}
                      </td>
                      <td className="tabular-nums px-4 py-3.5 text-right text-slate-600">
                        {formatCurrency(p.unitCost)}
                      </td>
                      <td className="tabular-nums px-4 py-3.5 text-right font-medium text-slate-900">
                        {formatCurrency(p.sellingPrice)}
                      </td>
                      <td className="px-4 py-3.5">
                        <StockStatusBadge status={p.stockStatus} />
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-end gap-1">
                          <Link
                            to={`/products/${p.id}`}
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-indigo-600"
                            title="View details"
                          >
                            <Eye className="h-4 w-4" />
                          </Link>
                          {canManage && (
                            <>
                              <Link
                                to={`/products/${p.id}/edit`}
                                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-indigo-600"
                                title="Edit product"
                              >
                                <Edit3 className="h-4 w-4" />
                              </Link>
                              {p.active && (
                                <button
                                  onClick={() => setDeactivateTarget(p)}
                                  className="rounded-lg p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600"
                                  title="Deactivate product"
                                >
                                  <PowerOff className="h-4 w-4" />
                                </button>
                              )}
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination
              page={data.page}
              totalPages={data.totalPages}
              totalElements={data.totalElements}
              size={data.size}
              onPageChange={setPage}
            />
          </>
        )}
      </div>

      <ConfirmDialog
        open={!!deactivateTarget}
        onClose={() => setDeactivateTarget(null)}
        onConfirm={handleDeactivate}
        loading={deactivating}
        title="Deactivate product?"
        confirmLabel="Deactivate"
        message={
          <>
            Are you sure you want to deactivate <strong>{deactivateTarget?.productName}</strong>?
            Historical stock movements will be preserved for audit compliance.
          </>
        }
      />
    </div>
  );
};
