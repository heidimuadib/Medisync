import React, { ReactNode } from 'react';
import { useAuth } from '../../context/AuthContext';
import Navbar from './Navbar';
import Sidebar from './Sidebar';

interface LayoutProps {
  children: ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ children }) => {
  const { user } = useAuth();

  return (
    <div className="flex flex-col min-h-screen">
      {/* Only show Navbar for DOCTOR role, not ADMIN (who has their own header) */}
      {user && user.role === 'DOCTOR' && <Navbar />}
      <div className="flex flex-1">
        {/* Only show generic sidebar for DOCTOR role, not ADMIN */}
        {user && user.role === 'DOCTOR' && <Sidebar />}
        <main className="flex-1 p-4">
          {children}
        </main>
      </div>
    </div>
  );
};

export default Layout;
