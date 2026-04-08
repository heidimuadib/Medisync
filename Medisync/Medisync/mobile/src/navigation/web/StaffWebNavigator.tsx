import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, useWindowDimensions } from 'react-native';
import { Ticket, Calendar, MessageCircle, Users, User, LogOut, Phone, Bell } from 'lucide-react-native';
import { LucideIcon } from 'lucide-react-native';
import { WebNavProvider, useWebNav } from './WebNavContext';
import { useAuth } from '../../context/AuthContext.web';
import { StaffAppointmentScreen } from '../../screens/STAFF/appointment';
// Removed standalone messages screen
import { StaffProfileScreen, StaffChangePasswordScreen, StaffPersonalInformationScreen } from '../../screens/STAFF/profile';
import { StaffQueueScreen } from '../../screens/STAFF/queueing';
import PatientListScreen from '../../screens/doctorscreen/patientstab/PatientListScreen';
import StaffCallScreen from '../../screens/STAFF/calls/CallScreen';
import StaffMessagesScreen from '../../screens/STAFF/messages/MessagesScreen';
import { usePendingAppointments } from '../../screens/shared_appointments/hooks/useAppointments';
import MessagesDropdown from './components/MessagesDropdown';
import FloatingChatOverlay from './components/FloatingChatOverlay';
import { useChatContext } from '../../context/ChatContext';
import LogoutModal from '../../components/LogoutModal';

interface MenuItem {
  id: string;
  label: string;
  icon: LucideIcon;
  component: React.ComponentType<any>;
}

const allMenuItems: MenuItem[] = [
  { id: 'queue', label: 'Queue', icon: Ticket, component: StaffQueueScreen },
  { id: 'appointments', label: 'Appointments', icon: Calendar, component: StaffAppointmentScreen },
  { id: 'patients', label: 'Patients', icon: Users, component: PatientListScreen },
  { id: 'messages', label: 'Messages', icon: MessageCircle, component: StaffMessagesScreen },
  { id: 'profile', label: 'Profile', icon: User, component: StaffProfileScreen },
];

