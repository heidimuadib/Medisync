import React from 'react';
import { useWindowDimensions } from 'react-native';
import { PatientWebNavProvider, usePatientWebNav } from './PatientWebNavContext';
import { useAuth } from '../context/AuthContext';

// Import screens
import PatientDashboard from '../screens/patientscreen/dashboardtab/PatientDashboard';
import QueueScreen from '../screens/patientscreen/queuetab/QueueScreen';
import AppointmentsScreen from '../screens/patientscreen/appointmentstab/AppointmentsScreen.web';
import MessagesScreen from '../screens/patientscreen/messagestab/MessagesScreen.web';
import PaymentsScreen from '../screens/patientscreen/paymentstab/PaymentsScreen';
import PatientChatScreen from '../screens/patientscreen/messagestab/ChatScreen.web';

interface MenuItem {
  id: string;
  label: string;
  icon: string;
  component: React.ComponentType;
}

const allMenuItems: MenuItem[] = [
  { id: 'home', label: 'Home', icon: '🏠', component: PatientDashboard },
  { id: 'queue', label: 'Queue', icon: '🎫', component: QueueScreen },
  { id: 'messages', label: 'Messages', icon: '💬', component: MessagesScreen },
  { id: 'appointments', label: 'Appointments', icon: '🗓️', component: AppointmentsScreen },
  { id: 'payments', label: 'Payments', icon: '💳', component: PaymentsScreen },
];

// Bottom nav items (Profile removed; profile is accessed via dashboard avatar inline)
const bottomNavItems: MenuItem[] = allMenuItems;

