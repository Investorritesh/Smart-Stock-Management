import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowLeft, Loader2, Save, Info } from 'lucide-react';
import { productService } from '../services/productService';
import { categoryService } from '../services/domainServices';
import { getApiErrorMessage } from '../services/api';
import { useToast } from '../contexts/ToastContext';
import type { Category } from '../types';
import { LoadingSpinner, PageHeader } from '../components/ui';

const schema = z.object({
  productName: z.string().min(2, 'Product name is required').max(200),
  sku: z.string().min(2, 'SKU is required').max(80),
  barcode: z.string().max(100).optional(),
  description: z.string().max(1000).optional(),
  categoryId: z.coerce.number().min(1, 'Category is required'),
  unit: z.string().min(1, 'Unit is required').max(40),
  initialStock: z.coerce.number().int().min(0, 'Cannot be negative').optional(),
  minimumStock: z.coerce.number().int().min(0, 'Cannot be negative'),
  reorderLevel: z.coerce.number().int().min(0, 'Cannot be negative'),
  maximumStock: z.coerce.number().int().min(0, 'Cannot be negative'),
  unitCost: z.coerce.number().min(0, 'Cannot be negative'),
  sellingPrice: z.coerce.number().min(0, 'Cannot be negative'),
  active: z.boolean().default(true),
}).refine((v) => v.maximumStock >= v.minimumStock, {
  message: 'Maximum stock cannot be less than minimum stock',
  path: ['maximumStock'],
}).refine((v) => v.reorderLevel <= v.maximumStock, {
  message: 'Reorder level cannot exceed maximum stock',
  path: ['reorderLevel'],
});

type FormValues = z.infer<typeof schema>;

