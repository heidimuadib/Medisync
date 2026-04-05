import React from 'react';
import { useWindowDimensions, View } from 'react-native';
import { Home, Ticket, MessageCircle, Calendar, User, Bell, LogOut } from 'lucide-react-native';
import { LucideIcon } from 'lucide-react-native';
import { WebNavProvider, useWebNav } from './WebNavContext';
import { useAuth } from '../../context/AuthContext.web';
import { getProfilePictureUrl } from '../../services/userService';
import MessagesDropdown from './components/MessagesDropdown';
import FloatingChatOverlay from './components/FloatingChatOverlay';
import { useChatContext } from '../../context/ChatContext';
import LogoutModal from '../../components/LogoutModal';

// Import screens
import PatientDashboard from '../../screens/patientscreen/dashboardtab/PatientDashboard';
import QueueScreen from '../../screens/patientscreen/queuetab/QueueScreen';
import AppointmentsScreenBaseWeb from '../../screens/patientscreen/appointmentstab/AppointmentsScreenBase.web';
import MessagesScreen from '../../screens/patientscreen/messagestab/MessagesScreen.web';
import PatientChatScreen from '../../screens/patientscreen/messagestab/ChatScreen.web';
import ProfileScreen from '../../screens/sharedprofile/ProfileScreen';
import PatientProfileSettingsScreen from '../../screens/sharedprofile/PatientProfileSettingsScreen';
import ProfileInformationScreen from '../../screens/sharedprofile/profileInformation';
import SecurityScreen from '../../screens/sharedprofile/SecurityScreen';
import PatientCallScreen from '../../screens/patientscreen/calls/CallScreen';
import { NotificationPopover } from '../../screens/patientscreen/sharedUI/dashboard/NotificationPopover';

interface MenuItem {
  id: string;
  label: string;
  icon: LucideIcon;
  component: React.ComponentType<any>;
}

const allMenuItems: MenuItem[] = [
  { id: 'home', label: 'Home', icon: Home, component: PatientDashboard },
  { id: 'queue', label: 'Queue', icon: Ticket, component: QueueScreen },
  { id: 'appointments', label: 'Appointments', icon: Calendar, component: AppointmentsScreenBaseWeb },
  { id: 'messages', label: 'Messages', icon: MessageCircle, component: MessagesScreen },
  { id: 'profile', label: 'Profile', icon: User, component: ProfileScreen },
];

const bottomNavItems: MenuItem[] = allMenuItems;

