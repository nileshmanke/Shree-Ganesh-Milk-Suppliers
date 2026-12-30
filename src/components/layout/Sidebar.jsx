import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  IndianRupee,
  History,
  CalendarDays,
  UserCheck,
  Settings,
  X,
  Milk,
  HardDrive,
} from 'lucide-react';

export const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/customers', label: 'Customers', icon: Users },
  { to: '/daily-collection', label: 'Daily Collection', icon: IndianRupee },
  { to: '/collection-history', label: 'Collection History', icon: History },
  { to: '/date-analysis', label: 'Date-Wise Analysis', icon: CalendarDays },
  { to: '/customer-analysis', label: 'Customer-Wise Analysis', icon: UserCheck },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export default function Sidebar({ isOpen, onClose }) {
  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-[1px] lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      {/* Sidebar Panel */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-72 bg-white border-r border-slate-200 flex flex-col transition-transform duration-200 ease-out lg:translate-x-0 lg:static lg:z-auto ${
          isOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'
        }`}
      >
        {/* Brand Block */}
        <div className="h-[72px] px-5 border-b border-slate-100 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-dairy-600 to-dairy-800 text-white flex items-center justify-center shadow-sm shrink-0">
              <Milk className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-slate-900 leading-tight truncate">
                Shree Ganesh
              </p>
              <p className="text-xs font-semibold text-dairy-700 leading-tight truncate">
                Milk Suppliers
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
            aria-label="Close navigation menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Main navigation">
          <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Menu
          </p>
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={onClose}
              className={({ isActive }) =>
                `group flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-dairy-50 text-dairy-800 font-semibold shadow-[inset_3px_0_0_0_#15803d]'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon
                    className={`h-[18px] w-[18px] shrink-0 transition-colors ${
                      isActive ? 'text-dairy-700' : 'text-slate-400 group-hover:text-slate-600'
                    }`}
                  />
                  <span className="truncate">{label}</span>
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Footer Info */}
        <div className="p-4 border-t border-slate-100 shrink-0">
          <div className="rounded-xl bg-dairy-50/70 border border-dairy-100 p-3 flex items-start gap-2.5">
            <HardDrive className="h-4 w-4 text-dairy-700 shrink-0 mt-0.5" />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-dairy-900">Version 1 • Offline Safe</p>
              <p className="text-[11px] text-dairy-700/90 leading-snug mt-0.5">
                All data saved automatically in browser Local Storage.
              </p>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
