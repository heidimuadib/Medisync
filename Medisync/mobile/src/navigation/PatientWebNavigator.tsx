import React from 'react';
import { useWindowDimensions } from 'react-native';
import { PatientWebNavProvider, usePatientWebNav } from './PatientWebNavContext';

// Import screens
import PatientDashboard from '../screens/patientmobscreen/PatientDashboard';
import AppointmentsScreen from '../screens/patientwebscreen/appointments/PatientAppointmentsScreen.web';
import MessagesScreen from '../screens/patientwebscreen/PatientMessagesScreen.web';
import ProfileScreen from '../screens/ProfileScreen';
import PatientChatScreen from '../screens/patientwebscreen/PatientChatScreenmobile.web';
import PatientChatScreenDesktop from '../screens/patientwebscreen/PatientChatScreenDesktop.web';

interface MenuItem {
  id: string;
  label: string;
  icon: string;
  component: React.ComponentType;
}

const menuItems: MenuItem[] = [
  { id: 'home', label: 'Home', icon: '🏠', component: PatientDashboard },
  { id: 'appointments', label: 'Appointments', icon: '🗓️', component: AppointmentsScreen },
  { id: 'messages', label: 'Messages', icon: '💬', component: MessagesScreen },
  { id: 'profile', label: 'Profile', icon: '👤', component: ProfileScreen },
];

function NavigatorInner() {
  const { width } = useWindowDimensions();
  const isMobile = width < 768;
  const { activeScreen, setActiveScreen } = usePatientWebNav();

  const ActiveComponent =
    activeScreen === 'chat'
      ? (isMobile ? PatientChatScreen : PatientChatScreenDesktop)
      : (menuItems.find((item) => item.id === activeScreen)?.component || PatientDashboard);

  return (
    <div className="navigator-container">
      {/* Sidebar - Only show on desktop */}
      {!isMobile && (
        <div className="sidebar">
          <div className="sidebar-header">
            <div className="app-title">MediSync</div>
            <div className="app-subtitle">Patient Portal</div>
          </div>
          
          <div className="menu">
            {menuItems.map((item) => (
              <button
                key={item.id}
                className={`menu-item ${activeScreen === item.id ? 'active' : ''}`}
                onClick={() => setActiveScreen(item.id as any)}
              >
                <span className="menu-icon">{item.icon}</span>
                <span className="menu-label">{item.label}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className={`main ${isMobile ? `mobile-main ${activeScreen === 'chat' ? 'chat-mode' : ''}` : ''}`}>
        <ActiveComponent />
      </div>

      {/* Bottom Navigation Bar - Only show on mobile and not during chat */}
      {isMobile && activeScreen !== 'chat' && (
        <div className="bottom-nav">
          {menuItems.map((item) => (
            <button
              key={item.id}
              className={`bottom-nav-item ${activeScreen === item.id ? 'active' : ''}`}
              onClick={() => setActiveScreen(item.id as any)}
            >
              <span className="bottom-nav-icon">{item.icon}</span>
              <span className="bottom-nav-label">{item.label}</span>
            </button>
          ))}
        </div>
      )}

      <style dangerouslySetInnerHTML={{
        __html: `
          .navigator-container {
            display: flex;
            min-height: 100vh;
            background-color: #f8fafc;
          }
          
          .sidebar {
            width: 280px;
            background: white;
            border-right: 1px solid #e2e8f0;
            padding: 24px 0;
            display: flex;
            flex-direction: column;
          }
          
          .sidebar-header {
            padding: 0 24px 24px;
            border-bottom: 1px solid #e2e8f0;
            margin-bottom: 24px;
          }
          
          .app-title {
            font-size: 24px;
            font-weight: 700;
            color: #1e293b;
            margin-bottom: 4px;
          }
          
          .app-subtitle {
            font-size: 14px;
            color: #64748b;
          }
          
          .menu {
            flex: 1;
            padding: 0 16px;
          }
          
          .menu-item {
            display: flex;
            align-items: center;
            gap: 12px;
            padding: 12px 16px;
            border: none;
            background: none;
            width: 100%;
            text-align: left;
            border-radius: 8px;
            cursor: pointer;
            transition: all 0.2s;
            margin-bottom: 4px;
          }
          
          .menu-item:hover {
            background-color: #f1f5f9;
          }
          
          .menu-item.active {
            background-color: #3b82f6;
            color: white;
          }
          
          .menu-icon {
            font-size: 18px;
          }
          
          .menu-label {
            font-size: 16px;
            font-weight: 500;
          }
          
          .main {
            flex: 1;
            overflow: auto;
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
