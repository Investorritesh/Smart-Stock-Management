import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, BellOff, Check, CheckCheck, PackageX, ArrowDownToLine } from 'lucide-react';
import { notificationService } from '../services/domainServices';
import { getApiErrorMessage } from '../services/api';
import { useNotifications } from '../contexts/NotificationContext';
import { useToast } from '../contexts/ToastContext';
import type { NotificationItem, PageResponse } from '../types';
import { EmptyState, LoadingSpinner, PageHeader, Pagination } from '../components/ui';
import { formatDateTime } from '../utils/formatters';

export const LowStockAlertsPage: React.FC = () => {
  const toast = useToast();
  const { refreshUnreadCount } = useNotifications();

  const [tab, setTab] = useState<'active' | 'unread' | 'all'>('active');
  const [page, setPage] = useState(0);
  const [data, setData] = useState<PageResponse<NotificationItem> | null>(null);
  const [loading, setLoading] = useState(true);

  const loadAlerts = async () => {
    setLoading(true);
    try {
      const res = await notificationService.list({
        activeOnly: tab === 'active',
        unreadOnly: tab === 'unread',
        page,
        size: 15,
      });
      setData(res);
    } catch (err) {
      toast.error('Failed to load notifications', getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAlerts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, page]);

  const handleMarkRead = async (id: number) => {
    try {
      await notificationService.markAsRead(id);
      await Promise.all([loadAlerts(), refreshUnreadCount()]);
    } catch (err) {
      toast.error('Action failed', getApiErrorMessage(err));
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await notificationService.markAllAsRead();
      toast.success('All marked as read');
      await Promise.all([loadAlerts(), refreshUnreadCount()]);
    } catch (err) {
      toast.error('Action failed', getApiErrorMessage(err));
    }
  };

  return (
    <div>
      <PageHeader
        title="Low Stock Alerts"
        subtitle="Persistent low-stock and out-of-stock notifications automatically resolved upon replenishment."
        actions={
          <button onClick={handleMarkAllRead} className="btn-secondary">
            <CheckCheck className="h-4 w-4" /> Mark All Read
          </button>
        }
      />

      <div className="mb-5 flex gap-2 border-b border-slate-200 pb-3">
        {[
          { key: 'active', label: 'Active Alerts' },
          { key: 'unread', label: 'Unread Only' },
          { key: 'all', label: 'All History' },
        ].map((item) => (
          <button
            key={item.key}
            onClick={() => {
              setTab(item.key as 'active' | 'unread' | 'all');
              setPage(0);
            }}
            className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
              tab === item.key
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'bg-white text-slate-600 ring-1 ring-inset ring-slate-200 hover:bg-slate-50'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="card overflow-hidden">
        {loading ? (
          <LoadingSpinner label="Loading notifications..." />
        ) : !data || data.content.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={<BellOff className="h-6 w-6" />}
              title="No alerts in this view"
              description="Inventory levels are healthy or all alerts have already been resolved."
            />
          </div>
        ) : (
          <>
            <div className="divide-y divide-slate-100">
              {data.content.map((n) => (
                <div
                  key={n.id}
                  className={`flex flex-col justify-between gap-4 p-5 transition sm:flex-row sm:items-center ${
                    n.resolved
                      ? 'bg-slate-50/60 opacity-75'
                      : !n.isRead
                      ? 'bg-amber-50/35'
                      : 'bg-white'
                  }`}
                >
                  <div className="flex items-start gap-3.5">
                    <div
                      className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                        n.resolved
                          ? 'bg-emerald-100 text-emerald-600'
                          : n.notificationType === 'OUT_OF_STOCK'
                          ? 'bg-red-100 text-red-600'
                          : 'bg-amber-100 text-amber-600'
                      }`}
                    >
                      {n.notificationType === 'OUT_OF_STOCK' ? (
                        <PackageX className="h-5 w-5" />
                      ) : (
                        <AlertTriangle className="h-5 w-5" />
                      )}
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          to={`/products/${n.productId}`}
                          className="text-sm font-semibold text-slate-900 hover:text-indigo-600"
                        >
                          {n.title}
                        </Link>
                        {n.resolved && (
                          <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-emerald-700">
                            Resolved
                          </span>
                        )}
                        {!n.isRead && !n.resolved && (
                          <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-indigo-700">
                            Unread
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-slate-600">{n.message}</p>
                      <p className="mt-1.5 text-[11px] text-slate-400">
                        SKU: <span className="font-mono">{n.sku}</span> · {n.categoryName} · Created {formatDateTime(n.createdAt)}
                        {n.resolved && n.resolvedAt && ` · Resolved ${formatDateTime(n.resolvedAt)}`}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    {!n.resolved && (
                      <Link to={`/stock-in?productId=${n.productId}`} className="btn-success py-1.5 text-xs">
                        <ArrowDownToLine className="h-3.5 w-3.5" /> Restock
                      </Link>
                    )}
                    {!n.isRead && (
                      <button onClick={() => handleMarkRead(n.id)} className="btn-secondary py-1.5 text-xs">
                        <Check className="h-3.5 w-3.5" /> Mark Read
                      </button>
                    )}
                  </div>
                </div>
              ))}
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
    </div>
  );
};
