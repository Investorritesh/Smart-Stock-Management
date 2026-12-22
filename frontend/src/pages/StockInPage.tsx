import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowDownToLine, CheckCircle2, Loader2, ArrowRight } from 'lucide-react';
import { stockService } from '../services/stockService';
import { supplierService } from '../services/domainServices';
import { getApiErrorMessage } from '../services/api';
import { useToast } from '../contexts/ToastContext';
import { useNotifications } from '../contexts/NotificationContext';
import { useAuth } from '../contexts/AuthContext';
import type { Product, StockMovement, Supplier } from '../types';
import { LoadingSpinner, PageHeader, StockStatusBadge } from '../components/ui';
import { formatNumber } from '../utils/formatters';

const schema = z.object({
  productId: z.coerce.number().min(1, 'Please select a product'),
  quantity: z.coerce.number().int().positive('Quantity must be greater than zero'),
  supplierId: z.string().optional(),
  referenceNumber: z.string().max(100).optional(),
  unitCost: z.string().optional(),
  remarks: z.string().max(1000).optional(),
});

type FormValues = z.infer<typeof schema>;

export const StockInPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const toast = useToast();
  const { refreshUnreadCount } = useNotifications();

  const [products, setProducts] = useState<Product[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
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
      supplierId: '',
      referenceNumber: '',
      unitCost: '',
      remarks: '',
    },
  });

  const loadData = async () => {
    try {
      const [prodRes, supRes] = await Promise.all([
        stockService.getCurrentStock('', 200),
        supplierService.listAll(),
      ]);
      setProducts(prodRes.content);
      setSuppliers(supRes);
      const paramId = Number(searchParams.get('productId'));
      if (paramId) setValue('productId', paramId);
    } catch (err) {
      toast.error('Failed to load stock data', getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selectedProductId = watch('productId');
  const qty = Number(watch('quantity')) || 0;
  const selectedProduct = useMemo(
    () => products.find((p) => p.id === Number(selectedProductId)),
    [products, selectedProductId]
  );

  useEffect(() => {
    if (selectedProduct) {
      setValue('unitCost', String(selectedProduct.unitCost));
    }
  }, [selectedProduct, setValue]);

  const onSubmit = async (values: FormValues) => {
    setSubmitting(true);
    try {
      const result = await stockService.stockIn({
        productId: values.productId,
        quantity: values.quantity,
        supplierId: values.supplierId ? Number(values.supplierId) : null,
        referenceNumber: values.referenceNumber || undefined,
        unitCost: values.unitCost ? Number(values.unitCost) : undefined,
        remarks: values.remarks || undefined,
      });
      setLastResult(result);
      toast.success(
        'Stock-In Recorded',
        `${result.productName}: ${result.previousQuantity} → ${result.newQuantity} ${result.unit}`
      );
      await Promise.all([loadData(), refreshUnreadCount()]);
      reset({
        productId: values.productId,
        quantity: 1,
        supplierId: values.supplierId,
        referenceNumber: '',
        unitCost: values.unitCost,
        remarks: '',
      });
    } catch (err) {
      toast.error('Stock-In Failed', getApiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading inventory catalog..." />;

  const projectedStock = selectedProduct ? selectedProduct.currentStock + Math.max(0, qty) : 0;

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader
        title="Stock-In"
        subtitle="Add incoming inventory to existing products inside a locked database transaction."
      />

      {lastResult && (
        <div className="mb-6 flex flex-col items-start justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
            <div>
              <p className="text-sm font-semibold text-emerald-900">
                Transaction #{lastResult.id} Completed ({lastResult.referenceNumber})
              </p>
              <p className="text-xs text-emerald-700">
                {lastResult.productName}: {lastResult.previousQuantity} + {lastResult.movementQuantity} ={' '}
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
        <form onSubmit={handleSubmit(onSubmit)} className="card space-y-5 p-6 lg:col-span-2">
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
              <label className="label-text">Stock-In Quantity *</label>
              <input
                type="number"
                min={1}
                {...register('quantity')}
                className="input-field tabular-nums text-base font-semibold"
              />
              {errors.quantity && <p className="mt-1 text-xs text-red-600">{errors.quantity.message}</p>}
            </div>

            <div>
              <label className="label-text">Unit Cost ($)</label>
              <input type="number" step="0.01" min={0} {...register('unitCost')} className="input-field tabular-nums" />
            </div>

            <div>
              <label className="label-text">Supplier (Optional)</label>
              <select {...register('supplierId')} className="input-field">
                <option value="">No supplier selected</option>
                {suppliers.map((s) => (
                  <option key={s.id} value={s.id}>{s.supplierName}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="label-text">Purchase Reference Number</label>
              <input {...register('referenceNumber')} placeholder="Auto-generated if blank (e.g., PO-2026-001)" className="input-field font-mono" />
            </div>
          </div>

          <div>
            <label className="label-text">Remarks</label>
            <textarea {...register('remarks')} rows={3} placeholder="Delivery note, batch number, warehouse bay..." className="input-field" />
          </div>

          <div className="flex items-center justify-between border-t border-slate-100 pt-4">
            <p className="text-xs text-slate-500">
              Performed by: <strong className="text-slate-700">{user?.fullName}</strong>
            </p>
            <button type="submit" disabled={submitting} className="btn-success">
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowDownToLine className="h-4 w-4" />}
              Record Stock-In
            </button>
          </div>
        </form>

        {/* Live Balance Preview */}
        <div className="card h-fit p-6">
          <h3 className="text-sm font-semibold text-slate-900">Transaction Preview</h3>
          {!selectedProduct ? (
            <p className="mt-4 text-xs text-slate-500">
              Select a product to preview the previous and resulting stock balance.
            </p>
          ) : (
            <div className="mt-4 space-y-4">
              <div className="rounded-lg bg-slate-50 p-3.5">
                <p className="text-xs font-semibold text-slate-900">{selectedProduct.productName}</p>
                <p className="font-mono text-[11px] text-slate-500">{selectedProduct.sku}</p>
                <div className="mt-2">
                  <StockStatusBadge status={selectedProduct.stockStatus} />
                </div>
              </div>

              <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-center">
                <div>
                  <p className="text-[10px] font-semibold uppercase text-slate-500">Previous</p>
                  <p className="tabular-nums text-xl font-bold text-slate-800">{formatNumber(selectedProduct.currentStock)}</p>
                </div>
                <div className="flex flex-col items-center">
                  <span className="tabular-nums text-xs font-bold text-emerald-700">+{Math.max(0, qty)}</span>
                  <ArrowRight className="h-4 w-4 text-emerald-600" />
                </div>
                <div>
                  <p className="text-[10px] font-semibold uppercase text-emerald-700">New Stock</p>
                  <p className="tabular-nums text-xl font-bold text-emerald-700">{formatNumber(projectedStock)}</p>
                </div>
              </div>

              <div className="space-y-1.5 text-xs text-slate-600">
                <div className="flex justify-between">
                  <span>Reorder level</span>
                  <strong className="tabular-nums">{selectedProduct.reorderLevel} {selectedProduct.unit}</strong>
                </div>
                <div className="flex justify-between">
                  <span>Maximum capacity</span>
                  <strong className="tabular-nums">{selectedProduct.maximumStock} {selectedProduct.unit}</strong>
                </div>
              </div>

              {selectedProduct.currentStock <= selectedProduct.reorderLevel &&
                projectedStock > selectedProduct.reorderLevel && (
                  <p className="rounded-lg bg-emerald-50 p-2.5 text-[11px] font-medium text-emerald-800">
                    This replenishment will automatically resolve active low-stock alerts for this product.
                  </p>
                )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
