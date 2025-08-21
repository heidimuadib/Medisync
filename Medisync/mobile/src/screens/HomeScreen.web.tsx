import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  useWindowDimensions,
  Alert,
  TouchableOpacity,
} from 'react-native';
import {
  Text,
  Button,
  Card,
  Surface,
  useTheme,
  Chip,
  IconButton,
  Portal,
  Modal,
  Divider,
} from 'react-native-paper';
import { useAuth } from '../context/AuthContext.web';
import { getNetworkConfig } from '../utils/networkConfig';

export default function HomeScreen() {
  const { user, logout } = useAuth();
  const theme = useTheme();
  const { width, height } = useWindowDimensions();
  const [networkConfig] = useState(getNetworkConfig());
  const [drawerVisible, setDrawerVisible] = useState(false);
  const [quickActionsModalVisible, setQuickActionsModalVisible] = useState(false);
  
  // Enhanced responsive breakpoints with Material Design standards
  const isMobile = width < 600;
  const isTablet = width >= 600 && width < 900;
  const isDesktop = width >= 900;
  const isLargeDesktop = width >= 1200;
  const isLandscape = width > height;

  const handleLogout = async () => {
    await logout();
  };

  const handleNetworkTest = async () => {
    try {
      const response = await fetch(`${networkConfig.backendUrl}/api/health`);
      if (response.ok) {
        Alert.alert('Network Test', `✅ Backend connection successful!\n\nBackend: ${networkConfig.backendUrl}\nFrontend: ${networkConfig.currentUrl}`);
      } else {
        Alert.alert('Network Test', `❌ Backend connection failed!\n\nBackend: ${networkConfig.backendUrl}\nStatus: ${response.status}`);
      }
    } catch (error: any) {
      Alert.alert('Network Test', `❌ Backend connection failed!\n\nBackend: ${networkConfig.backendUrl}\nError: ${error?.message || 'Unknown error'}\n\nMake sure the backend is running and accessible from this IP.`);
    }
  };

  // Enhanced responsive styles with more granular control
  const getResponsiveStyles = () => ({
    // Layout
    containerPadding: isMobile ? 16 : isTablet ? 24 : isLargeDesktop ? 40 : 32,
    sectionSpacing: isMobile ? 16 : isTablet ? 24 : isLargeDesktop ? 32 : 28,
    cardSpacing: isMobile ? 12 : isTablet ? 16 : 20,
    
    // Typography
    titleSize: isMobile ? 20 : isTablet ? 24 : isLargeDesktop ? 32 : 28,
    bodySize: isMobile ? 14 : isTablet ? 16 : isLargeDesktop ? 18 : 18,
    subtitleSize: isMobile ? 12 : isTablet ? 14 : 16,
    
    // Components
    cardPadding: isMobile ? 16 : isTablet ? 20 : isLargeDesktop ? 28 : 24,
    buttonHeight: isMobile ? 44 : isTablet ? 48 : 52,
    iconSize: isMobile ? 32 : isTablet ? 40 : isLargeDesktop ? 56 : 48,
    
    // Grid
    gridColumns: isMobile ? 1 : isTablet ? 2 : isLargeDesktop ? 4 : 3,
    gridGap: isMobile ? 16 : isTablet ? 20 : 24,
  });

  const styles = getResponsiveStyles();

  // ADAPTIVE DESIGN: Different UI components based on screen size
  const renderHeader = () => {
    if (isMobile) {
      // Mobile: Compact header with hamburger menu
      return (
        <Surface style={[localStyles.header, { paddingHorizontal: styles.containerPadding }]}>
          <View style={localStyles.headerContent}>
            <View style={localStyles.headerLeft}>
              <IconButton
                icon="menu"
                size={24}
                onPress={() => setDrawerVisible(true)}
                style={localStyles.menuButton}
              />
              <Text
                variant="headlineSmall"
                style={[
                  localStyles.welcomeText,
                  { fontSize: styles.bodySize, fontWeight: '600' }
                ]}
              >
                Welcome back, {user?.email}!
              </Text>
            </View>
            <Button
              mode="contained"
              onPress={handleLogout}
              style={[
                localStyles.logoutButton,
                { height: styles.buttonHeight }
              ]}
              buttonColor="#e74c3c"
              textColor="#ffffff"
              compact
            >
              Logout
            </Button>
          </View>
        </Surface>
      );
    }

    // Desktop/Tablet: Full header with network status
  return (
      <Surface style={[localStyles.header, { paddingHorizontal: styles.containerPadding }]}>
        <View style={localStyles.headerContent}>
          <View style={localStyles.headerLeft}>
            <Text
              variant="headlineSmall"
              style={[
                localStyles.welcomeText,
                { fontSize: styles.bodySize, fontWeight: '600' }
              ]}
            >
              Welcome back, {user?.email}!
            </Text>
            {/* Network Status Indicator - Only show on larger screens */}
            <View style={localStyles.networkStatus}>
              <Chip
                mode="outlined"
                textStyle={{ fontSize: 10 }}
                style={[
                  localStyles.networkChip,
                  { 
                    borderColor: networkConfig.isExternalAccess ? '#f39c12' : '#27ae60',
                    backgroundColor: networkConfig.isExternalAccess ? '#fef9e7' : '#e8f5e8'
                  }
                ]}
              >
                {networkConfig.isExternalAccess ? '🌐 External IP' : '🏠 Localhost'}
              </Chip>
              <Button
                mode="text"
                onPress={handleNetworkTest}
                style={localStyles.testButton}
                textColor="#3498db"
                compact
              >
                Test Connection
              </Button>
            </View>
          </View>
          <Button
            mode="contained"
            onPress={handleLogout}
            style={[
              localStyles.logoutButton,
              { height: styles.buttonHeight }
            ]}
            buttonColor="#e74c3c"
            textColor="#ffffff"
          >
            Logout
          </Button>
      </View>
      </Surface>
    );
  };

  // ADAPTIVE DESIGN: Different quick actions layout
  const renderQuickActions = () => {
    const actions = [
      { icon: '🏥', title: 'Book Appointment', subtitle: 'Schedule with a doctor', action: () => {} },
      { icon: '💬', title: 'Chat Support', subtitle: 'Get help instantly', action: () => {} },
      { icon: '📋', title: 'View Records', subtitle: 'Check your medical history', action: () => {} },
      { icon: '🔔', title: 'Notifications', subtitle: 'Manage your alerts', action: () => {} },
    ];

    if (isMobile) {
      // Mobile: Vertical list with larger touch targets
      return (
        <View style={[localStyles.section, { marginBottom: styles.sectionSpacing }]}>
          <Text
            variant="headlineMedium"
            style={[
              localStyles.sectionTitle,
              { fontSize: styles.titleSize, marginBottom: styles.sectionSpacing / 2 }
            ]}
          >
            Quick Actions
          </Text>
          <View style={localStyles.mobileActionsList}>
            {actions.map((action, index) => (
              <Card
                key={index}
                style={[
                  localStyles.mobileActionCard,
                  { marginBottom: 12, padding: styles.cardPadding }
                ]}
                onPress={action.action}
              >
                <Card.Content style={localStyles.mobileActionContent}>
                  <Text style={[localStyles.actionIcon, { fontSize: styles.iconSize }]}>
                    {action.icon}
                  </Text>
                  <View style={localStyles.mobileActionText}>
                    <Text
                      variant="titleMedium"
                      style={[
                        localStyles.actionTitle,
                        { fontSize: styles.bodySize, marginBottom: 4 }
                      ]}
                    >
                      {action.title}
                    </Text>
                    <Text
                      variant="bodySmall"
                      style={[
                        localStyles.actionSubtitle,
                        { fontSize: styles.subtitleSize }
                      ]}
                    >
                      {action.subtitle}
                    </Text>
                  </View>
                </Card.Content>
              </Card>
            ))}
          </View>
        </View>
      );
    }

    // Desktop/Tablet: Grid layout
    return (
      <View style={[localStyles.section, { marginBottom: styles.sectionSpacing }]}>
        <Text
          variant="headlineMedium"
          style={[
            localStyles.sectionTitle,
            { fontSize: styles.titleSize, marginBottom: styles.sectionSpacing / 2 }
          ]}
        >
          Quick Actions
        </Text>
        <View style={[
          localStyles.quickActionsGrid,
          { 
            flexDirection: 'row',
            flexWrap: 'wrap',
            gap: styles.gridGap
          }
        ]}>
          {actions.map((action, index) => (
            <Card
              key={index}
              style={[
                localStyles.actionCard,
                { padding: styles.cardPadding }
              ]}
              onPress={action.action}
            >
              <Card.Content style={localStyles.actionCardContent}>
                <Text style={[localStyles.actionIcon, { fontSize: styles.iconSize }]}>
                  {action.icon}
                </Text>
                <Text
                  variant="titleMedium"
                  style={[
                    localStyles.actionTitle,
                    { fontSize: styles.bodySize, marginBottom: 8 }
                  ]}
                >
                  {action.title}
                </Text>
                <Text
                  variant="bodySmall"
                  style={[
                    localStyles.actionSubtitle,
                    { fontSize: styles.subtitleSize }
                  ]}
                >
                  {action.subtitle}
                </Text>
              </Card.Content>
            </Card>
          ))}
          </View>
        </View>
    );
  };

  // ADAPTIVE DESIGN: Different content layout for mobile vs desktop
  const renderContent = () => {
    if (isMobile) {
      // Mobile: Stacked layout with full-width cards
      return (
        <View style={[localStyles.content, { padding: styles.containerPadding }]}>
          {/* Network Info Card - Simplified for mobile */}
          <Card style={localStyles.networkInfoCard}>
            <Card.Content style={{ padding: styles.cardPadding }}>
              <Text
                variant="titleMedium"
                style={[
                  localStyles.networkInfoTitle,
                  { fontSize: styles.bodySize, marginBottom: 12 }
                ]}
              >
                Network Status
              </Text>
              <View style={localStyles.mobileNetworkInfo}>
                <Text style={[localStyles.networkInfoValue, { fontSize: styles.bodySize - 1 }]}>
                  {networkConfig.isExternalAccess ? '🌐 External Network' : '🏠 Local Development'}
                </Text>
                <Button
                  mode="outlined"
                  onPress={handleNetworkTest}
                  style={localStyles.mobileTestButton}
                  compact
                >
                  Test Connection
                </Button>
              </View>
            </Card.Content>
          </Card>

          {renderQuickActions()}

          {/* Recent Activity - Simplified for mobile */}
          <View style={[localStyles.section, { marginBottom: styles.sectionSpacing }]}>
            <Text
              variant="headlineMedium"
              style={[
                localStyles.sectionTitle,
                { fontSize: styles.titleSize, marginBottom: styles.sectionSpacing / 2 }
              ]}
            >
              Recent Activity
            </Text>
            <Card style={localStyles.infoCard}>
              <Card.Content style={{ padding: styles.cardPadding }}>
                <Text
                  variant="titleMedium"
                  style={[
                    localStyles.cardTitle,
                    { fontSize: styles.bodySize, marginBottom: 8 }
                  ]}
                >
                  Appointment Confirmed
                </Text>
                <Text
                  variant="bodySmall"
                  style={[
                    localStyles.cardSubtitle,
                    { fontSize: styles.subtitleSize, marginBottom: 12 }
                  ]}
                >
                  2 hours ago
                </Text>
                <Text
                  variant="bodyMedium"
                  style={[
                    localStyles.cardContent,
                    { fontSize: styles.bodySize - 1 }
                  ]}
                >
              Your appointment with Dr. Smith has been confirmed for tomorrow at 2:00 PM
            </Text>
              </Card.Content>
            </Card>
          </View>
        </View>
      );
    }

    // Desktop/Tablet: Full layout with all features
    return (
      <View style={[localStyles.content, { padding: styles.containerPadding }]}>
        {/* Network Info Card */}
        <Card style={localStyles.networkInfoCard}>
          <Card.Content style={{ padding: styles.cardPadding }}>
            <Text
              variant="titleMedium"
              style={[
                localStyles.networkInfoTitle,
                { fontSize: styles.bodySize, marginBottom: 12 }
              ]}
            >
              Network Configuration
            </Text>
            <View style={localStyles.networkInfoGrid}>
              <View style={localStyles.networkInfoItem}>
                <Text style={[localStyles.networkInfoLabel, { fontSize: styles.subtitleSize }]}>
                  Frontend URL:
                </Text>
                <Text style={[localStyles.networkInfoValue, { fontSize: styles.bodySize - 1 }]}>
                  {networkConfig.currentUrl}
                </Text>
              </View>
              <View style={localStyles.networkInfoItem}>
                <Text style={[localStyles.networkInfoLabel, { fontSize: styles.subtitleSize }]}>
                  Backend URL:
                </Text>
                <Text style={[localStyles.networkInfoValue, { fontSize: styles.bodySize - 1 }]}>
                  {networkConfig.backendUrl}
                </Text>
              </View>
              <View style={localStyles.networkInfoItem}>
                <Text style={[localStyles.networkInfoLabel, { fontSize: styles.subtitleSize }]}>
                  Access Type:
                </Text>
                <Text style={[localStyles.networkInfoValue, { fontSize: styles.bodySize - 1 }]}>
                  {networkConfig.isExternalAccess ? 'External Network' : 'Local Development'}
            </Text>
          </View>
        </View>
            <Text style={[localStyles.networkInfoNote, { fontSize: styles.subtitleSize, marginTop: 12 }]}>
              💡 To access from other devices, make sure your backend is configured to accept connections from all network interfaces (0.0.0.0) and your firewall allows port 3001.
            </Text>
          </Card.Content>
        </Card>

        {renderQuickActions()}

        {/* Recent Activity Section */}
        <View style={[localStyles.section, { marginBottom: styles.sectionSpacing }]}>
          <Text
            variant="headlineMedium"
            style={[
              localStyles.sectionTitle,
              { fontSize: styles.titleSize, marginBottom: styles.sectionSpacing / 2 }
            ]}
          >
            Recent Activity
          </Text>
          <Card style={localStyles.infoCard}>
            <Card.Content style={{ padding: styles.cardPadding }}>
              <Text
                variant="titleMedium"
                style={[
                  localStyles.cardTitle,
                  { fontSize: styles.bodySize, marginBottom: 8 }
                ]}
              >
                Appointment Confirmed
              </Text>
              <Text
                variant="bodySmall"
                style={[
                  localStyles.cardSubtitle,
                  { fontSize: styles.subtitleSize, marginBottom: 12 }
                ]}
              >
                2 hours ago
              </Text>
              <Text
                variant="bodyMedium"
                style={[
                  localStyles.cardContent,
                  { fontSize: styles.bodySize - 1, lineHeight: styles.bodySize + 4 }
                ]}
              >
                Your appointment with Dr. Smith has been confirmed for tomorrow at 2:00 PM
              </Text>
            </Card.Content>
          </Card>
        </View>

        {/* Health Tips Section - Only show on larger screens */}
        <View style={[localStyles.section, { marginBottom: styles.sectionSpacing }]}>
          <Text
            variant="headlineMedium"
            style={[
              localStyles.sectionTitle,
              { fontSize: styles.titleSize, marginBottom: styles.sectionSpacing / 2 }
            ]}
          >
            Health Tips
          </Text>
          <Card style={[localStyles.infoCard, localStyles.tipCard]}>
            <Card.Content style={{ padding: styles.cardPadding }}>
              <Text
                variant="titleMedium"
                style={[
                  localStyles.tipTitle,
                  { fontSize: styles.bodySize, marginBottom: 8 }
                ]}
              >
                Stay Hydrated
              </Text>
              <Text
                variant="bodyMedium"
                style={[
                  localStyles.tipContent,
                  { fontSize: styles.bodySize - 1, lineHeight: styles.bodySize + 4 }
                ]}
              >
                Drinking 8 glasses of water daily helps maintain good health and energy levels.
              </Text>
            </Card.Content>
          </Card>
        </View>
      </View>
    );
  };

  return (
    <View style={[localStyles.container, { backgroundColor: '#f8f9fa' }]}>
      {renderHeader()}
      {renderContent()}

      {/* Mobile Drawer */}
      <Portal>
        <Modal
          visible={drawerVisible}
          onDismiss={() => setDrawerVisible(false)}
          contentContainerStyle={localStyles.mobileDrawer}
        >
          <Surface style={localStyles.drawerContent}>
            <View style={localStyles.drawerHeader}>
              <Text variant="titleMedium" style={localStyles.drawerTitle}>
                {user?.email || 'User'}
              </Text>
              <IconButton
                icon="close"
                size={24}
                onPress={() => setDrawerVisible(false)}
              />
            </View>
            <Divider />
            <View style={localStyles.drawerItems}>
              <TouchableOpacity style={localStyles.drawerItem} onPress={() => setDrawerVisible(false)}>
                <IconButton icon="home" size={20} />
                <Text style={localStyles.drawerItemText}>Dashboard</Text>
              </TouchableOpacity>
              <TouchableOpacity style={localStyles.drawerItem} onPress={() => setDrawerVisible(false)}>
                <IconButton icon="calendar" size={20} />
                <Text style={localStyles.drawerItemText}>Appointments</Text>
              </TouchableOpacity>
              <TouchableOpacity style={localStyles.drawerItem} onPress={() => setDrawerVisible(false)}>
                <IconButton icon="message" size={20} />
                <Text style={localStyles.drawerItemText}>Messages</Text>
              </TouchableOpacity>
              <TouchableOpacity style={localStyles.drawerItem} onPress={() => setDrawerVisible(false)}>
                <IconButton icon="cog" size={20} />
                <Text style={localStyles.drawerItemText}>Settings</Text>
              </TouchableOpacity>
            </View>
            <Divider />
            <TouchableOpacity 
              style={localStyles.drawerItem} 
              onPress={() => {
                setDrawerVisible(false);
                handleLogout();
              }}
            >
              <IconButton icon="logout" size={20} />
              <Text style={localStyles.drawerItemText}>Logout</Text>
            </TouchableOpacity>
          </Surface>
        </Modal>
      </Portal>
    </View>
  );
}

