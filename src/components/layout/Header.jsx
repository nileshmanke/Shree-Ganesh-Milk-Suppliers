import { Link } from 'react-router-dom';
import { Menu, Calendar, PlusCircle } from 'lucide-react';
import { formatHeaderDate } from '../../utils/formatters';

export default function Header({ onOpenMenu }) {
  const todayLabel = formatHeaderDate();

  return (
    <header className="sticky top-0 z-30 h-[72px] bg-white/95 backdrop-blur border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 shrink-0">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMenu}
          className="lg:hidden p-2 -ml-2 rounded-xl text-slate-600 hover:bg-slate-100 transition-colors"
          aria-label="Open navigation menu"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="min-w-0">
          <h1 className="text-base sm:text-lg font-bold text-slate-900 truncate leading-tight">
            Shree Ganesh Milk Suppliers
          </h1>
          <p className="text-xs sm:text-[13px] font-medium text-dairy-700 truncate leading-tight">
            Customer Collection Management
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
        <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200/80 text-xs font-medium text-slate-600">
          <Calendar className="h-3.5 w-3.5 text-dairy-700" />
          <span>{todayLabel}</span>
        </div>

        <Link
          to="/daily-collection"
          className="btn-primary py-2 px-3 sm:px-4 text-xs sm:text-sm"
        >
          <PlusCircle className="h-4 w-4" />
          <span className="hidden sm:inline">Record Collection</span>
          <span className="sm:hidden">Collect</span>
        </Link>
      </div>
    </header>
  );
}
