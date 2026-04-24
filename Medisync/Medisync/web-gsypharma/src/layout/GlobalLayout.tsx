import React from 'react';
import { Navbar } from '../components/Navbar';
import './GlobalLayout.css';

interface GlobalLayoutProps {
  children: React.ReactNode;
  onLoginClick?: () => void;
  onRegisterClick?: () => void;
}

export const GlobalLayout: React.FC<GlobalLayoutProps> = ({ children, onLoginClick, onRegisterClick }) => {
  return (
    <div className="layout-root">
      <Navbar onLoginClick={onLoginClick} onRegisterClick={onRegisterClick} />
      <main className="layout-main">
        {children}
      </main>
      
      <footer className="layout-footer glass-panel">
        <div className="container footer-content">
          <div className="footer-brand" style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
            <img src="/gsypharma_logo.png" alt="GSY Pharma Logo" style={{ width: '40px', height: '40px', borderRadius: '8px', objectFit: 'contain' }} />
            <div>
              <span className="logo-text glow-text">GSY Pharma</span>
              <p className="footer-desc">The Future of Healthcare Management</p>
            </div>
          </div>
          <div className="footer-links">
            <div className="footer-col">
              <h4>Portals</h4>
              <a href="#" onClick={(e) => { e.preventDefault(); onLoginClick?.(); }}>Patient Login</a>
              <a href="#" onClick={(e) => { e.preventDefault(); onLoginClick?.(); }}>Doctor Portal</a>
              <a href="#" onClick={(e) => { e.preventDefault(); onLoginClick?.(); }}>Staff Dashboard</a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};
