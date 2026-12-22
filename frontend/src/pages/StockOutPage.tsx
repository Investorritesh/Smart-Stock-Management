import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowUpFromLine, CheckCircle2, AlertTriangle, ArrowRight } from 'lucide-react';
import { stockService } from '../services/stockService';
import { getApiErrorMessage } from '../services/api';
import { useToast } from '../contexts/ToastContext';
import { useNotifications } from '../contexts/NotificationContext';
import { useAuth } from '../contexts/AuthContext';
import type { Product, StockMovement, StockOutReason } from '../types';
import { ConfirmDialog, LoadingSpinner, PageHeader, StockStatusBadge } from '../components/ui';
import { formatNumber, STOCK_OUT_REASON_OPTIONS } from '../utils/formatters';

const schema = z.object({
  productId: z.coerce.number().min(1, 'Please select a product'),
  quantity: z.coerce.number().int().positive('Quantity must be greater than zero'),
  reason: z.enum(['CUSTOMER_SALE', 'DAMAGED_GOODS', 'INTERNAL_USAGE', 'EXPIRED_PRODUCT', 'OTHER']),
  referenceNumber: z.string().max(100).optional(),
  remarks: z.string().max(1000).optional(),
});

type FormValues = z.infer<typeof schema>;

export const StockOutPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const toast = useToast();
  const { refreshUnreadCount } = useNotifications();

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [pendingValues, setPendingValues] = useState<FormValues | null>(null);
  const [lastResult, setLastResult] = useState<StockMovement | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      productId: Number(searchParams.get('productId')) || 0,
      quantity: 1,
      reason: 'CUSTOMER_SALE',
      referenceNumber: '',
      remarks: '',
    },
  });

  const loadProducts = async () => {
    try {
      const res = await stockService.getCurrentStock('', 200);
      setProducts(res.content);
      const paramId = Number(searchParams.get('productId'));
      if (paramId) setValue('productId', paramId);
    } catch (err) {
      toast.error('Failed to load products', getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProducts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selectedProductId = watch('productId');
  const qty = Number(watch('quantity')) || 0;
  const selectedProduct = useMemo(
    () => products.find((p) => p.id === Number(selectedProductId)),
    [products, selectedProductId]
  );

  const exceedsAvailable = !!selectedProduct && qty > selectedProduct.currentStock;
  const projectedStock = selectedProduct ? selectedProduct.currentStock - Math.max(0, qty) : 0;

  const onRequestSubmit = (values: FormValues) => {
    const product = products.find((p) => p.id === Number(values.productId));
    if (!product) return;
    if (values.quantity > product.currentStock) {
      toast.error(
        'Insufficient Stock',
        `Available: ${product.currentStock} ${product.unit}. Requested: ${values.quantity}.`
      );
      return;
    }
    setPendingValues(values);
  };

  const handleConfirmedSubmit = async () => {
    if (!pendingValues) return;
    setSubmitting(true);
    try {
      const result = await stockService.stockOut({
        productId: pendingValues.productId,
        quantity: pendingValues.quantity,
        reason: pendingValues.reason as StockOutReason,
        referenceNumber: pendingValues.referenceNumber || undefined,
        remarks: pendingValues.remarks || undefined,
      });
      setLastResult(result);
      toast.success(
        'Stock-Out Recorded',
        `${result.productName}: ${result.previousQuantity} → ${result.newQuantity} ${result.unit}`
      );
      if (result.resultingStockStatus !== 'IN_STOCK') {
        toast.warning(
          result.resultingStockStatus === 'OUT_OF_STOCK' ? 'Out of Stock Alert' : 'Low Stock Warning',
          `${result.productName} now has ${result.newQuantity} ${result.unit} remaining.`
        );
      }
      setPendingValues(null);
      await Promise.all([loadProducts(), refreshUnreadCount()]);
      reset({
        productId: pendingValues.productId,
        quantity: 1,
        reason: pendingValues.reason,
        referenceNumber: '',
        remarks: '',
      });
    } catch (err) {
      toast.error('Stock-Out Failed', getApiErrorMessage(err));
      setPendingValues(null);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading inventory catalog..." />;

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader
        title="Stock-Out"
        subtitle="Dispatch or remove inventory with row-level locking and negative-stock prevention."
      />

      {lastResult && (
        <div className="mb-6 flex flex-col items-start justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
            <div>
              <p className="text-sm font-semibold text-emerald-900">
                Stock-Out #{lastResult.id} Completed ({lastResult.referenceNumber})
              </p>
              <p className="text-xs text-emerald-700">
                {lastResult.productName}: {lastResult.previousQuantity} − {Math.abs(lastResult.movementQuantity)} ={' '}
                <strong>{lastResult.newQuantity} {lastResult.unit}</strong>
              </p>
            </div>
          </div>
          <Link to="/stock-history" className="text-xs font-semibold text-emerald-800 hover:underline">
            View in History →
          </Link>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <form onSubmit={handleSubmit(onRequestSubmit)} className="card space-y-5 p-6 lg:col-span-2">
          <div>
            <label className="label-text">Product *</label>
            <select {...register('productId')} className="input-field">
              <option value={0}>Select a product...</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.productName} ({p.sku}) — Available: {p.currentStock} {p.unit}
                </option>
              ))}
            </select>
            {errors.productId && <p className="mt-1 text-xs text-red-600">{errors.productId.message}</p>}
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div>
              <label className="label-text">Stock-Out Quantity *</label>
              <input
                type="number"
                min={1}
                {...register('quantity')}
                className={`input-field tabular-nums text-base font-semibold ${exceedsAvailable ? 'border-red-400 focus:border-red-500 focus:ring-red-500/20' : ''}`}
              />
              {errors.quantity && <p className="mt-1 text-xs text-red-600">{errors.quantity.message}</p>}
              {exceedsAvailable && (
                <p className="mt-1 text-xs font-medium text-red-600">
                  Cannot exceed available stock ({selectedProduct.currentStock} {selectedProduct.unit})
                </p>
              )}
            </div>

            <div>
              <label className="label-text">Reason *</label>
              <select {...register('reason')} className="input-field">
                {STOCK_OUT_REASON_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="label-text">Reference Number</label>
              <input {...register('referenceNumber')} placeholder="Auto-generated if blank (e.g., SO-2026-001)" className="input-field font-mono" />
            </div>
          </div>

          <div>
            <label className="label-text">Remarks</label>
            <textarea {...register('remarks')} rows={3} placeholder="Customer order ID, damage report notes, department..." className="input-field" />
          </div>

          <div className="flex items-center justify-between border-t border-slate-100 pt-4">
            <p className="text-xs text-slate-500">
              Performed by: <strong className="text-slate-700">{user?.fullName}</strong>
            </p>
            <button type="submit" disabled={submitting || exceedsAvailable || !selectedProduct || selectedProduct.currentStock === 0} className="btn-danger">
              <ArrowUpFromLine className="h-4 w-4" /> Review &amp; Remove Stock
            </button>
          </div>
        </form>

        {/* Live Balance Preview */}
        <div className="card h-fit p-6">
          <h3 className="text-sm font-semibold text-slate-900">Available Stock Check</h3>
          {!selectedProduct ? (
            <p className="mt-4 text-xs text-slate-500">
              Select a product to inspect its available quantity before removing stock.
            </p>
          ) : (
            <div className="mt-4 space-y-4">
              <div className="rounded-lg bg-slate-50 p-3.5">
                <p className="text-xs font-semibold text-slate-900">{selectedProduct.productName}</p>
                <p className="font-mono text-[11px] text-slate-500">{selectedProduct.sku}</p>
                <div className="mt-2 flex items-center justify-between">
                  <StockStatusBadge status={selectedProduct.stockStatus} />
                  <span className="text-xs font-bold text-slate-900">
                    {formatNumber(selectedProduct.currentStock)} {selectedProduct.unit}
                  </span>
                </div>
              </div>

              <div className={`flex items-center justify-between rounded-xl border p-4 text-center ${exceedsAvailable ? 'border-red-300 bg-red-50' : 'border-slate-200 bg-slate-50/70'}`}>
                <div>
                  <p className="text-[10px] font-semibold uppercase text-slate-500">Available</p>
                  <p className="tabular-nums text-xl font-bold text-slate-800">{formatNumber(selectedProduct.currentStock)}</p>
                </div>
                <div className="flex flex-col items-center">
                  <span className="tabular-nums text-xs font-bold text-red-600">−{Math.max(0, qty)}</span>
                  <ArrowRight className="h-4 w-4 text-red-500" />
                </div>
                <div>
                  <p className="text-[10px] font-semibold uppercase text-slate-500">Remaining</p>
                  <p className={`tabular-nums text-xl font-bold ${exceedsAvailable ? 'text-red-600' : projectedStock <= selectedProduct.reorderLevel ? 'text-amber-600' : 'text-slate-900'}`}>
                    {exceedsAvailable ? 'Invalid' : formatNumber(projectedStock)}
                  </p>
                </div>
              </div>

              {!exceedsAvailable && projectedStock <= selectedProduct.reorderLevel && (
                <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-[11px] text-amber-800">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                  <p>
                    {projectedStock === 0
                      ? 'This transaction will mark the product OUT OF STOCK and trigger an urgent alert.'
                      : `Stock will fall at or below the reorder level (${selectedProduct.reorderLevel}) and trigger a low-stock alert.`}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={!!pendingValues}
        onClose={() => setPendingValues(null)}
        onConfirm={handleConfirmedSubmit}
        loading={submitting}
        title="Confirm Stock-Out Operation"
        confirmLabel="Confirm Stock-Out"
        variant="danger"
        message={
          selectedProduct && pendingValues && (
            <div className="space-y-2">
              <p>
                Remove <strong>{pendingValues.quantity} {selectedProduct.unit}</strong> of{' '}
                <strong>{selectedProduct.productName}</strong>?
              </p>
              <p className="rounded-lg bg-slate-100 px-3 py-2 font-mono text-xs text-slate-700">
                {selectedProduct.currentStock} → {selectedProduct.currentStock - pendingValues.quantity} {selectedProduct.unit}
              </p>
              <p className="text-xs text-slate-500">
                This action is recorded permanently in the immutable stock movement ledger.
              </p>
            </div>
          )
        }
      />
    </div>
  );
};
