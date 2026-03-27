import React, { useState, useEffect } from 'react';
import { useWindowDimensions, View, Text, TouchableOpacity, StyleSheet, Alert, Platform } from 'react-native';
import { Home, Ticket, Calendar, Users, User, MessageCircle, Bell, LogOut } from 'lucide-react-native';
import { LucideIcon } from 'lucide-react-native';
import { WebNavProvider, useWebNav } from './WebNavContext';
import { useAuth } from '../../context/AuthContext.web';
import { getProfilePictureUrl } from '../../services/userService';
import MessagesDropdown from './components/MessagesDropdown';
import FloatingChatOverlay from './components/FloatingChatOverlay';
import { useChatContext } from '../../context/ChatContext';
import LogoutModal from '../../components/LogoutModal';
import { useAppointmentBadge } from '../../screens/shared_appointments/hooks/useAppointmentBadge';

// Import screens
import DoctorDashboard from '../../screens/doctorscreen/dashboardtab/DoctorDashboard';
import DoctorScheduleScreen from '../../screens/doctorscreen/appointmentsTab/AppointmentsScreen';
// Import screens
import PatientListScreen from '../../screens/doctorscreen/patientstab/PatientListScreen';
import DoctorQueueScreen from '../../screens/doctorscreen/queuetab/QueueScreen.web';
import ProfileScreen from '../../screens/sharedprofile/ProfileScreen';
import DoctorCallScreen from '../../screens/doctorscreen/calls/CallScreen';
import MessagesScreen from '../../screens/doctorscreen/messagesTab/MessagesScreen.web';

interface MenuItem {
  id: string;
  label: string;
  icon: LucideIcon;
  component: React.ComponentType<any>;
}

const allMenuItems: MenuItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: Home, component: DoctorDashboard },
  { id: 'queue', label: 'Queue', icon: Ticket, component: DoctorQueueScreen },
  { id: 'appointments', label: 'Appointments', icon: Calendar, component: DoctorScheduleScreen },
  { id: 'patients', label: 'Patients', icon: Users, component: PatientListScreen },
  { id: 'messages', label: 'Messages', icon: MessageCircle, component: MessagesScreen },
  { id: 'profile', label: 'Profile', icon: User, component: ProfileScreen },
];

// Bottom nav items for mobile: replace Profile with Patients
const bottomNavItems: MenuItem[] = allMenuItems.filter(item => item.id !== 'profile');

const topNavMenuItems: MenuItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: Home, component: DoctorDashboard },
  { id: 'queue', label: 'Queue', icon: Ticket, component: DoctorQueueScreen },
  { id: 'appointments', label: 'Appointments', icon: Calendar, component: DoctorScheduleScreen },
  { id: 'patients', label: 'Patients', icon: Users, component: PatientListScreen },
];

