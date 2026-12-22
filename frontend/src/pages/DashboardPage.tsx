import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Package,
  Boxes,
  AlertTriangle,
  PackageX,
  ArrowDownToLine,
  ArrowUpFromLine,
  Plus,
  History,
  ArrowRight,
  RefreshCw,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import { dashboardService } from '../services/domainServices';
import { getApiErrorMessage } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import type { DashboardSummary, Product, StockMovement, StockOverview } from '../types';
import { LoadingSpinner, MovementTypeBadge, PageHeader, StockStatusBadge } from '../components/ui';
import { formatCurrency, formatDateTime, formatNumber } from '../utils/formatters';

const STATUS_COLORS: Record<string, string> = {
  IN_STOCK: '#10b981',
  LOW_STOCK: '#f59e0b',
  OUT_OF_STOCK: '#ef4444',
};

export const DashboardPage: React.FC = () => {
  const { hasRole } = useAuth();
  const toast = useToast();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [overview, setOverview] = useState<StockOverview | null>(null);
  const [activities, setActivities] = useState<StockMovement[]>([]);
  const [lowStock, setLowStock] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadAll = async (silent = false) => {
    if (silent) setRefreshing(true);
    else setLoading(true);
    try {
      const [s, o, a, l] = await Promise.all([
        dashboardService.getSummary(),
        dashboardService.getOverview(6),
        dashboardService.getRecentActivities(8),
        dashboardService.getLowStock(8),
      ]);
      setSummary(s);
      setOverview(o);
      setActivities(a);
      setLowStock(l);
    } catch (err) {
      toast.error('Failed to load dashboard', getApiErrorMessage(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (loading) return <LoadingSpinner label="Loading live inventory analytics..." />;

  const kpis = [
    {
      label: 'Total Products',
      value: formatNumber(summary?.totalProducts),
      sub: `${formatCurrency(summary?.totalInventoryValue)} total value`,
      icon: Package,
      color: 'bg-indigo-50 text-indigo-600',
    },
    {
      label: 'Total Available Stock',
      value: formatNumber(summary?.totalAvailableStock),
      sub: `${formatNumber(summary?.inStockProducts)} healthy SKUs`,
      icon: Boxes,
      color: 'bg-sky-50 text-sky-600',
    },
    {
      label: 'Low Stock Products',
      value: formatNumber(summary?.lowStockProducts),
      sub: 'At or below reorder level',
      icon: AlertTriangle,
      color: 'bg-amber-50 text-amber-600',
    },
    {
      label: 'Out of Stock Products',
      value: formatNumber(summary?.outOfStockProducts),
      sub: 'Requires urgent restock',
      icon: PackageX,
      color: 'bg-red-50 text-red-600',
    },
    {
      label: 'Total Stock-In Today',
      value: `+${formatNumber(summary?.totalStockInToday)}`,
      sub: 'Units added today (UTC)',
      icon: ArrowDownToLine,
      color: 'bg-emerald-50 text-emerald-600',
    },
    {
      label: 'Total Stock-Out Today',
      value: `-${formatNumber(summary?.totalStockOutToday)}`,
      sub: 'Units dispatched today (UTC)',
      icon: ArrowUpFromLine,
      color: 'bg-rose-50 text-rose-600',
    },
  ];

  return (
    <div>
      <PageHeader
        title="Inventory Dashboard"
        subtitle="Real-time stock balances, movement velocity, and reorder alerts from MySQL."
        actions={
          <button
            onClick={() => loadAll(true)}
            disabled={refreshing}
            className="btn-secondary"
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        }
      />

      {/* Quick Actions */}
      <div className="mb-6 flex flex-wrap gap-2.5">
        <Link to="/stock-in" className="btn-success">
          <ArrowDownToLine className="h-4 w-4" /> Add Stock
        </Link>
        <Link to="/stock-out" className="btn-danger">
          <ArrowUpFromLine className="h-4 w-4" /> Remove Stock
        </Link>
        {hasRole('ADMIN', 'MANAGER') && (
          <Link to="/products/new" className="btn-primary">
            <Plus className="h-4 w-4" /> Add Product
          </Link>
        )}
        <Link to="/stock-history" className="btn-secondary">
          <History className="h-4 w-4" /> View Stock History
        </Link>
      </div>

      {/* KPI Cards */}
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div key={kpi.label} className="card p-5 transition hover:border-slate-300">
              <div className="flex items-start justify-between">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  {kpi.label}
                </p>
                <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${kpi.color}`}>
                  <Icon className="h-[18px] w-[18px]" />
                </div>
              </div>
              <p className="tabular-nums mt-3 text-2xl font-bold tracking-tight text-slate-900">
                {kpi.value}
              </p>
              <p className="mt-1 text-xs text-slate-500">{kpi.sub}</p>
            </div>
          );
        })}
      </div>

      {/* Charts row */}
      <div className="mb-6 grid grid-cols-1 gap-6 xl:grid-cols-3">
        {/* Monthly Stock-In vs Stock-Out */}
        <div className="card p-5 xl:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Monthly Stock-In vs Stock-Out</h2>
              <p className="text-xs text-slate-500">Last 6 months inventory flow across all SKUs</p>
            </div>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={overview?.monthlyTrends || []} barGap={6}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    borderRadius: '10px',
                    border: '1px solid #e2e8f0',
                    boxShadow: '0 8px 20px -6px rgba(15,23,42,0.12)',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
                <Bar dataKey="stockIn" name="Stock In" fill="#10b981" radius={[6, 6, 0, 0]} />
                <Bar dataKey="stockOut" name="Stock Out" fill="#ef4444" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Stock Status Distribution */}
        <div className="card p-5">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-slate-900">Stock Distribution</h2>
            <p className="text-xs text-slate-500">Active products grouped by stock health</p>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={overview?.stockDistribution || []}
                  dataKey="count"
                  nameKey="label"
                  cx="50%"
                  cy="45%"
                  innerRadius={58}
                  outerRadius={88}
                  paddingAngle={3}
                >
                  {(overview?.stockDistribution || []).map((entry) => (
                    <Cell key={entry.status} fill={STATUS_COLORS[entry.status] || '#6366f1'} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ borderRadius: '10px', border: '1px solid #e2e8f0', fontSize: '12px' }}
                />
                <Legend verticalAlign="bottom" wrapperStyle={{ fontSize: '12px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Category Distribution Bar Chart */}
      <div className="card mb-6 p-5">
        <div className="mb-4">
          <h2 className="text-base font-semibold text-slate-900">Product Category Distribution</h2>
          <p className="text-xs text-slate-500">Available units held per product category</p>
        </div>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={overview?.categoryDistribution || []}
              layout="vertical"
              margin={{ left: 20, right: 24 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
              <XAxis type="number" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
              <YAxis
                type="category"
                dataKey="categoryName"
                width={140}
                tick={{ fontSize: 12, fill: '#334155' }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                contentStyle={{ borderRadius: '10px', border: '1px solid #e2e8f0', fontSize: '12px' }}
              />
              <Bar dataKey="totalStock" name="Available Units" fill="#4f46e5" radius={[0, 6, 6, 0]} barSize={22} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Bottom grid: Recent Activity + Low Stock Alerts */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-5">
        {/* Recent Activity */}
        <div className="card overflow-hidden xl:col-span-3">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Recent Activity</h2>
              <p className="text-xs text-slate-500">Latest stock-in, stock-out, and adjustment operations</p>
            </div>
            <Link
              to="/stock-history"
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
            >
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3">Product</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3 text-right">Change</th>
                  <th className="px-4 py-3 text-right">Balance</th>
                  <th className="px-4 py-3">Performed By</th>
                  <th className="px-5 py-3">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {activities.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-10 text-center text-xs text-slate-500">
                      No stock movements recorded yet.
                    </td>
                  </tr>
                ) : (
                  activities.map((m) => (
                    <tr key={m.id} className="transition hover:bg-slate-50/80">
                      <td className="px-5 py-3">
                        <Link to={`/products/${m.productId}`} className="font-medium text-slate-900 hover:text-indigo-600">
                          {m.productName}
                        </Link>
                        <p className="text-[11px] text-slate-400">{m.sku}</p>
                      </td>
                      <td className="px-4 py-3">
                        <MovementTypeBadge type={m.movementType} />
                      </td>
                      <td
                        className={`tabular-nums px-4 py-3 text-right font-semibold ${
                          m.movementQuantity >= 0 ? 'text-emerald-600' : 'text-red-600'
                        }`}
                      >
                        {m.movementQuantity >= 0 ? `+${m.movementQuantity}` : m.movementQuantity}
                      </td>
                      <td className="tabular-nums px-4 py-3 text-right font-medium text-slate-700">
                        {m.newQuantity}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">{m.performedByName}</td>
                      <td className="px-5 py-3 text-xs text-slate-500">{formatDateTime(m.createdAt)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Low Stock Alert Panel */}
        <div className="card overflow-hidden xl:col-span-2">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Low Stock Alerts</h2>
              <p className="text-xs text-slate-500">Items at or below reorder threshold</p>
            </div>
            <Link
              to="/alerts"
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
            >
              Alerts <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="divide-y divide-slate-100">
            {lowStock.length === 0 ? (
              <p className="px-5 py-12 text-center text-xs text-slate-500">
                All products are stocked above their reorder level.
              </p>
            ) : (
              lowStock.map((p) => (
                <div key={p.id} className="flex items-center justify-between gap-3 px-5 py-3.5 hover:bg-slate-50/70">
                  <div className="min-w-0 flex-1">
                    <Link to={`/products/${p.id}`} className="block truncate text-sm font-semibold text-slate-900 hover:text-indigo-600">
                      {p.productName}
                    </Link>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {p.sku} · Reorder at <span className="font-medium">{p.reorderLevel}</span> {p.unit}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <StockStatusBadge status={p.stockStatus} />
                    <Link
                      to={`/stock-in?productId=${p.id}`}
                      className="text-[11px] font-semibold text-indigo-600 hover:text-indigo-700"
                    >
                      Restock ({p.currentStock} left)
                    </Link>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
