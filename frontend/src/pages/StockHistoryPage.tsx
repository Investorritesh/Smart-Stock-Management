import React, { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { Download, Eye, History, Lock, Search } from 'lucide-react';
import { stockService } from '../services/stockService';
import { userService } from '../services/domainServices';
import { getApiErrorMessage } from '../services/api';
import { useToast } from '../contexts/ToastContext';
import { useDebounce } from '../hooks/useDebounce';
import type { MovementType, PageResponse, StockMovement, User } from '../types';
import {
  EmptyState,
  LoadingSpinner,
  Modal,
  MovementTypeBadge,
  PageHeader,
  Pagination,
  StockStatusBadge,
} from '../components/ui';
import { formatCurrency, formatDateTime } from '../utils/formatters';

export const StockHistoryPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const toast = useToast();

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [movementType, setMovementType] = useState<MovementType | ''>('');
  const [performedById, setPerformedById] = useState<number | ''>('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [sortDir, setSortDir] = useState<'desc' | 'asc'>('desc');
  const [page, setPage] = useState(0);
  const productIdParam = searchParams.get('productId');

  const [users, setUsers] = useState<User[]>([]);
  const [data, setData] = useState<PageResponse<StockMovement> | null>(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [detail, setDetail] = useState<StockMovement | null>(null);

  useEffect(() => {
    userService.lookup().then(setUsers).catch(() => {});
  }, []);

  const currentFilters = () => ({
    search: debouncedSearch || undefined,
    productId: productIdParam ? Number(productIdParam) : undefined,
    movementType: movementType || undefined,
    performedById: performedById || undefined,
    fromDate: fromDate || undefined,
    toDate: toDate || undefined,
    sortDir,
  });

  const loadHistory = async () => {
    setLoading(true);
    try {
      const res = await stockService.getHistory({ ...currentFilters(), page, size: 15 });
      setData(res);
    } catch (err) {
      toast.error('Failed to load history', getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHistory();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch, movementType, performedById, fromDate, toDate, sortDir, page, productIdParam]);

  const handleExport = async () => {
    setExporting(true);
    try {
      await stockService.exportCsv(currentFilters());
      toast.success('CSV Exported', 'Stock movement history downloaded.');
    } catch (err) {
      toast.error('Export Failed', getApiErrorMessage(err));
    } finally {
      setExporting(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Stock Movement History"
        subtitle="Immutable audit ledger of every stock-in, stock-out, and adjustment transaction."
        actions={
          <>
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-100 px-3 py-2 text-xs font-medium text-slate-600">
              <Lock className="h-3.5 w-3.5" /> Read-Only Ledger
            </span>
            <button onClick={handleExport} disabled={exporting} className="btn-secondary">
              <Download className="h-4 w-4" />
              {exporting ? 'Exporting...' : 'Export CSV'}
            </button>
          </>
        }
      />

      {/* Filter Bar */}
      <div className="card mb-5 p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-6">
          <div className="relative xl:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(0);
              }}
              placeholder="Search product, SKU, or reference..."
              className="input-field pl-9"
            />
          </div>

          <select
            value={movementType}
            onChange={(e) => {
              setMovementType(e.target.value as MovementType | '');
              setPage(0);
            }}
            className="input-field"
          >
            <option value="">All Types</option>
            <option value="STOCK_IN">Stock In</option>
            <option value="STOCK_OUT">Stock Out</option>
            <option value="ADJUSTMENT">Adjustment</option>
          </select>

          <select
            value={performedById}
            onChange={(e) => {
              setPerformedById(e.target.value ? Number(e.target.value) : '');
              setPage(0);
            }}
            className="input-field"
          >
            <option value="">All Employees</option>
            {users.map((u) => (
              <option key={u.id} value={u.id}>{u.fullName}</option>
            ))}
          </select>

          <input
            type="date"
            value={fromDate}
            onChange={(e) => {
              setFromDate(e.target.value);
              setPage(0);
            }}
            className="input-field"
            title="From Date"
          />

          <div className="flex gap-2">
            <input
              type="date"
              value={toDate}
              onChange={(e) => {
                setToDate(e.target.value);
                setPage(0);
              }}
              className="input-field min-w-0 flex-1"
              title="To Date"
            />
            <select
              value={sortDir}
              onChange={(e) => {
                setSortDir(e.target.value as 'desc' | 'asc');
                setPage(0);
              }}
              className="input-field w-28"
            >
              <option value="desc">Newest</option>
              <option value="asc">Oldest</option>
            </select>
          </div>
        </div>
      </div>

      {/* Immutable Ledger Table */}
      <div className="card overflow-hidden">
        {loading ? (
          <LoadingSpinner label="Loading movement history..." />
        ) : !data || data.content.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={<History className="h-6 w-6" />}
              title="No stock movements match your filters"
              description="Try widening your date range or clearing selected filters."
            />
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-4 py-3">ID</th>
                    <th className="px-4 py-3">Product</th>
                    <th className="px-4 py-3">SKU</th>
                    <th className="px-4 py-3">Type</th>
                    <th className="px-4 py-3 text-right">Previous</th>
                    <th className="px-4 py-3 text-right">Change</th>
                    <th className="px-4 py-3 text-right">New</th>
                    <th className="px-4 py-3">Reference</th>
                    <th className="px-4 py-3">Reason</th>
                    <th className="px-4 py-3">Performed By</th>
                    <th className="px-4 py-3">Date &amp; Time</th>
                    <th className="px-4 py-3 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.content.map((m) => (
                    <tr key={m.id} className="transition hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-mono text-xs text-slate-500">#{m.id}</td>
                      <td className="px-4 py-3">
                        <Link to={`/products/${m.productId}`} className="font-medium text-slate-900 hover:text-indigo-600">
                          {m.productName}
                        </Link>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-slate-500">{m.sku}</td>
                      <td className="px-4 py-3"><MovementTypeBadge type={m.movementType} /></td>
                      <td className="tabular-nums px-4 py-3 text-right text-slate-600">{m.previousQuantity}</td>
                      <td className={`tabular-nums px-4 py-3 text-right font-bold ${m.movementQuantity >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                        {m.movementQuantity >= 0 ? `+${m.movementQuantity}` : m.movementQuantity}
                      </td>
                      <td className="tabular-nums px-4 py-3 text-right font-bold text-slate-900">{m.newQuantity}</td>
                      <td className="px-4 py-3 font-mono text-xs text-slate-600">{m.referenceNumber || '—'}</td>
                      <td className="px-4 py-3 text-xs text-slate-600">{m.reason || '—'}</td>
                      <td className="px-4 py-3 text-xs text-slate-700">{m.performedByName}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-500">{formatDateTime(m.createdAt)}</td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => setDetail(m)}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-indigo-600"
                          title="View details"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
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

      {/* Movement Details Modal */}
      <Modal
        open={!!detail}
        onClose={() => setDetail(null)}
        title={`Movement Record #${detail?.id ?? ''}`}
        subtitle="Immutable inventory ledger entry — cannot be modified or deleted."
      >
        {detail && (
          <div className="space-y-4 text-sm">
            <div className="flex items-center justify-between rounded-xl bg-slate-50 p-4">
              <div>
                <p className="font-semibold text-slate-900">{detail.productName}</p>
                <p className="font-mono text-xs text-slate-500">{detail.sku}</p>
              </div>
              <MovementTypeBadge type={detail.movementType} />
            </div>

            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="rounded-lg border border-slate-200 p-3">
                <p className="text-[10px] font-semibold uppercase text-slate-400">Previous</p>
                <p className="tabular-nums mt-1 text-lg font-bold text-slate-800">{detail.previousQuantity}</p>
              </div>
              <div className="rounded-lg border border-slate-200 p-3">
                <p className="text-[10px] font-semibold uppercase text-slate-400">Change</p>
                <p className={`tabular-nums mt-1 text-lg font-bold ${detail.movementQuantity >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                  {detail.movementQuantity >= 0 ? `+${detail.movementQuantity}` : detail.movementQuantity}
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 p-3">
                <p className="text-[10px] font-semibold uppercase text-slate-400">New Balance</p>
                <p className="tabular-nums mt-1 text-lg font-bold text-slate-900">{detail.newQuantity}</p>
              </div>
            </div>

            <dl className="grid grid-cols-2 gap-3 text-xs">
              <div><dt className="text-slate-400">Reference Number</dt><dd className="mt-0.5 font-mono font-medium text-slate-800">{detail.referenceNumber || '—'}</dd></div>
              <div><dt className="text-slate-400">Resulting Status</dt><dd className="mt-0.5"><StockStatusBadge status={detail.resultingStockStatus} /></dd></div>
              <div><dt className="text-slate-400">Reason</dt><dd className="mt-0.5 font-medium text-slate-800">{detail.reason || '—'}</dd></div>
              <div><dt className="text-slate-400">Unit Cost</dt><dd className="mt-0.5 font-medium text-slate-800">{detail.unitCost != null ? formatCurrency(detail.unitCost) : '—'}</dd></div>
              <div><dt className="text-slate-400">Supplier</dt><dd className="mt-0.5 font-medium text-slate-800">{detail.supplierName || '—'}</dd></div>
              <div><dt className="text-slate-400">Performed By</dt><dd className="mt-0.5 font-medium text-slate-800">{detail.performedByName} ({detail.performedByEmail})</dd></div>
              <div className="col-span-2"><dt className="text-slate-400">Timestamp</dt><dd className="mt-0.5 font-medium text-slate-800">{formatDateTime(detail.createdAt)}</dd></div>
              <div className="col-span-2"><dt className="text-slate-400">Remarks</dt><dd className="mt-0.5 rounded-lg bg-slate-50 p-2.5 text-slate-700">{detail.remarks || 'No remarks recorded.'}</dd></div>
            </dl>
          </div>
        )}
      </Modal>
    </div>
  );
};
