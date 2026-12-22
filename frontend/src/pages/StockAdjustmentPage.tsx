import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { SlidersHorizontal, CheckCircle2, ShieldCheck } from 'lucide-react';
import { stockService } from '../services/stockService';
import { getApiErrorMessage } from '../services/api';
import { useToast } from '../contexts/ToastContext';
import { useNotifications } from '../contexts/NotificationContext';
import { useAuth } from '../contexts/AuthContext';
import type { AdjustmentReason, Product, StockMovement } from '../types';
import { ConfirmDialog, LoadingSpinner, PageHeader } from '../components/ui';
import { ADJUSTMENT_REASON_OPTIONS, formatNumber } from '../utils/formatters';

const schema = z.object({
  productId: z.coerce.number().min(1, 'Please select a product'),
  actualPhysicalStock: z.coerce.number().int().min(0, 'Physical stock cannot be negative'),
  reason: z.enum([
    'PHYSICAL_STOCK_VERIFICATION',
    'DAMAGED_INVENTORY_CORRECTION',
    'MISSING_INVENTORY_CORRECTION',
    'DATA_CORRECTION',
    'OTHER',
  ]),
  referenceNumber: z.string().max(100).optional(),
  remarks: z.string().max(1000).optional(),
});

type FormValues = z.infer<typeof schema>;