function NavigatorInner() {
  const { width } = useWindowDimensions();
  const isMobile = width < 768;
   const { activeScreen, setActiveScreen, callParams, setCallParams } = useWebNav();
  const { user, logout } = useAuth();
  const [showMessagesDropdown, setShowMessagesDropdown] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const { totalUnreadCount } = useChatContext();

  const { appointments: pendingAppointments } = usePendingAppointments();
  const pendingCount = pendingAppointments?.length ?? 0;

  const handleNavigateToCall = (targetId: string, targetName: string) => {
    setCallParams({ targetId, targetName });
    setActiveScreen('call');
  };

  const handleEndCall = () => {
    setActiveScreen('queue');
    setCallParams(null);
  };

  let ActiveComponent = (allMenuItems.find(item => item.id === activeScreen)?.component || StaffQueueScreen);
  let componentProps: any = {};

  if (activeScreen === 'profile-info') {
    ActiveComponent = StaffPersonalInformationScreen;
  } else if (activeScreen === 'security') {
    ActiveComponent = StaffChangePasswordScreen;
  }

  if (activeScreen === 'messages') {
    componentProps = {
      ...componentProps,
      onNavigateToCall: handleNavigateToCall
    };
  }

  if (activeScreen === 'call' && callParams) {
    const handleEndCall = () => {
      setActiveScreen('queue' as any);
      setCallParams(null);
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
  }

  // Listen for custom event to open dropdown
  React.useEffect(() => {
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
      className="staff-navigator-container"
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
              {allMenuItems.filter(item => isMobile || item.id !== 'messages').map((item) => {
                const Icon = item.icon;
                const showBadge = item.id === 'appointments' && pendingCount > 0;
                return (
                  <TouchableOpacity
                    key={item.id}
                    style={[
                      styles.topNavItem,
                      activeScreen === item.id && styles.activeTopNavItem
                    ]}
                    onPress={() => setActiveScreen(item.id as any)}
                  >
                    <View style={{ position: 'relative', marginRight: 6 }}>
                      <Icon
                        size={14}
                        {...({ color: activeScreen === item.id ? '#2563eb' : '#64748b' } as any)}
                        style={styles.topNavIcon}
                      />
                      {showBadge && (
                        <View
                          style={{
                            position: 'absolute',
                            top: -6,
                            right: -8,
                            minWidth: 14,
                            height: 14,
                            borderRadius: 7,
                            backgroundColor: '#EF4444',
                            alignItems: 'center',
                            justifyContent: 'center',
                            paddingHorizontal: 2,
                          }}
                        >
                          <Text
                            style={{
                              color: '#FFFFFF',
                              fontSize: 9,
                              fontWeight: '700',
                            }}
                            numberOfLines={1}
                          >
                            {pendingCount > 99 ? '99+' : String(pendingCount)}
                          </Text>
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

            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={{ position: 'relative' }}>
                <TouchableOpacity
                  style={styles.topNavActionBtn}
                  onPress={() => setShowMessagesDropdown(!showMessagesDropdown)}
                >
                  <View style={styles.topNavActionInner}>
                    <MessageCircle size={20} {...({ color: '#050505' } as any)} />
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

              <TouchableOpacity style={styles.topNavActionBtn} onPress={() => console.log('Bell clicked')}>
                <View style={styles.topNavActionInner}>
                  <Bell size={20} {...({ color: '#050505' } as any)} />
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.logoutButton}
                onPress={handleLogout}
              >
                <LogOut size={14} {...({ color: '#ef4444' } as any)} style={styles.logoutIcon} />
                <Text style={styles.logoutText}>Logout</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}

      {/* Main Content */}
      <View
        // @ts-ignore
        className="staff-main-content"
        style={[
          styles.main,
          isMobile && styles.mobileMain,
          !isMobile && styles.desktopMain
        ]}>
        {activeScreen === 'call' && callParams ? (
          <StaffCallScreen
            {...componentProps}
          />
        ) : (
          <ActiveComponent {...componentProps} />
        )}
      </View>

      <style dangerouslySetInnerHTML={{
        __html: `
          .staff-navigator-container {
            height: 100vh !important;
            width: 100vw !important;
            display: flex !important;
            flex-direction: column !important;
            overflow: hidden !important;
          }
          @media (max-width: 767px) {
            .top-nav { display: none !important; }
          }
          .staff-main-content > div {
            flex: 1 !important;
            height: 100% !important;
            min-height: 0 !important;
          }
        `
      }} />
      <FloatingChatOverlay />

      {/* Bottom Navigation Bar - Only show on mobile */}
      {isMobile && activeScreen !== 'call' && (
        <View style={styles.bottomNav}>
          <View style={{ width: '100%', maxWidth: 500, alignSelf: 'center', flexDirection: 'row', height: '100%' }}>
            {allMenuItems.map((item) => {
              const Icon = item.icon;
              const showBadge = item.id === 'appointments' && pendingCount > 0;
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
                      {...({ color: activeScreen === item.id ? '#f59e0b' : '#64748b' } as any)}
                      style={styles.bottomNavIcon}
                    />
                    {showBadge && (
                      <View
                        style={{
                          position: 'absolute',
                          top: -4,
                          right: -10,
                          minWidth: 16,
                          height: 16,
                          borderRadius: 8,
                          backgroundColor: '#EF4444',
                          alignItems: 'center',
                          justifyContent: 'center',
                          paddingHorizontal: 3,
                        }}
                      >
                        <Text
                          style={{
                            color: '#FFFFFF',
                            fontSize: 10,
                            fontWeight: '700',
                          }}
                          numberOfLines={1}
                        >
                          {pendingCount > 99 ? '99+' : String(pendingCount)}
                        </Text>
                      </View>
                    )}
                    {(item.id === 'queue' || item.id === 'messages') && totalUnreadCount > 0 && (
                      <View style={styles.badge}>
                        <Text style={styles.badgeText}>{totalUnreadCount > 99 ? '99+' : totalUnreadCount}</Text>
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
      <LogoutModal 
        visible={showLogoutModal} 
        onClose={() => setShowLogoutModal(false)} 
        onConfirm={confirmLogout} 
      />
    </View>
  );
}

export default function StaffWebNavigator() {
  return <NavigatorInner />;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  topNav: {
    backgroundColor: '#ffffff',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
    zIndex: 1500,
    width: '100%',
    alignItems: 'center',
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 8,
    elevation: 4,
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
    backgroundColor: '#eff6ff',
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
    color: '#1d4ed8',
    fontWeight: '600',
  },
  topNavActions: {
    flexDirection: 'row',
    alignItems: 'center',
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
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.3)',
  },
  logoutIcon: {
    marginRight: 6,
  },
  logoutText: {
    fontSize: 13,
    color: '#ef4444',
    fontWeight: '500',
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
  bottomNav: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    backgroundColor: '#ffffff',
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
    paddingBottom: 8,
    paddingTop: 8,
    height: 70,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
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
    color: '#64748b',
    fontWeight: '600',
    textAlign: 'center',
    marginTop: 4,
  },
  activeBottomNavLabel: {
    color: '#f59e0b',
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
});