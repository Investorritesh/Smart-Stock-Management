import React, { useEffect, useState } from 'react';
import { Save, Shield, Loader2 } from 'lucide-react';
import { productService } from '../services/productService';
import { getApiErrorMessage } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import type { Product } from '../types';
import { LoadingSpinner, PageHeader, RoleBadge, StockStatusBadge } from '../components/ui';

export const SettingsPage: React.FC = () => {
  const { user, hasRole } = useAuth();
  const toast = useToast();
  const canConfigure = hasRole('ADMIN', 'MANAGER');

  const [products, setProducts] = useState<Product[]>([]);
  const [drafts, setDrafts] = useState<Record<number, { min: number; reorder: number; max: number }>>({});
  const [loading, setLoading] = useState(canConfigure);
  const [savingId, setSavingId] = useState<number | null>(null);

  const load = async () => {
    if (!canConfigure) return;
    setLoading(true);
    try {
      const res = await productService.list({ active: true, page: 0, size: 100, sortBy: 'productName', sortDir: 'asc' });
      setProducts(res.content);
      const map: Record<number, { min: number; reorder: number; max: number }> = {};
      for (const p of res.content) {
        map[p.id] = { min: p.minimumStock, reorder: p.reorderLevel, max: p.maximumStock };
      }
      setDrafts(map);
    } catch (err) {
      toast.error('Failed to load thresholds', getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canConfigure]);

  const handleSave = async (p: Product) => {
    const d = drafts[p.id];
    if (!d) return;
    setSavingId(p.id);
    try {
      await productService.updateThresholds(p.id, {
        minimumStock: Number(d.min),
        reorderLevel: Number(d.reorder),
        maximumStock: Number(d.max),
      });
      toast.success('Thresholds updated', `${p.productName} reorder rules saved & alerts re-evaluated.`);
      await load();
    } catch (err) {
      toast.error('Update failed', getApiErrorMessage(err));
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings"
        subtitle="Account details and configurable low-stock reorder thresholds."
      />

      {/* Profile Card */}
      <div className="card p-6">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <Shield className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-900">{user?.fullName}</h2>
            <p className="text-xs text-slate-500">{user?.email}</p>
          </div>
          <div className="ml-auto">{user && <RoleBadge role={user.role} />}</div>
        </div>
      </div>

      {/* Reorder Threshold Configuration */}
      {canConfigure && (
        <div className="card overflow-hidden">
          <div className="border-b border-slate-100 px-5 py-4">
            <h2 className="text-base font-semibold text-slate-900">Low-Stock Alert Thresholds</h2>
            <p className="text-xs text-slate-500">
              Adjusting a product's reorder level immediately re-evaluates its persistent notification status.
            </p>
          </div>
          {loading ? (
            <LoadingSpinner label="Loading product thresholds..." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Product</th>
                    <th className="px-4 py-3 text-right">Current</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Min Stock</th>
                    <th className="px-4 py-3">Reorder Level</th>
                    <th className="px-4 py-3">Max Stock</th>
                    <th className="px-5 py-3 text-right">Save</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {products.map((p) => {
                    const d = drafts[p.id] ?? { min: p.minimumStock, reorder: p.reorderLevel, max: p.maximumStock };
                    return (
                      <tr key={p.id} className="hover:bg-slate-50/70">
                        <td className="px-5 py-3">
                          <p className="font-medium text-slate-900">{p.productName}</p>
                          <p className="font-mono text-[11px] text-slate-400">{p.sku}</p>
                        </td>
                        <td className="tabular-nums px-4 py-3 text-right font-bold text-slate-900">{p.currentStock}</td>
                        <td className="px-4 py-3"><StockStatusBadge status={p.stockStatus} /></td>
                        <td className="px-4 py-3">
                          <input
                            type="number"
                            min={0}
                            value={d.min}
                            onChange={(e) => setDrafts({ ...drafts, [p.id]: { ...d, min: Number(e.target.value) } })}
                            className="input-field tabular-nums w-24 py-1.5"
                          />
                        </td>
                        <td className="px-4 py-3">
                          <input
                            type="number"
                            min={0}
                            value={d.reorder}
                            onChange={(e) => setDrafts({ ...drafts, [p.id]: { ...d, reorder: Number(e.target.value) } })}
                            className="input-field tabular-nums w-24 py-1.5"
                          />
                        </td>
                        <td className="px-4 py-3">
                          <input
                            type="number"
                            min={0}
                            value={d.max}
                            onChange={(e) => setDrafts({ ...drafts, [p.id]: { ...d, max: Number(e.target.value) } })}
                            className="input-field tabular-nums w-24 py-1.5"
                          />
                        </td>
                        <td className="px-5 py-3 text-right">
                          <button
                            onClick={() => handleSave(p)}
                            disabled={savingId === p.id}
                            className="btn-primary py-1.5 text-xs"
                          >
                            {savingId === p.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                            Save
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
