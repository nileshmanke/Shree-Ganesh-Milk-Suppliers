import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import Header from './Header';

export default function Layout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="min-h-screen flex bg-slate-50">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="flex-1 flex flex-col min-w-0">
        <Header onOpenMenu={() => setSidebarOpen(true)} />

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-[1440px] w-full mx-auto">
          <Outlet />
        </main>

        <footer className="px-4 sm:px-6 lg:px-8 py-4 border-t border-slate-200/70 text-center sm:flex sm:items-center sm:justify-between text-xs text-slate-400">
          <span>© {new Date().getFullYear()} Shree Ganesh Milk Suppliers</span>
          <span className="block sm:inline mt-1 sm:mt-0">
            Customer Collection Management • Local Storage v1
          </span>
        </footer>
      </div>
    </div>
  );
}