export const StockAdjustmentPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const toast = useToast();
  const { refreshUnreadCount } = useNotifications();

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [pending, setPending] = useState<FormValues | null>(null);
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
      actualPhysicalStock: 0,
      reason: 'PHYSICAL_STOCK_VERIFICATION',
      referenceNumber: '',
      remarks: '',
    },
  });

  const loadProducts = async () => {
    try {
      const res = await stockService.getCurrentStock('', 200);
      setProducts(res.content);
      const paramId = Number(searchParams.get('productId'));
      if (paramId) {
        const match = res.content.find((p) => p.id === paramId);
        if (match) {
          setValue('productId', match.id);
          setValue('actualPhysicalStock', match.currentStock);
        }
      }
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
  const physicalCount = Number(watch('actualPhysicalStock'));
  const selectedProduct = useMemo(
    () => products.find((p) => p.id === Number(selectedProductId)),
    [products, selectedProductId]
  );

  useEffect(() => {
    if (selectedProduct && !Number.isNaN(selectedProduct.currentStock)) {
      setValue('actualPhysicalStock', selectedProduct.currentStock);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedProductId]);

  const diff = selectedProduct && Number.isFinite(physicalCount) ? physicalCount - selectedProduct.currentStock : 0;

  const onRequestSubmit = (values: FormValues) => {
    if (!selectedProduct) return;
    if (values.actualPhysicalStock === selectedProduct.currentStock) {
      toast.warning('No adjustment needed', 'Physical stock already matches current system stock.');
      return;
    }
    setPending(values);
  };

  const handleConfirm = async () => {
    if (!pending) return;
    setSubmitting(true);
    try {
      const result = await stockService.adjustStock({
        productId: pending.productId,
        actualPhysicalStock: pending.actualPhysicalStock,
        reason: pending.reason as AdjustmentReason,
        referenceNumber: pending.referenceNumber || undefined,
        remarks: pending.remarks || undefined,
      });
      setLastResult(result);
      toast.success(
        'Adjustment Approved',
        `${result.productName} updated ${result.previousQuantity} → ${result.newQuantity} (${result.movementQuantity > 0 ? '+' : ''}${result.movementQuantity})`
      );
      setPending(null);
      await Promise.all([loadProducts(), refreshUnreadCount()]);
      reset({
        productId: pending.productId,
        actualPhysicalStock: result.newQuantity,
        reason: pending.reason,
        referenceNumber: '',
        remarks: '',
      });
    } catch (err) {
      toast.error('Adjustment Failed', getApiErrorMessage(err));
      setPending(null);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading inventory catalog..." />;

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader
        title="Stock Adjustment"
        subtitle="Reconcile system stock balances with verified physical inventory counts (ADMIN / MANAGER only)."
      />

      {lastResult && (
        <div className="mb-6 flex flex-col items-start justify-between gap-3 rounded-xl border border-indigo-200 bg-indigo-50 p-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-indigo-600" />
            <div>
              <p className="text-sm font-semibold text-indigo-900">
                Adjustment #{lastResult.id} Recorded ({lastResult.referenceNumber})
              </p>
              <p className="text-xs text-indigo-700">
                {lastResult.productName}: {lastResult.previousQuantity} → <strong>{lastResult.newQuantity}</strong>{' '}
                (Variance: {lastResult.movementQuantity >= 0 ? `+${lastResult.movementQuantity}` : lastResult.movementQuantity})
              </p>
            </div>
          </div>
          <Link to="/stock-history" className="text-xs font-semibold text-indigo-800 hover:underline">
            View Audit Record →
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
                  {p.productName} ({p.sku}) — System Stock: {p.currentStock} {p.unit}
                </option>
              ))}
            </select>
            {errors.productId && <p className="mt-1 text-xs text-red-600">{errors.productId.message}</p>}
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div>
              <label className="label-text">Current System Stock</label>
              <input
                readOnly
                disabled
                value={selectedProduct ? `${selectedProduct.currentStock} ${selectedProduct.unit}` : '—'}
                className="input-field tabular-nums font-semibold"
              />
            </div>

            <div>
              <label className="label-text">Actual Physical Stock *</label>
              <input
                type="number"
                min={0}
                {...register('actualPhysicalStock')}
                className="input-field tabular-nums text-base font-semibold"
              />
              {errors.actualPhysicalStock && (
                <p className="mt-1 text-xs text-red-600">{errors.actualPhysicalStock.message}</p>
              )}
            </div>

            <div>
              <label className="label-text">Adjustment Reason *</label>
              <select {...register('reason')} className="input-field">
                {ADJUSTMENT_REASON_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="label-text">Reference Number</label>
              <input {...register('referenceNumber')} placeholder="Auto-generated if blank (e.g., ADJ-2026-001)" className="input-field font-mono" />
            </div>
          </div>

          <div>
            <label className="label-text">Audit Remarks</label>
            <textarea {...register('remarks')} rows={3} placeholder="Explain variance found during physical count..." className="input-field" />
          </div>

          <div className="flex items-center justify-between border-t border-slate-100 pt-4">
            <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
              <ShieldCheck className="h-4 w-4 text-indigo-600" /> Approved by <strong className="text-slate-700">{user?.fullName}</strong>
            </span>
            <button type="submit" disabled={!selectedProduct || diff === 0} className="btn-primary">
              <SlidersHorizontal className="h-4 w-4" /> Submit Adjustment
            </button>
          </div>
        </form>

        <div className="card h-fit p-6">
          <h3 className="text-sm font-semibold text-slate-900">Variance Summary</h3>
          {!selectedProduct ? (
            <p className="mt-4 text-xs text-slate-500">Select a product to calculate inventory variance.</p>
          ) : (
            <div className="mt-4 space-y-3">
              <div className="flex justify-between rounded-lg bg-slate-50 px-3.5 py-2.5 text-sm">
                <span className="text-slate-500">System Stock</span>
                <span className="tabular-nums font-semibold text-slate-900">{formatNumber(selectedProduct.currentStock)}</span>
              </div>
              <div className="flex justify-between rounded-lg bg-slate-50 px-3.5 py-2.5 text-sm">
                <span className="text-slate-500">Physical Count</span>
                <span className="tabular-nums font-semibold text-slate-900">{formatNumber(physicalCount)}</span>
              </div>
              <div className={`flex justify-between rounded-lg border px-3.5 py-3 text-sm font-bold ${
                diff > 0 ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                : diff < 0 ? 'border-red-200 bg-red-50 text-red-700'
                : 'border-slate-200 bg-white text-slate-500'
              }`}>
                <span>Difference</span>
                <span className="tabular-nums">{diff > 0 ? `+${diff}` : diff} {selectedProduct.unit}</span>
              </div>
              <p className="text-[11px] text-slate-500">
                Every approved adjustment creates an immutable audit entry and re-evaluates low-stock alerts.
              </p>
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={!!pending}
        onClose={() => setPending(null)}
        onConfirm={handleConfirm}
        loading={submitting}
        title="Approve Stock Adjustment"
        confirmLabel="Approve & Commit"
        variant="primary"
        message={
          selectedProduct && pending && (
            <div className="space-y-2">
              <p>
                Reconcile <strong>{selectedProduct.productName}</strong> from{' '}
                <strong>{selectedProduct.currentStock}</strong> to{' '}
                <strong>{pending.actualPhysicalStock} {selectedProduct.unit}</strong>?
              </p>
              <p className="text-xs text-slate-500">
                Variance: <strong>{diff > 0 ? `+${diff}` : diff}</strong>. This audit record cannot be edited or deleted later.
              </p>
            </div>
          )
        }
      />
    </div>
  );
};