const localStyles = StyleSheet.create({
  container: {
    flex: 1,
    minHeight: '100%',
  },
  header: {
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e1e8ed',
    paddingVertical: 16,
    elevation: 2,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    maxWidth: 1200,
    alignSelf: 'center',
    width: '100%',
  },
  headerLeft: {
    flex: 1,
  },
  welcomeText: {
    color: '#2c3e50',
    marginBottom: 8,
  },
  networkStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  networkChip: {
    height: 24,
  },
  testButton: {
    height: 24,
    marginLeft: 8,
  },
  logoutButton: {
    borderRadius: 8,
  },
  content: {
    flex: 1,
    maxWidth: 1200,
    alignSelf: 'center',
    width: '100%',
  },
  networkInfoCard: {
    backgroundColor: '#f8f9fa',
    borderLeftWidth: 4,
    borderLeftColor: '#3498db',
    marginBottom: 24,
  },
  networkInfoTitle: {
    fontWeight: '600',
    color: '#2c3e50',
  },
  networkInfoGrid: {
    gap: 12,
  },
  networkInfoItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  networkInfoLabel: {
    color: '#7f8c8d',
    fontWeight: '500',
  },
  networkInfoValue: {
    color: '#2c3e50',
    fontWeight: '600',
    fontFamily: 'monospace',
  },
  networkInfoNote: {
    color: '#7f8c8d',
    fontStyle: 'italic',
    lineHeight: 18,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontWeight: 'bold',
    color: '#2c3e50',
  },
  quickActions: {
    justifyContent: 'space-between',
  },
  actionCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    elevation: 2,
    cursor: 'pointer',
  },
  actionCardContent: {
    alignItems: 'center',
    textAlign: 'center',
  },
  actionIcon: {
    marginBottom: 12,
  },
  actionTitle: {
    fontWeight: '600',
    color: '#2c3e50',
    textAlign: 'center',
  },
  actionSubtitle: {
    color: '#7f8c8d',
    textAlign: 'center',
  },
  infoCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    elevation: 2,
  },
  cardTitle: {
    fontWeight: '600',
    color: '#2c3e50',
  },
  cardSubtitle: {
    color: '#7f8c8d',
  },
  cardContent: {
    color: '#34495e',
  },
  tipCard: {
    backgroundColor: '#e8f5e8',
    borderLeftWidth: 4,
    borderLeftColor: '#27ae60',
  },
  tipTitle: {
    fontWeight: '600',
    color: '#27ae60',
  },
  tipContent: {
    color: '#2c3e50',
  },
  // New styles for mobile drawer
  mobileDrawer: {
    width: '80%',
    maxWidth: 340,
  },
  menuButton: {
    marginRight: 12,
  },
  mobileActionsList: {
    gap: 12,
  },
  mobileActionCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    elevation: 2,
    cursor: 'pointer',
  },
  mobileActionContent: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
  },
  mobileActionText: {
    marginLeft: 12,
  },
  mobileNetworkInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
  },
  mobileTestButton: {
    marginLeft: 12,
  },
     quickActionsGrid: {
     flexDirection: 'row',
     flexWrap: 'wrap',
   },
   // Drawer styles
   drawerContent: {
     backgroundColor: '#ffffff',
     borderRadius: 12,
     padding: 20,
     margin: 20,
     maxHeight: '80%',
   },
   drawerHeader: {
     flexDirection: 'row',
     justifyContent: 'space-between',
     alignItems: 'center',
     marginBottom: 16,
   },
   drawerTitle: {
     fontWeight: '600',
     color: '#2c3e50',
   },
   drawerItems: {
     marginBottom: 16,
   },
   drawerItem: {
     flexDirection: 'row',
     alignItems: 'center',
     paddingVertical: 12,
     paddingHorizontal: 8,
     borderRadius: 8,
   },
   drawerItemText: {
     marginLeft: 12,
     fontSize: 16,
    color: '#2c3e50',
  },
});
