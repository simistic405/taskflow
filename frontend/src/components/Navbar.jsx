import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import { FiCheckSquare, FiLogOut, FiUser, FiLayout, FiCalendar, FiList } from 'react-icons/fi';
import { useCallback, useState } from 'react';
import ThemeStudio from './ThemeStudio';

export default function Navbar() {
  const [showThemeStudio, setShowThemeStudio] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const closeThemeStudio = useCallback(() => setShowThemeStudio(false), []);

  const handleLogout = async () => {
    await logout();
    toast.success('Logged out successfully');
    navigate('/login');
  };

  const isActive = (path) =>
    location.pathname === path ? 'text-blue-600 font-semibold' : 'text-gray-600 hover:text-blue-600';

  return (
    <>
      <nav className="theme-navbar sticky top-0 z-30 border-b border-gray-200 bg-white">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Brand */}
          <Link to="/dashboard" className="flex items-center gap-2 text-lg font-bold text-blue-600 sm:text-xl">
            <FiCheckSquare className="text-2xl" />
            TaskFlow
          </Link>

          {/* Nav Links */}
          {user && (
            <div className="hidden md:flex items-center gap-6">
              <Link to="/dashboard" className={`flex items-center gap-1 text-sm transition-colors ${isActive('/dashboard')}`}>
                <FiLayout /> Dashboard
              </Link>
              <Link to="/tasks" className={`flex items-center gap-1 text-sm transition-colors ${isActive('/tasks')}`}>
                <FiList /> Tasks
              </Link>
              <Link to="/calendar" className={`flex items-center gap-1 text-sm transition-colors ${isActive('/calendar')}`}>
                <FiCalendar /> Calendar
              </Link>
              <Link to="/profile" className={`flex items-center gap-1 text-sm transition-colors ${isActive('/profile')}`}>
                <FiUser /> Profile
              </Link>
            </div>
          )}

          {/* User / Auth */}
          {user ? (
            <div className="flex items-center gap-2 sm:gap-4">
              <span className="text-sm text-gray-700 hidden sm:block">
                Hi, <strong>{user.name}</strong>
              </span>
              <button
                type="button"
                onClick={() => setShowThemeStudio(true)}
                className="flex items-center gap-1 rounded-lg px-1.5 py-1.5 text-sm font-medium text-gray-600 transition-colors hover:bg-gray-100 hover:text-indigo-600 sm:px-2"
                aria-label="Open Theme Studio"
                title="Themes"
              >
                <span aria-hidden="true">🎨</span>
                <span className="hidden sm:inline">Themes</span>
              </button>
              <button onClick={handleLogout} className="flex items-center gap-1 text-sm text-gray-600 hover:text-red-500 transition-colors">
                <FiLogOut /> Logout
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2 sm:gap-3">
              <button
                type="button"
                onClick={() => setShowThemeStudio(true)}
                className="rounded-lg px-1.5 py-1.5 text-sm font-medium text-gray-600 hover:text-indigo-600 sm:px-2"
                aria-label="Open Theme Studio"
                title="Themes"
              >
                <span aria-hidden="true">🎨</span>
                <span className="hidden sm:inline">Themes</span>
              </button>
              <Link to="/login" className="text-sm text-gray-600 hover:text-blue-600">Login</Link>
              <Link to="/register" className="btn-primary whitespace-nowrap px-2 py-1.5 text-sm sm:px-3">Register</Link>
            </div>
          )}
        </div>
      </div>
      </nav>
      {showThemeStudio && <ThemeStudio onClose={closeThemeStudio} />}
    </>
  );
}
