import React, { useState } from 'react';
import { Routes, Route, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.web';
import { StaffAppointmentScreen } from '../../screens/STAFF/appointment';
import { StaffMessagesScreen, StaffChatScreen } from '../../screens/STAFF/messages';
import { StaffProfileScreen } from '../../screens/STAFF/profile';
import { StaffQueueScreen } from '../../screens/STAFF/queueing';

interface MenuItem {
  id: string;
  label: string;
  icon: string;
  path: string;
  component: React.ComponentType;
}

const menuItems: MenuItem[] = [
  {
    id: 'appointments',
    label: 'Appointments',
    icon: '📅',
    path: '/appointments',
    component: StaffAppointmentScreen,
  },
  {
    id: 'queue',
    label: 'Queue',
    icon: '🎫',
    path: '/queue',
    component: StaffQueueScreen,
  },
  {
    id: 'messages',
    label: 'Messages',
    icon: '💬',
    path: '/messages',
    component: StaffMessagesScreen,
  },
  {
    id: 'profile',
    label: 'Profile',
    icon: '👤',
    path: '/profile',
    component: StaffProfileScreen,
  },
];

function NavigatorInner() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = async () => {
    try {
      await logout();
      navigate('/login');
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  const toggleSidebar = () => {
    setSidebarOpen(!sidebarOpen);
  };

  const currentPath = location.pathname;

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Sidebar */}
      <div className={`${sidebarOpen ? 'w-64' : 'w-16'} bg-white shadow-lg transition-all duration-300 flex flex-col`}>
        {/* Header */}
        <div className="p-4 border-b border-gray-200">
          <div className="flex items-center justify-between">
            {sidebarOpen && (
              <h1 className="text-xl font-bold text-gray-800">Staff Portal</h1>
            )}
            <button
              onClick={toggleSidebar}
              className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
            >
              <span className="text-gray-600">☰</span>
            </button>
          </div>
        </div>

        {/* User Info */}
        <div className="p-4 border-b border-gray-200">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-blue-500 rounded-full flex items-center justify-center">
              <span className="text-white font-semibold">
                {user?.first_name?.[0]}{user?.last_name?.[0]}
              </span>
            </div>
            {sidebarOpen && (
              <div>
                <p className="font-medium text-gray-800">
                  {user?.first_name} {user?.last_name}
                </p>
                <p className="text-sm text-gray-500">Staff</p>
              </div>
            )}
          </div>
        </div>

        {/* Navigation Menu */}
        <nav className="flex-1 p-4">
          <ul className="space-y-2">
            {menuItems.map((item) => {
              const isActive = currentPath === item.path;
              return (
                <li key={item.id}>
                  <button
                    onClick={() => navigate(item.path)}
                    className={`w-full flex items-center space-x-3 px-3 py-2 rounded-lg transition-colors ${
                      isActive
                        ? 'bg-blue-100 text-blue-700'
                        : 'text-gray-600 hover:bg-gray-100'
                    }`}
                  >
                    <span className="text-xl">{item.icon}</span>
                    {sidebarOpen && (
                      <span className="font-medium">{item.label}</span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Logout Button */}
        <div className="p-4 border-t border-gray-200">
          <button
            onClick={handleLogout}
            className="w-full flex items-center space-x-3 px-3 py-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
          >
            <span className="text-xl">🚪</span>
            {sidebarOpen && <span className="font-medium">Logout</span>}
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col">
        {/* Top Bar */}
        <div className="bg-white shadow-sm border-b border-gray-200 px-6 py-4">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-semibold text-gray-800">
              {menuItems.find(item => item.path === currentPath)?.label || 'Staff Portal'}
            </h2>
            <div className="flex items-center space-x-4">
              <span className="text-sm text-gray-500">
                Welcome, {user?.first_name}!
              </span>
            </div>
          </div>
        </div>

        {/* Page Content */}
        <div className="flex-1 p-6">
          <Routes>
            {menuItems.map((item) => (
              <Route
                key={item.id}
                path={item.path}
                element={<item.component />}
              />
            ))}
            <Route path="/messages/chat" element={<StaffChatScreen />} />
            <Route path="/" element={<StaffAppointmentScreen />} />
          </Routes>
        </div>
      </div>
    </div>
  );
}

export default function StaffWebNavigator() {
  return <NavigatorInner />;
}
