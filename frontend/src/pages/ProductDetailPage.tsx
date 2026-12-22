import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowDownToLine,
  ArrowUpFromLine,
  SlidersHorizontal,
  Edit3,
  History,
} from 'lucide-react';
import { productService } from '../services/productService';
import { stockService } from '../services/stockService';
import { getApiErrorMessage } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import type { Product, StockMovement } from '../types';
import { LoadingSpinner, MovementTypeBadge, PageHeader, StockStatusBadge } from '../components/ui';
import { formatCurrency, formatDateTime, formatNumber } from '../utils/formatters';

export const ProductDetailPage: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { hasRole } = useAuth();
  const toast = useToast();

  const [product, setProduct] = useState<Product | null>(null);
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const [p, hist] = await Promise.all([
          productService.getById(Number(id)),
          stockService.getHistory({ productId: Number(id), page: 0, size: 15 }),
        ]);
        setProduct(p);
        setMovements(hist.content);
      } catch (err) {
        toast.error('Product not found', getApiErrorMessage(err));
        navigate('/products');
      } finally {
        setLoading(false);
      }
    };
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  if (loading || !product) return <LoadingSpinner label="Loading product details..." />;

  const capacityPct = product.maximumStock > 0
    ? Math.min(100, Math.round((product.currentStock / product.maximumStock) * 100))
    : 0;
  const barColor =
    product.stockStatus === 'OUT_OF_STOCK'
      ? 'bg-red-500'
      : product.stockStatus === 'LOW_STOCK'
      ? 'bg-amber-500'
      : 'bg-emerald-500';

  return (
    <div>
      <div className="mb-4">
        <Link to="/products" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600">
          <ArrowLeft className="h-4 w-4" /> Back to Products
        </Link>
      </div>

      <PageHeader
        title={product.productName}
        subtitle={`SKU: ${product.sku} · Category: ${product.categoryName}`}
        actions={
          <>
            <Link to={`/stock-in?productId=${product.id}`} className="btn-success">
              <ArrowDownToLine className="h-4 w-4" /> Stock-In
            </Link>
            <Link to={`/stock-out?productId=${product.id}`} className="btn-danger">
              <ArrowUpFromLine className="h-4 w-4" /> Stock-Out
            </Link>
            {hasRole('ADMIN', 'MANAGER') && (
              <>
                <Link to={`/stock-adjustment?productId=${product.id}`} className="btn-secondary">
                  <SlidersHorizontal className="h-4 w-4" /> Adjust
                </Link>
                <Link to={`/products/${product.id}/edit`} className="btn-primary">
                  <Edit3 className="h-4 w-4" /> Edit
                </Link>
              </>
            )}
          </>
        }
      />

      {/* Metric strip */}
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="card p-5">
          <p className="text-xs font-semibold uppercase text-slate-500">Current Stock</p>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <p className="tabular-nums text-3xl font-bold text-slate-900">
              {formatNumber(product.currentStock)}{' '}
              <span className="text-sm font-normal text-slate-400">{product.unit}</span>
            </p>
            <StockStatusBadge status={product.stockStatus} />
          </div>
          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100">
            <div className={`h-full rounded-full transition-all ${barColor}`} style={{ width: `${capacityPct}%` }} />
          </div>
          <p className="mt-1.5 text-[11px] text-slate-500">{capacityPct}% of max capacity ({product.maximumStock})</p>
        </div>

        <div className="card p-5">
          <p className="text-xs font-semibold uppercase text-slate-500">Inventory Value (Cost)</p>
          <p className="tabular-nums mt-2 text-2xl font-bold text-slate-900">
            {formatCurrency(product.stockValue)}
          </p>
          <p className="mt-1 text-xs text-slate-500">Unit Cost: {formatCurrency(product.unitCost)}</p>
        </div>

        <div className="card p-5">
          <p className="text-xs font-semibold uppercase text-slate-500">Selling Price</p>
          <p className="tabular-nums mt-2 text-2xl font-bold text-slate-900">
            {formatCurrency(product.sellingPrice)}
          </p>
          <p className="mt-1 text-xs text-emerald-600 font-medium">
            Margin: {formatCurrency(Number(product.sellingPrice) - Number(product.unitCost))} / {product.unit}
          </p>
        </div>

        <div className="card p-5">
          <p className="text-xs font-semibold uppercase text-slate-500">Stock Thresholds</p>
          <div className="mt-2 space-y-1 text-xs text-slate-600">
            <div className="flex justify-between"><span>Minimum</span><strong className="tabular-nums text-slate-900">{product.minimumStock}</strong></div>
            <div className="flex justify-between"><span>Reorder Level</span><strong className="tabular-nums text-amber-700">{product.reorderLevel}</strong></div>
            <div className="flex justify-between"><span>Maximum</span><strong className="tabular-nums text-slate-900">{product.maximumStock}</strong></div>
          </div>
        </div>
      </div>

      {/* Details Card */}
      <div className="card mb-6 grid grid-cols-1 gap-4 p-5 md:grid-cols-3">
        <div>
          <p className="text-[11px] font-semibold uppercase text-slate-400">Barcode</p>
          <p className="mt-1 font-mono text-sm text-slate-800">{product.barcode || '—'}</p>
        </div>
        <div>
          <p className="text-[11px] font-semibold uppercase text-slate-400">Created Date</p>
          <p className="mt-1 text-sm text-slate-800">{formatDateTime(product.createdAt)}</p>
        </div>
        <div>
          <p className="text-[11px] font-semibold uppercase text-slate-400">Last Updated</p>
          <p className="mt-1 text-sm text-slate-800">{formatDateTime(product.updatedAt)}</p>
        </div>
        <div className="md:col-span-3">
          <p className="text-[11px] font-semibold uppercase text-slate-400">Description</p>
          <p className="mt-1 text-sm text-slate-700">{product.description || 'No description provided.'}</p>
        </div>
      </div>

      {/* Product Movement History */}
      <div className="card overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-indigo-600" />
            <h2 className="text-base font-semibold text-slate-900">Product Stock Movement History</h2>
          </div>
          <Link to={`/stock-history?productId=${product.id}`} className="text-xs font-semibold text-indigo-600 hover:text-indigo-700">
            Full Ledger →
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-3">ID</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3 text-right">Previous</th>
                <th className="px-4 py-3 text-right">Change</th>
                <th className="px-4 py-3 text-right">New</th>
                <th className="px-4 py-3">Reference</th>
                <th className="px-4 py-3">Reason</th>
                <th className="px-4 py-3">Performed By</th>
                <th className="px-5 py-3">Date &amp; Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {movements.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-5 py-10 text-center text-xs text-slate-500">
                    No stock movements recorded for this product yet.
                  </td>
                </tr>
              ) : (
                movements.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3 font-mono text-xs text-slate-500">#{m.id}</td>
                    <td className="px-4 py-3"><MovementTypeBadge type={m.movementType} /></td>
                    <td className="tabular-nums px-4 py-3 text-right text-slate-600">{m.previousQuantity}</td>
                    <td className={`tabular-nums px-4 py-3 text-right font-semibold ${m.movementQuantity >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                      {m.movementQuantity >= 0 ? `+${m.movementQuantity}` : m.movementQuantity}
                    </td>
                    <td className="tabular-nums px-4 py-3 text-right font-bold text-slate-900">{m.newQuantity}</td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-600">{m.referenceNumber || '—'}</td>
                    <td className="px-4 py-3 text-xs text-slate-600">{m.reason || '—'}</td>
                    <td className="px-4 py-3 text-xs text-slate-600">{m.performedByName}</td>
                    <td className="px-5 py-3 text-xs text-slate-500">{formatDateTime(m.createdAt)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
