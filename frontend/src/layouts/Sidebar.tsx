import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  Tags,
  ArrowDownToLine,
  ArrowUpFromLine,
  SlidersHorizontal,
  History,
  BellRing,
  Truck,
  BarChart3,
  Users,
  Settings,
  Boxes,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useNotifications } from '../contexts/NotificationContext';
import type { Role } from '../types';
import { cn } from '../utils/formatters';

interface NavItem {
  label: string;
  to: string;
  icon: React.FC<{ className?: string }>;
  roles?: Role[];
  badgeKey?: 'alerts';
}

const NAV_ITEMS: NavItem[] = [
  { label: 'Dashboard', to: '/', icon: LayoutDashboard },
  { label: 'Products', to: '/products', icon: Package },
  { label: 'Categories', to: '/categories', icon: Tags },
  { label: 'Stock-In', to: '/stock-in', icon: ArrowDownToLine },
  { label: 'Stock-Out', to: '/stock-out', icon: ArrowUpFromLine },
  { label: 'Stock Adjustment', to: '/stock-adjustment', icon: SlidersHorizontal, roles: ['ADMIN', 'MANAGER'] },
  { label: 'Stock History', to: '/stock-history', icon: History },
  { label: 'Low Stock Alerts', to: '/alerts', icon: BellRing, badgeKey: 'alerts' },
  { label: 'Suppliers', to: '/suppliers', icon: Truck },
  { label: 'Reports', to: '/reports', icon: BarChart3, roles: ['ADMIN', 'MANAGER'] },
  { label: 'User Management', to: '/users', icon: Users, roles: ['ADMIN'] },
  { label: 'Settings', to: '/settings', icon: Settings },
];

export const Sidebar: React.FC<{ open: boolean; onClose: () => void }> = ({ open, onClose }) => {
  const { user } = useAuth();
  const { unreadCount } = useNotifications();

  const visibleItems = NAV_ITEMS.filter(
    (item) => !item.roles || (user && item.roles.includes(user.role))
  );

  const sidebarContent = (
    <div className="flex h-full flex-col bg-slate-900 text-slate-300">
      {/* Brand header */}
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-slate-800 px-5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
            <Boxes className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-bold tracking-tight text-white">SmartStock</p>
            <p className="text-[10px] font-medium uppercase tracking-wider text-slate-400">Inventory OS</p>
          </div>
        </div>
        <button
          onClick={onClose}
          className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-widest text-slate-500">
          Menu
        </p>
        {visibleItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              onClick={onClose}
              className={({ isActive }) =>
                cn(
                  'group flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                )
              }
            >
              {({ isActive }) => (
                <>
                  <span className="flex items-center gap-3">
                    <Icon
                      className={cn(
                        'h-[18px] w-[18px] shrink-0 transition-colors',
                        isActive ? 'text-white' : 'text-slate-400 group-hover:text-slate-200'
                      )}
                    />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.badgeKey === 'alerts' && unreadCount > 0 && (
                    <span className="ml-2 inline-flex min-w-[20px] items-center justify-center rounded-full bg-amber-500 px-1.5 py-0.5 text-[10px] font-bold text-slate-950">
                      {unreadCount > 99 ? '99+' : unreadCount}
                    </span>
                  )}
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* Footer status */}
      <div className="shrink-0 border-t border-slate-800 px-4 py-3.5">
        <div className="rounded-lg bg-slate-800/60 px-3 py-2.5">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            <span className="text-xs font-medium text-slate-200">Live Inventory Sync</span>
          </div>
          <p className="mt-0.5 text-[11px] text-slate-400">MySQL transactional ledger</p>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop fixed sidebar */}
      <aside className="hidden w-64 shrink-0 lg:block">{sidebarContent}</aside>

      {/* Mobile slide-over drawer */}
      {open && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-[2px]" onClick={onClose} />
          <aside className="relative w-64 max-w-[82vw] shadow-2xl">{sidebarContent}</aside>
        </div>
      )}
    </>
  );
};
