import React, { useEffect, useState } from 'react';
import { Download, BarChart3 } from 'lucide-react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts';
import { dashboardService } from '../services/domainServices';
import { stockService } from '../services/stockService';
import { getApiErrorMessage } from '../services/api';
import { useToast } from '../contexts/ToastContext';
import type { DashboardSummary, StockOverview } from '../types';
import { LoadingSpinner, PageHeader } from '../components/ui';
import { formatCurrency, formatNumber } from '../utils/formatters';

export const ReportsPage: React.FC = () => {
  const toast = useToast();
  const [months, setMonths] = useState(6);
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [overview, setOverview] = useState<StockOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const [s, o] = await Promise.all([
        dashboardService.getSummary(),
        dashboardService.getOverview(months),
      ]);
      setSummary(s);
      setOverview(o);
    } catch (err) {
      toast.error('Failed to load reports', getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [months]);

  const handleExport = async () => {
    setExporting(true);
    try {
      await stockService.exportCsv({ sortDir: 'desc' });
      toast.success('Report exported', 'Full stock movement CSV downloaded.');
    } catch (err) {
      toast.error('Export failed', getApiErrorMessage(err));
    } finally {
      setExporting(false);
    }
  };

  if (loading) return <LoadingSpinner label="Generating inventory reports..." />;

  return (
    <div>
      <PageHeader
        title="Inventory Reports"
        subtitle="Executive valuation summaries, movement trends, and audit CSV exports."
        actions={
          <>
            <select value={months} onChange={(e) => setMonths(Number(e.target.value))} className="input-field w-40">
              <option value={3}>Last 3 Months</option>
              <option value={6}>Last 6 Months</option>
              <option value={12}>Last 12 Months</option>
            </select>
            <button onClick={handleExport} disabled={exporting} className="btn-primary">
              <Download className="h-4 w-4" />
              {exporting ? 'Exporting...' : 'Export Movements CSV'}
            </button>
          </>
        }
      />

      <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-4">
        <div className="card p-5">
          <p className="text-xs font-semibold uppercase text-slate-500">Inventory Valuation</p>
          <p className="tabular-nums mt-2 text-2xl font-bold text-slate-900">{formatCurrency(summary?.totalInventoryValue)}</p>
        </div>
        <div className="card p-5">
          <p className="text-xs font-semibold uppercase text-slate-500">Total Active SKUs</p>
          <p className="tabular-nums mt-2 text-2xl font-bold text-slate-900">{formatNumber(summary?.totalProducts)}</p>
        </div>
        <div className="card p-5">
          <p className="text-xs font-semibold uppercase text-slate-500">Total Units on Hand</p>
          <p className="tabular-nums mt-2 text-2xl font-bold text-slate-900">{formatNumber(summary?.totalAvailableStock)}</p>
        </div>
        <div className="card p-5">
          <p className="text-xs font-semibold uppercase text-slate-500">SKUs Needing Reorder</p>
          <p className="tabular-nums mt-2 text-2xl font-bold text-amber-600">
            {formatNumber((summary?.lowStockProducts ?? 0) + (summary?.outOfStockProducts ?? 0))}
          </p>
        </div>
      </div>

      <div className="card mb-6 p-6">
        <div className="mb-4 flex items-center gap-2">
          <BarChart3 className="h-4 w-4 text-indigo-600" />
          <h2 className="text-base font-semibold text-slate-900">Movement Velocity Trend</h2>
        </div>
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={overview?.monthlyTrends || []}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#64748b' }} />
              <YAxis tick={{ fontSize: 12, fill: '#64748b' }} />
              <Tooltip contentStyle={{ borderRadius: '10px', border: '1px solid #e2e8f0', fontSize: '12px' }} />
              <Legend wrapperStyle={{ fontSize: '12px' }} />
              <Line type="monotone" dataKey="stockIn" name="Stock In" stroke="#10b981" strokeWidth={2.5} dot={{ r: 4 }} />
              <Line type="monotone" dataKey="stockOut" name="Stock Out" stroke="#ef4444" strokeWidth={2.5} dot={{ r: 4 }} />
              <Line type="monotone" dataKey="adjustments" name="Adjustments (abs)" stroke="#6366f1" strokeWidth={2} strokeDasharray="5 5" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="border-b border-slate-100 px-5 py-4">
          <h2 className="text-base font-semibold text-slate-900">Valuation Breakdown by Category</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-3">Category</th>
                <th className="px-4 py-3 text-right">Active Products</th>
                <th className="px-4 py-3 text-right">Total Units</th>
                <th className="px-5 py-3 text-right">Cost Valuation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(overview?.categoryDistribution || []).map((c) => (
                <tr key={c.categoryName} className="hover:bg-slate-50/70">
                  <td className="px-5 py-3.5 font-semibold text-slate-900">{c.categoryName}</td>
                  <td className="tabular-nums px-4 py-3.5 text-right text-slate-600">{c.productCount}</td>
                  <td className="tabular-nums px-4 py-3.5 text-right text-slate-800">{formatNumber(c.totalStock)}</td>
                  <td className="tabular-nums px-5 py-3.5 text-right font-bold text-slate-900">{formatCurrency(c.inventoryValue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
