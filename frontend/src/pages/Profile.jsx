import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import toast from 'react-hot-toast';
import { format } from 'date-fns';
import { FiUser, FiMail, FiCalendar, FiLogOut } from 'react-icons/fi';

export default function Profile() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    toast.success('Logged out successfully.');
    navigate('/login');
  };

  if (!user) return null;

  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar />
      <main className="flex-1 p-6 max-w-2xl mx-auto">
        <h1 className="text-2xl font-bold text-gray-800 mb-6">Profile</h1>

        <div className="card mb-6">
          {/* Avatar */}
          <div className="flex items-center gap-4 mb-6">
            <div className="w-16 h-16 rounded-full bg-blue-100 flex items-center justify-center">
              <span className="text-2xl font-bold text-blue-600">
                {user.name.charAt(0).toUpperCase()}
              </span>
            </div>
            <div>
              <h2 className="text-xl font-bold text-gray-800">{user.name}</h2>
              <p className="text-gray-500 text-sm">{user.email}</p>
            </div>
          </div>

          {/* Info */}
          <div className="space-y-4 border-t border-gray-100 pt-4">
            <div className="flex items-center gap-3 text-sm">
              <FiUser className="text-gray-400" />
              <span className="text-gray-500 w-24">Full Name</span>
              <span className="text-gray-800 font-medium">{user.name}</span>
            </div>
            <div className="flex items-center gap-3 text-sm">
              <FiMail className="text-gray-400" />
              <span className="text-gray-500 w-24">Email</span>
              <span className="text-gray-800 font-medium">{user.email}</span>
            </div>
            <div className="flex items-center gap-3 text-sm">
              <FiCalendar className="text-gray-400" />
              <span className="text-gray-500 w-24">Member Since</span>
              <span className="text-gray-800 font-medium">
                {format(new Date(user.createdAt), 'MMMM d, yyyy')}
              </span>
            </div>
          </div>
        </div>

        {/* Logout */}
        <div className="card">
          <h3 className="font-semibold text-gray-700 mb-3">Account Actions</h3>
          <button onClick={handleLogout} className="btn-danger flex items-center gap-2 text-sm">
            <FiLogOut /> Sign Out
          </button>
        </div>
      </main>
    </div>
  );
}
