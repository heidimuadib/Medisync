import React from 'react';
import { useWindowDimensions } from 'react-native';
import { Home, Ticket, MessageCircle, Calendar, User, Bell } from 'lucide-react-native';
import { LucideIcon } from 'lucide-react-native';
import { PatientWebNavProvider, usePatientWebNav } from './PatientWebNavContext';
import { useAuth } from '../../context/AuthContext.web';
import { getProfilePictureUrl } from '../../services/userService';

// Import screens
import PatientDashboard from '../../screens/patientscreen/dashboardtab/PatientDashboard';
import QueueScreen from '../../screens/patientscreen/queuetab/QueueScreen';
import AppointmentsScreenBaseWeb from '../../screens/patientscreen/appointmentstab/AppointmentsScreenBase.web';
import MessagesScreen from '../../screens/patientscreen/messagestab/MessagesScreen.web';
import PatientChatScreen from '../../screens/patientscreen/messagestab/ChatScreen.web';
import ProfileScreen from '../../screens/sharedprofile/ProfileScreen';

interface MenuItem {
  id: string;
  label: string;
  icon: LucideIcon;
  component: React.ComponentType;
}

const allMenuItems: MenuItem[] = [
  { id: 'home', label: 'Home', icon: Home, component: PatientDashboard },
  { id: 'queue', label: 'Queue', icon: Ticket, component: QueueScreen },
  { id: 'messages', label: 'Messages', icon: MessageCircle, component: MessagesScreen },
  { id: 'appointments', label: 'Appointments', icon: Calendar, component: AppointmentsScreenBaseWeb },
  { id: 'profile', label: 'Profile', icon: User, component: ProfileScreen },
];

const bottomNavItems: MenuItem[] = allMenuItems;

function NavigatorInner() {
  const { width } = useWindowDimensions();
  const isMobile = width < 768;
  const { activeScreen, setActiveScreen } = usePatientWebNav();
  const { user } = useAuth();
  const ActiveComponent =
    activeScreen === 'chat'
      ? PatientChatScreen
      : (allMenuItems.find((item) => item.id === activeScreen)?.component || PatientDashboard);
  const displayName =
    (user?.first_name || user?.last_name
      ? `${user?.first_name || ''} ${user?.last_name || ''}`.trim()
      : user?.email) || 'Patient';
  const profileInitial = ((user?.first_name || user?.email || 'P')[0] || 'P').toUpperCase();
  const profilePictureUrl = getProfilePictureUrl(user?.profile_picture_url);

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
            {allMenuItems.map((item) => {
              const Icon = item.icon;
              return (
              <button
                key={item.id}
                className={`top-nav-item ${activeScreen === item.id ? 'active' : ''}`}
                onClick={() => setActiveScreen(item.id as any)}
              >
                  <span className="top-nav-icon" style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Icon size={14} {...({ color: activeScreen === item.id ? '#ffffff' : '#1e293b' } as any)} />
                  </span>
                <span className="top-nav-label">{item.label}</span>
              </button>
              );
            })}
          </div>

          <div className="top-nav-actions">
            <button
              className="top-nav-bell"
              onClick={() => {
                console.log('Notifications clicked');
              }}
            >
              <span className="top-nav-bell-inner">
                <Bell size={16} {...({ color: '#0f172a' } as any)} />
              </span>
            </button>
            <button
              className="top-nav-profile"
              onClick={() => setActiveScreen('profile' as any)}
            >
              <div className="top-nav-avatar">
                {profilePictureUrl ? (
                  <img src={profilePictureUrl} alt={displayName} />
                ) : (
                  <span className="top-nav-avatar-initial">{profileInitial}</span>
                )}
              </div>
              <div className="top-nav-profile-texts">
                <span className="top-nav-profile-label">Profile</span>
                <span className="top-nav-profile-name">{displayName}</span>
              </div>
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
          {bottomNavItems.map((item) => {
            const Icon = item.icon;
            return (
            <button
              key={item.id}
              className={`bottom-nav-item ${activeScreen === item.id ? 'active' : ''}`}
              onClick={() => setActiveScreen(item.id as any)}
            >
                <span className="bottom-nav-icon" style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Icon size={20} {...({ color: activeScreen === item.id ? '#3b82f6' : '#64748b' } as any)} />
                </span>
              <span className="bottom-nav-label">{item.label}</span>
            </button>
            );
          })}
          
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
          .top-nav { background: white; border-bottom: 1px solid #e2e8f0; padding: 12px 24px; display: flex; flex-direction: row; align-items: center; justify-content: space-between; gap: 16px; }
          .top-nav-header { display: flex; flex-direction: row; align-items: center; gap: 12px; }
          .app-title { font-size: 20px; font-weight: 700; color: #1e293b; }
          .app-subtitle { font-size: 12px; color: #64748b; }
          .top-nav-menu { display: flex; justify-content: center; gap: 8px; flex: 1; }
          .top-nav-item { display: flex; align-items: center; gap: 6px; padding: 8px 12px; border: none; background: none; border-radius: 6px; cursor: pointer; transition: all 0.2s; }
          .top-nav-item:hover { background-color: #f1f5f9; }
          .top-nav-item.active { background-color: #3b82f6; color: white; }
          .top-nav-icon { font-size: 14px; }
          .top-nav-label { font-size: 13px; font-weight: 500; }
          .top-nav-actions { display: flex; align-items: center; gap: 12px; }
          .top-nav-bell { border: none; background: none; padding: 0; cursor: pointer; }
          .top-nav-bell-inner { width: 32px; height: 32px; border-radius: 999px; background: #ffffff; display: flex; align-items: center; justify-content: center; box-shadow: 0 1px 2px rgba(15,23,42,0.08); border: 1px solid #e2e8f0; }
          .top-nav-profile { display: flex; align-items: center; gap: 8px; padding: 6px 10px; border-radius: 999px; border: 1px solid #e2e8f0; background: #ffffff; cursor: pointer; box-shadow: 0 1px 2px rgba(15,23,42,0.08); }
          .top-nav-profile:hover { background-color: #f8fafc; }
          .top-nav-avatar { width: 32px; height: 32px; border-radius: 999px; overflow: hidden; background-color: #e2e8f0; display: flex; align-items: center; justify-content: center; }
          .top-nav-avatar img { width: 100%; height: 100%; object-fit: cover; }
          .top-nav-avatar-initial { font-size: 14px; font-weight: 600; color: #1f2937; }
          .top-nav-profile-texts { display: flex; flex-direction: column; align-items: flex-start; }
          .top-nav-profile-label { font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; color: #94a3b8; }
          .top-nav-profile-name { font-size: 13px; font-weight: 600; color: #0f172a; }
          .main { flex: 1; overflow: auto; }
          .desktop-main { padding: 16px; }
          .mobile-main { padding-bottom: 80px; }
          .mobile-main.chat-mode { padding-bottom: 0; }
          .bottom-nav { position: fixed; bottom: 0; left: 0; right: 0; background: white; border-top: 1px solid #e2e8f0; display: flex; padding: 8px 0; z-index: 1000; }
          .bottom-nav-item { flex: 1; display: flex; flex-direction: column; align-items: center; gap: 4px; padding: 8px; border: none; background: none; cursor: pointer; transition: all 0.2s; }
          .bottom-nav-item:hover { background-color: #f1f5f9; }
          .bottom-nav-item.active { color: #3b82f6; }
          .bottom-nav-icon { font-size: 20px; }
          .bottom-nav-label { font-size: 12px; font-weight: 500; }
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



