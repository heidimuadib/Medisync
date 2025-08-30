import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const Sidebar: React.FC = () => {
  const { user } = useAuth();
  const location = useLocation();

  const isActive = (path: string) => location.pathname === path;

  const adminNavItems = [
    { path: '/admin/dashboard', label: 'Dashboard' },
    { path: '/admin/users', label: 'Users' },
    { path: '/admin/appointments', label: 'Appointments' },
  ];

  const doctorNavItems = [
    { path: '/doctor', label: 'Dashboard' },
    { path: '/doctor/chat', label: 'Patient Chat' },
    { path: '/doctor/queue', label: 'Patient Queue' },
    { path: '/doctor/profile', label: 'Profile' },
  ];

  const navItems = user?.role === 'DOCTOR' ? doctorNavItems : adminNavItems;

  return (
    <aside className="w-64 bg-gray-800 text-white p-4 space-y-2">
      <div className="mb-6">
        <h2 className="text-xl font-semibold text-gray-200">
          {user?.role === 'DOCTOR' ? 'Doctor Panel' : 'Admin Panel'}
        </h2>
      </div>
      
      <nav className="space-y-1">
        {navItems.map((item) => (
          <Link
            key={item.path}
            to={item.path}
            className={`block py-2.5 px-4 rounded transition duration-200 hover:bg-gray-700 ${
              isActive(item.path) ? 'bg-gray-700 text-white' : 'text-gray-300'
            }`}
          >
            {item.label}
          </Link>
        ))}
      </nav>
    </aside>
  );
};

export default Sidebar;