function NavigatorInner() {
  const { width } = useWindowDimensions();
  const isMobile = width < 768;
  const { activeScreen, setActiveScreen } = usePatientWebNav();
  const { logout } = useAuth();

  const ActiveComponent =
    activeScreen === 'chat'
      ? PatientChatScreen
      : (allMenuItems.find((item) => item.id === activeScreen)?.component || PatientDashboard);

  const handleLogout = async () => {
    if (typeof window !== 'undefined') {
      const confirmed = window.confirm('Are you sure you want to logout?');
      if (confirmed) {
        try {
          await logout();
        } catch (error) {
          console.error('Logout error:', error);
          // Still show a message to user even if logout fails
          alert('Logout failed. Please try again.');
        }
      }
    }
  };

  return (
    <div className="navigator-container">
      {/* Top Navigation Bar - Only show on desktop */}
      {!isMobile && (
        <div className="top-nav">
          <div className="top-nav-header">
            <div className="app-title">MediSync</div>
            <div className="app-subtitle">Patient Portal</div>
          </div>
          
          <div className="top-nav-menu">
            {allMenuItems.map((item) => (
              <button
                key={item.id}
                className={`top-nav-item ${activeScreen === item.id ? 'active' : ''}`}
                onClick={() => setActiveScreen(item.id as any)}
              >
                <span className="top-nav-icon">{item.icon}</span>
                <span className="top-nav-label">{item.label}</span>
              </button>
            ))}
          </div>

          {/* Logout button on top nav for desktop */}
          <div className="top-nav-actions">
            <button className="logout-button" onClick={handleLogout}>
              <span className="logout-icon">🚪</span>
              <span className="logout-text">Logout</span>
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className={`main ${isMobile ? `mobile-main ${activeScreen === 'chat' ? 'chat-mode' : ''}` : 'desktop-main'}`}>
        <ActiveComponent />
      </div>

      {/* Bottom Navigation Bar - Only show on mobile and not during chat */}
      {isMobile && activeScreen !== 'chat' && (
        <div className="bottom-nav">
          {bottomNavItems.map((item) => (
            <button
              key={item.id}
              className={`bottom-nav-item ${activeScreen === item.id ? 'active' : ''}`}
              onClick={() => setActiveScreen(item.id as any)}
            >
              <span className="bottom-nav-icon">{item.icon}</span>
              <span className="bottom-nav-label">{item.label}</span>
            </button>
          ))}
          
          {/* Logout button for mobile */}
          <button
            className="bottom-nav-item logout-item"
            onClick={handleLogout}
          >
            <span className="bottom-nav-icon">🚪</span>
            <span className="bottom-nav-label">Logout</span>
          </button>
        </div>
      )}

      <style dangerouslySetInnerHTML={{
        __html: `
          .navigator-container {
            display: flex;
            flex-direction: column;
            min-height: 100vh;
            background-color: #f8fafc;
          }
          
          .top-nav {
            background: white;
            border-bottom: 1px solid #e2e8f0;
            padding: 12px 24px;
            display: flex;
            flex-direction: row;
            align-items: center;
            justify-content: space-between;
            gap: 16px;
          }
          
          .top-nav-header {
            display: flex;
            flex-direction: row;
            align-items: center;
            gap: 12px;
          }
          
          .app-title {
            font-size: 20px;
            font-weight: 700;
            color: #1e293b;
          }
          
          .app-subtitle {
            font-size: 12px;
            color: #64748b;
          }
          
          .top-nav-menu {
            display: flex;
            justify-content: center;
            gap: 8px;
            flex: 1;
          }
          
          .top-nav-item {
            display: flex;
            align-items: center;
            gap: 6px;
            padding: 8px 12px;
            border: none;
            background: none;
            border-radius: 6px;
            cursor: pointer;
            transition: all 0.2s;
          }
          
          .top-nav-item:hover {
            background-color: #f1f5f9;
          }
          
          .top-nav-item.active {
            background-color: #3b82f6;
            color: white;
          }
          
          .top-nav-icon {
            font-size: 14px;
          }
          
          .top-nav-label {
            font-size: 13px;
            font-weight: 500;
          }
          
          .top-nav-actions {
            display: flex;
            align-items: center;
          }
          
          .logout-button {
            display: flex;
            align-items: center;
            gap: 6px;
            padding: 8px 12px;
            border: 1px solid rgba(239, 68, 68, 0.3);
            background-color: rgba(239, 68, 68, 0.1);
            border-radius: 6px;
            cursor: pointer;
            transition: all 0.2s;
          }
          
          .logout-button:hover {
            background-color: rgba(239, 68, 68, 0.2);
          }
          
          .logout-icon {
            font-size: 14px;
          }
          
          .logout-text {
            font-size: 13px;
            color: #ef4444;
            font-weight: 500;
          }
          
          .main {
            flex: 1;
            overflow: auto;
          }
          
          .desktop-main {
            padding: 16px;
          }
          
          .mobile-main {
            padding-bottom: 80px;
          }
          
          .mobile-main.chat-mode {
            padding-bottom: 0;
          }
          
          .bottom-nav {
            position: fixed;
            bottom: 0;
            left: 0;
            right: 0;
            background: white;
            border-top: 1px solid #e2e8f0;
            display: flex;
            padding: 8px 0;
            z-index: 1000;
          }
          
          .bottom-nav-item {
            flex: 1;
            display: flex;
            flex-direction: column;
            align-items: center;
            gap: 4px;
            padding: 8px;
            border: none;
            background: none;
            cursor: pointer;
            transition: all 0.2s;
          }
          
          .bottom-nav-item:hover {
            background-color: #f1f5f9;
          }
          
          .bottom-nav-item.active {
            color: #3b82f6;
          }
          
          .bottom-nav-icon {
            font-size: 20px;
          }
          
          .bottom-nav-label {
            font-size: 12px;
            font-weight: 500;
          }
          
          .logout-item {
            color: #ef4444;
          }
          
          .logout-item:hover {
            background-color: rgba(239, 68, 68, 0.1);
          }
        `
      }} />
    </div>
  );
}

export default function PatientWebNavigator() {
  return (
    <PatientWebNavProvider>
      <NavigatorInner />
    </PatientWebNavProvider>
  );
}