function NavigatorInner() {
  const { width } = useWindowDimensions();
  const isMobile = width < 768;
  const { activeScreen, setActiveScreen, callParams, setCallParams } = useWebNav();
  const { user, logout } = useAuth();
  const [showMessagesDropdown, setShowMessagesDropdown] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const { totalUnreadCount } = useChatContext();
  const approvedCount = useAppointmentBadge();

  let ActiveComponent: React.ComponentType<any> = DoctorDashboard;
  let componentProps: any = {};

  if (activeScreen === 'profile') {
    ActiveComponent = ProfileScreen;
  } else if (activeScreen === 'call' && callParams) {
    ActiveComponent = DoctorCallScreen;
    const handleEndCall = () => {
      setCallParams(null);
      setActiveScreen('dashboard' as any);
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
    ActiveComponent = (allMenuItems.find(item => item.id === activeScreen)?.component || DoctorDashboard);
  }

  const displayName =
    (user?.first_name || user?.last_name
      ? `${user?.first_name || ''} ${user?.last_name || ''}`.trim()
      : user?.email) || 'Doctor';
  const profileInitial = ((user?.first_name || user?.email || 'D')[0] || 'D').toUpperCase();
  const profilePictureUrl = getProfilePictureUrl(user?.profile_picture_url);

  // Chat mode is now fully handled by floating components

  // Listen for custom event to open dropdown
  useEffect(() => {
    const handleOpenDropdown = () => {
      setShowMessagesDropdown(true);
    };
    if (typeof window !== 'undefined') {
      window.addEventListener('openMessagesDropdown', handleOpenDropdown);
    }
    return () => {
      if (typeof window !== 'undefined') {
        window.removeEventListener('openMessagesDropdown', handleOpenDropdown);
      }
    };
  }, []);

   const handleLogout = async () => {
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
    <View
      // @ts-ignore
      className="doctor-navigator-container"
      style={styles.container}>
      
      {!isMobile && (
        <View 
          // @ts-ignore
          className="top-nav"
          style={styles.topNav}>
          <View style={styles.topNavInner}>
            <View 
              // @ts-ignore
              className="top-nav-header"
              style={styles.topNavHeader}>
              <Text style={styles.appTitle}>GSY Pharma</Text>
            </View>

            <View style={styles.topNavMenu}>
              {topNavMenuItems.map((item) => {
                const Icon = item.icon;
                return (
                  <TouchableOpacity
                    key={item.id}
                    style={[
                      styles.topNavItem,
                      activeScreen === item.id && styles.activeTopNavItem
                    ]}
                    onPress={() => setActiveScreen(item.id as any)}
                  >
                    <View style={{ position: 'relative', flexDirection: 'row', alignItems: 'center' }}>
                      <Icon
                        size={14}
                        {...({ color: activeScreen === item.id ? '#ffffff' : '#94a3b8' } as any)}
                        style={styles.topNavIcon}
                      />
                      {item.id === 'appointments' && approvedCount > 0 && (
                        <View style={[styles.badge, { top: -8, right: -8, minWidth: 16, height: 16 }]}>
                          <Text style={[styles.badgeText, { fontSize: 8 }]}>{approvedCount > 99 ? '99+' : approvedCount}</Text>
                        </View>
                      )}
                    </View>
                    <Text style={[
                      styles.topNavLabel,
                      activeScreen === item.id && styles.activeTopNavLabel
                    ]}>
                      {item.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Actions: Messages, Bell and Profile */}
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={{ position: 'relative' }}>
                <TouchableOpacity
                  style={styles.topNavActionBtn}
                  onPress={() => {
                    setShowMessagesDropdown(!showMessagesDropdown);
                  }}
                >
                  <View style={styles.topNavActionInner}>
                    <MessageCircle size={20} {...({ color: '#050505', fill: showMessagesDropdown ? '#e7f3ff' : 'transparent' } as any)} />
                    {totalUnreadCount > 0 && (
                      <View style={styles.badge}>
                        <Text style={styles.badgeText}>{totalUnreadCount > 99 ? '99+' : totalUnreadCount}</Text>
                      </View>
                    )}
                  </View>
                </TouchableOpacity>
                {showMessagesDropdown && (
                  <MessagesDropdown onClose={() => setShowMessagesDropdown(false)} />
                )}
              </View>

              <TouchableOpacity
                style={styles.topNavActionBtn}
                onPress={() => {
                  console.log('Notifications clicked');
                }}
              >
                <View style={styles.topNavActionInner}>
                  <Bell size={20} {...({ color: '#050505' } as any)} />
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.topNavProfile}
                onPress={() => setActiveScreen('profile' as any)}
              >
                <View style={styles.topNavAvatar}>
                  {profilePictureUrl ? (
                    // @ts-ignore
                    <img src={profilePictureUrl} alt={displayName} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  ) : (
                    <Text style={styles.topNavAvatarInitial}>{profileInitial}</Text>
                  )}
                </View>
                <View style={styles.topNavProfileTexts}>
                  <Text style={styles.topNavProfileLabel}>Profile</Text>
                  <Text style={styles.topNavProfileName}>{displayName}</Text>
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.topNavLogout}
                onPress={handleLogout}
              >
                <View style={styles.topNavLogoutInner}>
                  <LogOut size={18} {...({ color: '#ef4444' } as any)} />
                </View>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}

      {/* Main Content */}
      <View
        // @ts-ignore
        className="doctor-main-content"
        style={[
          styles.main,
          isMobile && styles.mobileMain,
          !isMobile && styles.desktopMain
        ]}>
        <ActiveComponent {...componentProps} />
      </View>

      {/* Bottom Navigation Bar - Only show on mobile and not during chat */}
      {isMobile && activeScreen !== 'call' && (
        <View style={styles.bottomNav}>
          <View style={{ width: '100%', maxWidth: 500, alignSelf: 'center', flexDirection: 'row', height: '100%' }}>
            {bottomNavItems.map((item) => {
              const Icon = item.icon;
              return (
                <TouchableOpacity
                  key={item.id}
                  style={[
                    styles.bottomNavItem,
                    activeScreen === item.id && styles.activeBottomNavItem
                  ]}
                  onPress={() => setActiveScreen(item.id as any)}
                >
                  <View style={{ position: 'relative' }}>
                    <Icon
                      size={20}
                      {...({ color: activeScreen === item.id ? '#3b82f6' : '#94a3b8' } as any)}
                      style={styles.bottomNavIcon}
                    />
                    {(item.id === 'dashboard' || item.id === 'messages') && totalUnreadCount > 0 && (
                      <View style={styles.badge}>
                        <Text style={styles.badgeText}>{totalUnreadCount > 99 ? '99+' : totalUnreadCount}</Text>
                      </View>
                    )}
                    {item.id === 'appointments' && approvedCount > 0 && (
                      <View style={styles.badge}>
                        <Text style={styles.badgeText}>{approvedCount > 99 ? '99+' : approvedCount}</Text>
                      </View>
                    )}
                  </View>
                  <Text style={[
                    styles.bottomNavLabel,
                    activeScreen === item.id && styles.activeBottomNavLabel
                  ]}>
                    {item.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

        </View>
      )}
      <style dangerouslySetInnerHTML={{
        __html: `
          .doctor-navigator-container,
          .staff-navigator-container {
            height: 100vh !important;
            width: 100vw !important;
            display: flex !important;
            flex-direction: column !important;
            overflow: hidden !important;
            background-color: #f8fafc !important;
          }
          @media (max-width: 767px) {
            .top-nav { display: none !important; }
          }
          .doctor-main-content > div,
          .staff-main-content > div {
            flex: 1 !important;
            height: 100% !important;
            min-height: 0 !important;
          }
        `
      }} />
      <FloatingChatOverlay />
      <LogoutModal 
        visible={showLogoutModal} 
        onClose={() => setShowLogoutModal(false)} 
        onConfirm={confirmLogout} 
      />
    </View>
  );
}

export default function DoctorWebNavigator() {
  return (
    <WebNavProvider>
      <NavigatorInner />
    </WebNavProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
    position: 'relative',
  },
  topNav: {
    backgroundColor: '#ffffff',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    zIndex: 1500,
    width: '100%',
    alignItems: 'center',
    flexShrink: 0,
  },
  mobileTopNav: {
    paddingVertical: 8,
    height: 54,
  },
  topNavInner: {
    flex: 1,
    maxWidth: 1165,
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  topNavHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  appTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#0f172a',
  },
  appSubtitle: {
    fontSize: 12,
    color: '#64748b',
  },
  topNavMenu: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    flex: 1,
  },
  topNavItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
    cursor: 'pointer',
  },
  activeTopNavItem: {
    backgroundColor: '#27ae60',
  },
  topNavIcon: {
    marginRight: 6,
  },
  topNavLabel: {
    fontSize: 13,
    color: '#64748b',
    fontWeight: '500',
  },
  activeTopNavLabel: {
    color: '#ffffff',
    fontWeight: '600',
  },
  topNavActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  topNavBell: {
    padding: 0,
    cursor: 'pointer',
  },
  topNavActionBtn: {
    padding: 0,
    cursor: 'pointer',
  },
  topNavActionInner: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#f0f2f5',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  topNavBellInner: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#f0f2f5',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  topNavProfile: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    backgroundColor: '#ffffff',
    cursor: 'pointer',
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 2,
  },
  topNavAvatar: {
    width: 32,
    height: 32,
    borderRadius: 999,
    overflow: 'hidden',
    backgroundColor: '#e2e8f0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  topNavAvatarInitial: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1f2937',
  },
  topNavProfileTexts: {
    flexDirection: 'column',
    alignItems: 'flex-start',
  },
  topNavProfileLabel: {
    fontSize: 10,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    color: '#94a3b8',
  },
  topNavProfileName: {
    fontSize: 13,
    fontWeight: '600',
    color: '#0f172a',
  },
  main: {
    flex: 1,
    backgroundColor: '#ffffff',
    overflow: 'hidden', // Prevent whole-page scroll
    display: 'flex',
    flexDirection: 'column',
    position: 'relative'
  },
  desktopMain: {
    paddingTop: 0,
  },
  mobileMain: {
    paddingBottom: 70, // Space for bottom nav (matches height 70)
  },
  mobileMainChat: {
    paddingBottom: 0, // Remove bottom padding when chat is active
  },
  bottomNav: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    backgroundColor: '#ffffff',
    borderTopWidth: 1,
    borderTopColor: '#e9ecef',
    paddingBottom: 8,
    paddingTop: 8,
    height: 70,
    boxShadow: '0px -2px 8px rgba(0,0,0,0.1)',
    elevation: 8,
  },
  bottomNavItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: 8,
  },
  activeBottomNavItem: {
    backgroundColor: 'transparent',
  },
  bottomNavIcon: {
    marginBottom: 2,
  },
  bottomNavLabel: {
    fontSize: 12,
    color: '#94a3b8',
    fontWeight: '600',
    textAlign: 'center',
    marginTop: 4,
  },
  activeBottomNavLabel: {
    color: '#3b82f6',
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: '#ef4444',
    borderRadius: 10,
    minWidth: 18,
    height: 18,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
    borderWidth: 2,
    borderColor: '#ffffff',
  },
  badgeText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '700',
  },
  topNavLogout: {
    padding: 0,
    cursor: 'pointer',
  },
  topNavLogoutInner: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#fff1f2',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#ef4444',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    borderWidth: 1,
    borderColor: '#fecaca',
  },
});
