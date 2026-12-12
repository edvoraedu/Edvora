import React from 'react';
import { Link } from 'react-router-dom';
import edvoraLogo from '../../images/logo-badge.png';

// Simple light header/footer for public pages (teachers directory, teacher profile)
export default function PublicShell({ children }) {
  return (
    <div lang="si" className="min-h-screen bg-[#F6F8FC] text-slate-700 flex flex-col">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center gap-6">
          <Link to="/" className="flex items-center gap-2">
            <img src={edvoraLogo} alt="Edvora" className="h-9 w-9 object-contain" />
            <span className="text-xl font-extrabold text-slate-900">Edvora</span>
          </Link>
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <Link to="/" className="hover:text-blue-600">මුල් පිටුව</Link>
            <Link to="/teachers" className="hover:text-blue-600">ගුරුවරුන්</Link>
            <Link to="/#courses" className="hover:text-blue-600">පාඨමාලා</Link>
            <Link to="/student/dashboard/overview" className="hover:text-blue-600">මගේ පාඨමාලා</Link>
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <Link to="/student/login" className="px-4 py-2 text-sm font-semibold text-blue-700 hover:bg-blue-50 rounded-lg">ඇතුල් වන්න</Link>
            <Link to="/student/register" className="px-4 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg">ලියාපදිංචි වන්න</Link>
          </div>
        </div>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="bg-white border-t border-slate-200 py-6 text-center text-xs text-slate-500">
        &copy; {new Date().getFullYear()} Edvora. සියලු හිමිකම් ඇවිරිණි.
      </footer>
    </div>
  );
}
