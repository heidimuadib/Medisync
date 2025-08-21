import React from 'react';
import { Link } from 'react-router-dom';

const Sidebar: React.FC = () => {
  return (
    <aside className="w-64 bg-gray-800 text-white p-4 space-y-2">
      <nav>
        <Link to="/admin/dashboard" className="block py-2.5 px-4 rounded transition duration-200 hover:bg-gray-700">
          Dashboard
        </Link>
        <Link to="/admin/users" className="block py-2.5 px-4 rounded transition duration-200 hover:bg-gray-700">
          Users
        </Link>
        <Link to="/admin/appointments" className="block py-2.5 px-4 rounded transition duration-200 hover:bg-gray-700">
          Appointments
        </Link>
        {/* Add more sidebar links as needed */}
      </nav>
    </aside>
  );
};

export default Sidebar;