export const ProductFormPage: React.FC = () => {
  const { id } = useParams();
  const isEdit = !!id;
  const navigate = useNavigate();
  const toast = useToast();

  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      unit: 'pcs',
      initialStock: 0,
      minimumStock: 10,
      reorderLevel: 20,
      maximumStock: 500,
      unitCost: 0,
      sellingPrice: 0,
      active: true,
    },
  });

  useEffect(() => {
    categoryService.list().then(setCategories).catch(() => {});
  }, []);

  useEffect(() => {
    if (!isEdit) return;
    setLoading(true);
    productService
      .getById(Number(id))
      .then((p) => {
        reset({
          productName: p.productName,
          sku: p.sku,
          barcode: p.barcode || '',
          description: p.description || '',
          categoryId: p.categoryId,
          unit: p.unit,
          minimumStock: p.minimumStock,
          reorderLevel: p.reorderLevel,
          maximumStock: p.maximumStock,
          unitCost: Number(p.unitCost),
          sellingPrice: Number(p.sellingPrice),
          active: p.active,
        });
      })
      .catch((err) => {
        toast.error('Product not found', getApiErrorMessage(err));
        navigate('/products');
      })
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, isEdit]);

  const onSubmit = async (values: FormValues) => {
    setSaving(true);
    try {
      if (isEdit) {
        await productService.update(Number(id), {
          productName: values.productName,
          sku: values.sku,
          barcode: values.barcode || undefined,
          description: values.description || undefined,
          categoryId: values.categoryId,
          unit: values.unit,
          minimumStock: values.minimumStock,
          maximumStock: values.maximumStock,
          reorderLevel: values.reorderLevel,
          unitCost: values.unitCost,
          sellingPrice: values.sellingPrice,
          active: values.active,
        });
        toast.success('Product updated', `${values.productName} saved successfully.`);
        navigate(`/products/${id}`);
      } else {
        const created = await productService.create({
          productName: values.productName,
          sku: values.sku,
          barcode: values.barcode || undefined,
          description: values.description || undefined,
          categoryId: values.categoryId,
          unit: values.unit,
          initialStock: values.initialStock ?? 0,
          minimumStock: values.minimumStock,
          maximumStock: values.maximumStock,
          reorderLevel: values.reorderLevel,
          unitCost: values.unitCost,
          sellingPrice: values.sellingPrice,
          active: values.active,
        });
        toast.success('Product created', `${created.productName} added to inventory.`);
        navigate(`/products/${created.id}`);
      }
    } catch (err) {
      toast.error('Could not save product', getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading product..." />;

  return (
    <div className="mx-auto max-w-4xl">
      <div className="mb-4">
        <Link to="/products" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600">
          <ArrowLeft className="h-4 w-4" /> Back to Products
        </Link>
      </div>

      <PageHeader
        title={isEdit ? 'Edit Product' : 'Add New Product'}
        subtitle={
          isEdit
            ? 'Update product details, pricing, and reorder thresholds.'
            : 'Register a new SKU in the inventory catalog.'
        }
      />

      {isEdit && (
        <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-indigo-200 bg-indigo-50/70 p-4 text-xs text-indigo-800">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            For audit integrity, <strong>current stock balance cannot be edited here</strong>. Use{' '}
            <Link to={`/stock-in?productId=${id}`} className="font-semibold underline">Stock-In</Link>,{' '}
            <Link to={`/stock-out?productId=${id}`} className="font-semibold underline">Stock-Out</Link>, or{' '}
            <Link to={`/stock-adjustment?productId=${id}`} className="font-semibold underline">Stock Adjustment</Link>{' '}
            to modify inventory levels.
          </p>
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="card space-y-6 p-6">
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <div className="md:col-span-2">
            <label className="label-text">Product Name *</label>
            <input {...register('productName')} placeholder="e.g., Wireless Ergonomic Mouse" className="input-field" />
            {errors.productName && <p className="mt-1 text-xs text-red-600">{errors.productName.message}</p>}
          </div>

          <div>
            <label className="label-text">SKU (Unique) *</label>
            <input {...register('sku')} placeholder="ELEC-WM-001" className="input-field font-mono uppercase" />
            {errors.sku && <p className="mt-1 text-xs text-red-600">{errors.sku.message}</p>}
          </div>

          <div>
            <label className="label-text">Barcode (Optional)</label>
            <input {...register('barcode')} placeholder="890100100001" className="input-field font-mono" />
          </div>

          <div>
            <label className="label-text">Category *</label>
            <select {...register('categoryId')} className="input-field">
              <option value="">Select category...</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
            {errors.categoryId && <p className="mt-1 text-xs text-red-600">{errors.categoryId.message}</p>}
          </div>

          <div>
            <label className="label-text">Unit of Measurement *</label>
            <input {...register('unit')} placeholder="pcs, boxes, kg, rolls..." className="input-field" />
            {errors.unit && <p className="mt-1 text-xs text-red-600">{errors.unit.message}</p>}
          </div>

          <div className="md:col-span-2">
            <label className="label-text">Description</label>
            <textarea {...register('description')} rows={3} placeholder="Short product specification or storage notes..." className="input-field" />
          </div>
        </div>

        <hr className="border-slate-100" />

        <div>
          <h3 className="mb-3 text-sm font-semibold text-slate-900">Stock Thresholds &amp; Pricing</h3>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {!isEdit && (
              <div>
                <label className="label-text">Opening Stock</label>
                <input type="number" min={0} {...register('initialStock')} className="input-field tabular-nums" />
                {errors.initialStock && <p className="mt-1 text-xs text-red-600">{errors.initialStock.message}</p>}
                <p className="mt-1 text-[11px] text-slate-400">Creates an initial STOCK_IN record if &gt; 0</p>
              </div>
            )}

            <div>
              <label className="label-text">Minimum Stock Level *</label>
              <input type="number" min={0} {...register('minimumStock')} className="input-field tabular-nums" />
              {errors.minimumStock && <p className="mt-1 text-xs text-red-600">{errors.minimumStock.message}</p>}
            </div>

            <div>
              <label className="label-text">Reorder Level *</label>
              <input type="number" min={0} {...register('reorderLevel')} className="input-field tabular-nums" />
              {errors.reorderLevel && <p className="mt-1 text-xs text-red-600">{errors.reorderLevel.message}</p>}
            </div>

            <div>
              <label className="label-text">Maximum Stock Level *</label>
              <input type="number" min={0} {...register('maximumStock')} className="input-field tabular-nums" />
              {errors.maximumStock && <p className="mt-1 text-xs text-red-600">{errors.maximumStock.message}</p>}
            </div>

            <div>
              <label className="label-text">Unit Cost ($) *</label>
              <input type="number" step="0.01" min={0} {...register('unitCost')} className="input-field tabular-nums" />
              {errors.unitCost && <p className="mt-1 text-xs text-red-600">{errors.unitCost.message}</p>}
            </div>

            <div>
              <label className="label-text">Selling Price ($) *</label>
              <input type="number" step="0.01" min={0} {...register('sellingPrice')} className="input-field tabular-nums" />
              {errors.sellingPrice && <p className="mt-1 text-xs text-red-600">{errors.sellingPrice.message}</p>}
            </div>
          </div>
        </div>

        <label className="flex items-center gap-2.5 text-sm text-slate-700">
          <input type="checkbox" {...register('active')} className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500" />
          Product is active and available for stock operations
        </label>

        <div className="flex justify-end gap-3 border-t border-slate-100 pt-5">
          <Link to="/products" className="btn-secondary">Cancel</Link>
          <button type="submit" disabled={saving} className="btn-primary">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            {isEdit ? 'Save Changes' : 'Create Product'}
          </button>
        </div>
      </form>
    </div>
  );
};
