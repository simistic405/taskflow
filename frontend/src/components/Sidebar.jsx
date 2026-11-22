import { Link, useLocation } from 'react-router-dom';
import { FiLayout, FiList, FiCalendar, FiUser, FiBarChart2 } from 'react-icons/fi';

const links = [
  { to: '/dashboard', label: 'Dashboard', icon: FiLayout },
  { to: '/tasks', label: 'Tasks', icon: FiList },
  { to: '/calendar', label: 'Calendar', icon: FiCalendar },
  { to: '/profile', label: 'Profile', icon: FiUser },
];

export default function Sidebar() {
  const { pathname } = useLocation();

  return (
    <aside className="theme-sidebar theme-glass-surface hidden min-h-screen w-56 flex-col border-r border-gray-200 bg-white px-3 pb-8 pt-6 md:flex">
      <nav className="space-y-1">
        {links.map(({ to, label, icon: Icon }) => (
          <Link
            key={to}
            to={to}
            className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
              pathname === to
                ? 'bg-blue-50 text-blue-600'
                : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
            }`}
          >
            <Icon size={17} />
            {label}
          </Link>
        ))}
      </nav>
    </aside>
  );
}