function NavigatorInner() {
  const { width } = useWindowDimensions();
  const isMobile = width < 768;
  const { activeScreen, setActiveScreen, callParams, setCallParams, screenParams } = useWebNav();
  const { user, logout } = useAuth();
  const [showMessagesDropdown, setShowMessagesDropdown] = React.useState(false);
  const [showLogoutModal, setShowLogoutModal] = React.useState(false);

  const chatContext = useChatContext();
  const totalUnreadCountVal = chatContext?.totalUnreadCount || 0;

  let ActiveComponent: React.ComponentType<any> = PatientDashboard;
  let componentProps: any = {};

  if (activeScreen === 'chat') {
    ActiveComponent = PatientChatScreen;
  } else if (activeScreen === 'profile-info') {
    ActiveComponent = PatientProfileSettingsScreen;
    // Pass screenParams as route.params for web
    componentProps = { route: { params: screenParams || {} } };
  } else if (activeScreen === 'profile-family') {
    ActiveComponent = ProfileInformationScreen;
  } else if (activeScreen === 'security') {
    ActiveComponent = SecurityScreen;
  } else if (activeScreen === 'call' && callParams) {
    ActiveComponent = PatientCallScreen;
    const handleEndCall = () => {
      setCallParams(null);
      setActiveScreen('messages' as any);
    };
    componentProps = {
      route: {
        params: {
          ...callParams,
          onCallEnded: handleEndCall
        }
      },
      navigation: {
        goBack: handleEndCall,
        canGoBack: () => true
      }
    };
  } else {
    ActiveComponent = (allMenuItems.find((item) => item.id === activeScreen)?.component || PatientDashboard);
  }
  const displayName =
    (user?.first_name || user?.last_name
      ? `${user?.first_name || ''} ${user?.last_name || ''}`.trim()
      : user?.email) || 'Patient';
  const profileInitial = ((user?.first_name || user?.email || 'P')[0] || 'P').toUpperCase();
  const profilePictureUrl = getProfilePictureUrl(user?.profile_picture_url);

  const handleLogout = () => {
    setShowLogoutModal(true);
  };

  const confirmLogout = async () => {
    try {
      await logout();
    } catch (error) {
      console.error('Logout error:', error);
      alert('Logout failed. Please try again.');
    }
  };

  return (
    <div className="navigator-container">
      {/* Top Navigation Bar - Now hidden on mobile to save space and meet user request */}
      <div className="top-nav">
        <div className="top-nav-inner">
          <div className="top-nav-header">
            <div className="app-title">GSY Pharma</div>
          </div>

          <div className="top-nav-menu">
            {allMenuItems.filter(item => isMobile || item.id !== 'messages').map((item) => {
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

          <div className="top-nav-actions" style={{ gap: '12px' }}>
            <div style={{ position: 'relative' }}>
              <button
                className="top-nav-action-btn"
                onClick={() => setShowMessagesDropdown(!showMessagesDropdown)}
              >
                <span className="top-nav-action-inner">
                  <MessageCircle size={20} {...({ color: '#050505' } as any)} />
                  {totalUnreadCountVal > 0 && (
                    <span className="top-nav-badge">
                      {totalUnreadCountVal > 99 ? '99+' : totalUnreadCountVal}
                    </span>
                  )}
                </span>
              </button>
              {showMessagesDropdown && (
                <MessagesDropdown onClose={() => setShowMessagesDropdown(false)} />
              )}
            </div>
            
            <NotificationPopover />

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

            <button
              className="top-nav-action-btn"
              onClick={handleLogout}
              style={{ padding: '8px', borderRadius: '50%', backgroundColor: '#f1f5f9', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
            >
               <LogOut size={18} {...({ color: '#64748b' } as any)} />
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className={`main ${isMobile ? `mobile-main ${activeScreen === 'chat' ? 'chat-mode' : ''}` : 'desktop-main'}`}>
        <ActiveComponent {...componentProps} />
      </div>

      {/* Bottom Navigation Bar - Only show on mobile and not during chat */}
      {isMobile && activeScreen !== 'chat' && activeScreen !== 'call' && (
        <div className="bottom-nav">
          <div className="bottom-nav-inner">
            {bottomNavItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  className={`bottom-nav-item ${activeScreen === item.id ? 'active' : ''}`}
                  onClick={() => setActiveScreen(item.id as any)}
                >
                  <span className="bottom-nav-icon" style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', position: 'relative' }}>
                    <Icon size={20} {...({ color: activeScreen === item.id ? '#3b82f6' : '#64748b' } as any)} />
                    {(item.id === 'home' || item.id === 'messages') && totalUnreadCountVal > 0 && (
                      <span className="bottom-nav-badge">
                        {totalUnreadCountVal > 99 ? '99+' : totalUnreadCountVal}
                      </span>
                    )}
                  </span>
                  <span className="bottom-nav-label">{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <style dangerouslySetInnerHTML={{
        __html: `
          .navigator-container {
            display: flex;
            flex-direction: column;
            height: 100vh;
            width: 100vw;
            overflow: hidden;
            background-color: #f8fafc;
          }
          .top-nav { 
            background: white; 
            border-bottom: 1px solid #e2e8f0; 
            padding: 0 16px; 
            height: 64px;
            display: flex; 
            justify-content: center;
            flex-shrink: 0;
            z-index: 1500;
          }
          @media (max-width: 767px) {
            .top-nav { display: none !important; }
          }
          .mobile-top-nav {
            height: 54px;
            padding: 0 8px;
          }
          .top-nav-inner {
            display: flex;
            flex-direction: row;
            align-items: center;
            justify-content: space-between;
            width: 100%;
            max-width: 1165px;
            gap: 16px;
          }
          .top-nav-header { display: flex; flex-direction: row; align-items: center; gap: 12px; }
          .app-title { font-size: 20px; font-weight: 700; color: #1e293b; }
          .app-subtitle { font-size: 12px; color: #64748b; }
          .top-nav-menu { display: flex; justify-content: center; gap: 8px; flex: 1; height: 100%; }
          .top-nav-item { display: flex; align-items: center; gap: 6px; padding: 0 12px; height: 100%; border: none; background: none; border-radius: 0; cursor: pointer; transition: all 0.2s; position: relative; }
          .top-nav-item:hover { background-color: #f1f5f9; }
          .top-nav-item.active { color: #3b82f6; }
          .top-nav-item.active::after { content: ''; position: absolute; bottom: 0; left: 0; right: 0; height: 3px; background-color: #3b82f6; }
          .top-nav-icon { font-size: 14px; }
          .top-nav-label { font-size: 13px; font-weight: 500; }
          .top-nav-actions { display: flex; align-items: center; gap: 12px; }
          .top-nav-action-btn { border: none; background: none; padding: 0; cursor: pointer; display: flex; align-items: center; justify-content: center; }
          .top-nav-action-inner { width: 40px; height: 40px; border-radius: 20px; background: #f0f2f5; display: flex; align-items: center; justify-content: center; transition: background 0.2s; position: relative; }
          .top-nav-action-inner:hover { background: #e4e6eb; }
          .top-nav-bell-inner { width: 40px; height: 40px; border-radius: 999px; background: #f0f2f5; display: flex; align-items: center; justify-content: center; }
          .top-nav-profile { display: flex; align-items: center; gap: 8px; padding: 6px 10px; border-radius: 999px; border: 1px solid #e2e8f0; background: #ffffff; cursor: pointer; box-shadow: 0 1px 2px rgba(15,23,42,0.08); }
          .top-nav-profile:hover { background-color: #f8fafc; }
          .top-nav-avatar { width: 32px; height: 32px; border-radius: 999px; overflow: hidden; background-color: #e2e8f0; display: flex; align-items: center; justify-content: center; }
          .top-nav-avatar img { width: 100%; height: 100%; object-fit: cover; }
          .top-nav-avatar-initial { font-size: 14px; font-weight: 600; color: #1f2937; }
          .top-nav-profile-texts { display: flex; flex-direction: column; align-items: flex-start; }
          .top-nav-profile-label { font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; color: #94a3b8; }
          .top-nav-profile-name { font-size: 13px; font-weight: 600; color: #0f172a; }
          
          .main { 
            flex: 1; 
            overflow: hidden; 
            display: flex;
            flex-direction: column;
            position: relative;
            background-color: white;
            min-height: 0; /* Important for flex child overflow */
          }
          .desktop-main { padding: 0; }
          .mobile-main { padding-bottom: 70px; }
          .mobile-main.chat-mode { padding-bottom: 0; }
          
          /* Force React Native Web views inside main to be height restricted */
          .main > div {
            flex: 1 !important;
            height: 100% !important;
            min-height: 0 !important;
          }

          .bottom-nav { position: fixed; bottom: 0; left: 0; right: 0; height: 70px; background: white; border-top: 1px solid #e2e8f0; display: flex; justify-content: center; padding: 0; z-index: 1100; box-shadow: 0 -2px 10px rgba(0,0,0,0.05); }
          .bottom-nav-inner { 
            display: flex; 
            width: 100%; 
            max-width: 500px; 
            height: 100%; 
          }
          .bottom-nav-item { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px; border: none; background: none; cursor: pointer; transition: all 0.2s; }
          .bottom-nav-item:hover { background-color: #f1f5f9; }
          .bottom-nav-item.active { color: #3b82f6; }
          .bottom-nav-icon { font-size: 20px; }
          .bottom-nav-label { font-size: 12px; font-weight: 500; }
          
          .top-nav-badge {
            position: absolute;
            top: -4px;
            right: -4px;
            background-color: #ef4444;
            color: white;
            border-radius: 10px;
            min-width: 18px;
            height: 18px;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 10px;
            font-weight: 700;
            padding: 0 4px;
            border: 2px solid white;
          }
        `
      }} />
      <FloatingChatOverlay />
      <LogoutModal 
        visible={showLogoutModal} 
        onClose={() => setShowLogoutModal(false)} 
        onConfirm={confirmLogout} 
      />
    </div>
  );
}

export default function PatientWebNavigator() {
  return <NavigatorInner />;
}



