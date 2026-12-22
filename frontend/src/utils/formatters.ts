export function formatCurrency(value: number | string | null | undefined): string {
  const num = Number(value ?? 0);
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number.isFinite(num) ? num : 0);
}

export function formatNumber(value: number | null | undefined): string {
  return new Intl.NumberFormat('en-US').format(value ?? 0);
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  const date = new Date(iso);
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
  }).format(new Date(iso));
}

export function formatRelativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const minutes = Math.floor(diffMs / 60000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return formatDate(iso);
}

export function cn(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(' ');
}

export const STOCK_OUT_REASON_OPTIONS = [
  { value: 'CUSTOMER_SALE', label: 'Customer Sale' },
  { value: 'DAMAGED_GOODS', label: 'Damaged Goods' },
  { value: 'INTERNAL_USAGE', label: 'Internal Usage' },
  { value: 'EXPIRED_PRODUCT', label: 'Expired Product' },
  { value: 'OTHER', label: 'Other' },
] as const;

export const ADJUSTMENT_REASON_OPTIONS = [
  { value: 'PHYSICAL_STOCK_VERIFICATION', label: 'Physical Stock Verification' },
  { value: 'DAMAGED_INVENTORY_CORRECTION', label: 'Damaged Inventory Correction' },
  { value: 'MISSING_INVENTORY_CORRECTION', label: 'Missing Inventory Correction' },
  { value: 'DATA_CORRECTION', label: 'Data Correction' },
  { value: 'OTHER', label: 'Other' },
] as const;
