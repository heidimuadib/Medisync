import React from 'react';
import { Navbar } from '../components/Navbar';
import './GlobalLayout.css';

interface GlobalLayoutProps {
  children: React.ReactNode;
}

export const GlobalLayout: React.FC<GlobalLayoutProps> = ({ children }) => {
  return (
    <div className="layout-root">
      <Navbar />
      <main className="layout-main">
        {children}
      </main>
      
      <footer className="layout-footer glass-panel">
        <div className="container footer-content">
          <div className="footer-brand">
            <span className="logo-text glow-text">MediSync <span className="by-gsy">by GSY Pharma</span></span>
            <p className="footer-desc">The Future of Healthcare Management</p>
          </div>
          <div className="footer-links">
            <div className="footer-col">
              <h4>Portals</h4>
              <a href="/login">Patient Login</a>
              <a href="/login">Doctor Portal</a>
              <a href="/login">Staff Dashboard</a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};
