import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Modal,
  Platform,
  Switch,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';

// Safe gradient wrapper
let LinearGradientComponent: React.ComponentType<any> | null = null;
try {
  LinearGradientComponent = require('expo-linear-gradient').LinearGradient;
} catch (e) {
  LinearGradientComponent = null;
}

const SafeGradient = ({ colors, style, children, ...props }: any) => {
  if (Platform.OS === 'web' && LinearGradientComponent) {
    return (
      <LinearGradientComponent colors={colors} style={style} {...props}>
        {children}
      </LinearGradientComponent>
    );
  }
  return (
    <View style={[style, { backgroundColor: colors[0] || '#6366f1' }]}>
      {children}
    </View>
  );
};

// Setting Row Component
const SettingRow = ({ 
  icon, 
  iconBgColor, 
  iconColor, 
  title, 
  subtitle, 
  onPress, 
  rightElement,
  showChevron = true,
}: {
  icon: string;
  iconBgColor: string;
  iconColor: string;
  title: string;
  subtitle?: string;
  onPress?: () => void;
  rightElement?: React.ReactNode;
  showChevron?: boolean;
}) => (
  <TouchableOpacity 
    style={styles.settingRow} 
    onPress={onPress}
    activeOpacity={onPress ? 0.7 : 1}
    disabled={!onPress && !rightElement}
  >
    <View style={[styles.settingIcon, { backgroundColor: iconBgColor }]}>
      <Ionicons name={icon as any} size={18} color={iconColor} />
    </View>
    <View style={styles.settingContent}>
      <Text style={styles.settingTitle}>{title}</Text>
      {subtitle && <Text style={styles.settingSubtitle}>{subtitle}</Text>}
    </View>
    {rightElement || (showChevron && onPress && <Ionicons name="chevron-forward" size={20} color="#94a3b8" />)}
  </TouchableOpacity>
);

// Section Component
const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <View style={styles.section}>
    <Text style={styles.sectionTitle}>{title}</Text>
    <View style={styles.sectionCard}>
      {children}
    </View>
  </View>
);

// Language Options
const languages = [
  { code: 'en', label: 'English', flag: '🇺🇸' },
  { code: 'tl', label: 'Tagalog', flag: '🇵🇭' },
  { code: 'ceb', label: 'Cebuano', flag: '🇵🇭' },
  { code: 'ilo', label: 'Ilocano', flag: '🇵🇭' },
  { code: 'es', label: 'Español', flag: '🇪🇸' },
];

// Theme Options
const themes = [
  { id: 'light', label: 'Light', icon: 'sunny-outline', color: '#f59e0b' },
  { id: 'dark', label: 'Dark', icon: 'moon-outline', color: '#6366f1' },
  { id: 'system', label: 'System', icon: 'phone-portrait-outline', color: '#64748b' },
];

export default function PreferencesScreen() {
  const navigation = useNavigation();
  
  // Notification States
  const [pushEnabled, setPushEnabled] = useState(true);
  const [smsEnabled, setSmsEnabled] = useState(true);
  const [emailEnabled, setEmailEnabled] = useState(true);
  const [appointmentReminders, setAppointmentReminders] = useState(true);
  const [promotionalAlerts, setPromotionalAlerts] = useState(false);
  
  // Display States
  const [selectedTheme, setSelectedTheme] = useState('light');
  const [selectedLanguage, setSelectedLanguage] = useState('en');
  
  // Sound & Haptics
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [hapticEnabled, setHapticEnabled] = useState(true);
  
  // Accessibility
  const [largeText, setLargeText] = useState(false);
  const [highContrast, setHighContrast] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);
  
  // Modals
  const [languageModalVisible, setLanguageModalVisible] = useState(false);
  const [themeModalVisible, setThemeModalVisible] = useState(false);

  const getCurrentLanguage = () => languages.find(l => l.code === selectedLanguage) || languages[0];
  const getCurrentTheme = () => themes.find(t => t.id === selectedTheme) || themes[0];

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <StatusBar barStyle="light-content" backgroundColor="#6366f1" />
      
      {/* Header */}
      <SafeGradient
        colors={['#4f46e5', '#6366f1', '#818cf8']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.headerGradient}
      >
        <View style={styles.headerBar}>
          <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
            <Ionicons name="arrow-back" size={22} color="#fff" />
          </TouchableOpacity>
          <View style={styles.headerTitleWrap}>
            <Text style={styles.headerTitle}>Preferences</Text>
            <Text style={styles.headerSubtitle}>Customize your experience</Text>
          </View>
          <View style={styles.headerIconWrap}>
            <Ionicons name="settings" size={24} color="rgba(255,255,255,0.9)" />
          </View>
        </View>
      </SafeGradient>

      <ScrollView style={styles.container} showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        
        {/* Quick Settings Card */}
        <View style={styles.quickSettingsCard}>
          <Text style={styles.quickSettingsTitle}>Quick Settings</Text>
          <View style={styles.quickSettingsGrid}>
            <TouchableOpacity 
              style={[styles.quickSettingItem, pushEnabled && styles.quickSettingActive]}
              onPress={() => setPushEnabled(!pushEnabled)}
            >
              <View style={[styles.quickSettingIcon, { backgroundColor: pushEnabled ? '#FEF3C7' : '#f1f5f9' }]}>
                <Ionicons name="notifications" size={20} color={pushEnabled ? '#f59e0b' : '#94a3b8'} />
              </View>
              <Text style={[styles.quickSettingLabel, pushEnabled && styles.quickSettingLabelActive]}>Notifications</Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={[styles.quickSettingItem, soundEnabled && styles.quickSettingActive]}
              onPress={() => setSoundEnabled(!soundEnabled)}
            >
              <View style={[styles.quickSettingIcon, { backgroundColor: soundEnabled ? '#DBEAFE' : '#f1f5f9' }]}>
                <Ionicons name={soundEnabled ? 'volume-high' : 'volume-mute'} size={20} color={soundEnabled ? '#3b82f6' : '#94a3b8'} />
              </View>
              <Text style={[styles.quickSettingLabel, soundEnabled && styles.quickSettingLabelActive]}>Sound</Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={[styles.quickSettingItem, selectedTheme === 'dark' && styles.quickSettingActive]}
              onPress={() => setThemeModalVisible(true)}
            >
              <View style={[styles.quickSettingIcon, { backgroundColor: selectedTheme === 'dark' ? '#E0E7FF' : '#f1f5f9' }]}>
                <Ionicons name={selectedTheme === 'dark' ? 'moon' : 'sunny'} size={20} color={selectedTheme === 'dark' ? '#6366f1' : '#94a3b8'} />
              </View>
              <Text style={[styles.quickSettingLabel, selectedTheme === 'dark' && styles.quickSettingLabelActive]}>
                {selectedTheme === 'dark' ? 'Dark' : 'Light'}
              </Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={styles.quickSettingItem}
              onPress={() => setLanguageModalVisible(true)}
            >
              <View style={[styles.quickSettingIcon, { backgroundColor: '#D1FAE5' }]}>
                <Text style={styles.flagEmoji}>{getCurrentLanguage().flag}</Text>
              </View>
              <Text style={styles.quickSettingLabel}>{getCurrentLanguage().label.slice(0, 3)}</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Notifications Section */}
        <Section title="Notifications">
          <SettingRow
            icon="notifications-outline"
            iconBgColor="#FEF3C7"
            iconColor="#f59e0b"
            title="Push Notifications"
            subtitle="Receive alerts on your device"
            rightElement={
              <Switch
                value={pushEnabled}
                onValueChange={setPushEnabled}
                trackColor={{ false: '#e2e8f0', true: '#fde68a' }}
                thumbColor={pushEnabled ? '#f59e0b' : '#f4f4f5'}
              />
            }
            showChevron={false}
          />
          <SettingRow
            icon="chatbubble-outline"
            iconBgColor="#D1FAE5"
            iconColor="#059669"
            title="SMS Notifications"
            subtitle="Text message alerts"
            rightElement={
              <Switch
                value={smsEnabled}
                onValueChange={setSmsEnabled}
                trackColor={{ false: '#e2e8f0', true: '#bbf7d0' }}
                thumbColor={smsEnabled ? '#059669' : '#f4f4f5'}
              />
            }
            showChevron={false}
          />
          <SettingRow
            icon="mail-outline"
            iconBgColor="#DBEAFE"
            iconColor="#3b82f6"
            title="Email Notifications"
            subtitle="Updates to your inbox"
            rightElement={
              <Switch
                value={emailEnabled}
                onValueChange={setEmailEnabled}
                trackColor={{ false: '#e2e8f0', true: '#bfdbfe' }}
                thumbColor={emailEnabled ? '#3b82f6' : '#f4f4f5'}
              />
            }
            showChevron={false}
          />
          <SettingRow
            icon="calendar-outline"
            iconBgColor="#FCE7F3"
            iconColor="#db2777"
            title="Appointment Reminders"
            subtitle="Never miss an appointment"
            rightElement={
              <Switch
                value={appointmentReminders}
                onValueChange={setAppointmentReminders}
                trackColor={{ false: '#e2e8f0', true: '#fbcfe8' }}
                thumbColor={appointmentReminders ? '#db2777' : '#f4f4f5'}
              />
            }
            showChevron={false}
          />
          <SettingRow
            icon="megaphone-outline"
            iconBgColor="#F3E8FF"
            iconColor="#9333ea"
            title="Promotional Updates"
            subtitle="Offers & health tips"
            rightElement={
              <Switch
                value={promotionalAlerts}
                onValueChange={setPromotionalAlerts}
                trackColor={{ false: '#e2e8f0', true: '#e9d5ff' }}
                thumbColor={promotionalAlerts ? '#9333ea' : '#f4f4f5'}
              />
            }
            showChevron={false}
          />
        </Section>

        {/* Display Section */}
        <Section title="Display">
          <SettingRow
            icon={getCurrentTheme().icon as any}
            iconBgColor="#E0E7FF"
            iconColor="#6366f1"
            title="Theme"
            subtitle={getCurrentTheme().label}
            onPress={() => setThemeModalVisible(true)}
          />
          <SettingRow
            icon="language-outline"
            iconBgColor="#D1FAE5"
            iconColor="#059669"
            title="Language"
            subtitle={getCurrentLanguage().label}
            onPress={() => setLanguageModalVisible(true)}
            rightElement={
              <View style={styles.languagePreview}>
                <Text style={styles.flagEmoji}>{getCurrentLanguage().flag}</Text>
                <Ionicons name="chevron-forward" size={20} color="#94a3b8" />
              </View>
            }
            showChevron={false}
          />
        </Section>

        {/* Sound & Haptics Section */}
        <Section title="Sound & Haptics">
          <SettingRow
            icon="volume-high-outline"
            iconBgColor="#DBEAFE"
            iconColor="#3b82f6"
            title="Sound Effects"
            subtitle="Play sounds for actions"
            rightElement={
              <Switch
                value={soundEnabled}
                onValueChange={setSoundEnabled}
                trackColor={{ false: '#e2e8f0', true: '#bfdbfe' }}
                thumbColor={soundEnabled ? '#3b82f6' : '#f4f4f5'}
              />
            }
            showChevron={false}
          />
          <SettingRow
            icon="phone-portrait-outline"
            iconBgColor="#FCE7F3"
            iconColor="#db2777"
            title="Haptic Feedback"
            subtitle="Vibrations for interactions"
            rightElement={
              <Switch
                value={hapticEnabled}
                onValueChange={setHapticEnabled}
                trackColor={{ false: '#e2e8f0', true: '#fbcfe8' }}
                thumbColor={hapticEnabled ? '#db2777' : '#f4f4f5'}
              />
            }
            showChevron={false}
          />
        </Section>

        {/* Accessibility Section */}
        <Section title="Accessibility">
          <SettingRow
            icon="text-outline"
            iconBgColor="#FEF3C7"
            iconColor="#f59e0b"
            title="Larger Text"
            subtitle="Increase font size"
            rightElement={
              <Switch
                value={largeText}
                onValueChange={setLargeText}
                trackColor={{ false: '#e2e8f0', true: '#fde68a' }}
                thumbColor={largeText ? '#f59e0b' : '#f4f4f5'}
              />
            }
            showChevron={false}
          />
          <SettingRow
            icon="contrast-outline"
            iconBgColor="#1e293b"
            iconColor="#f8fafc"
            title="High Contrast"
            subtitle="Enhance visual clarity"
            rightElement={
              <Switch
                value={highContrast}
                onValueChange={setHighContrast}
                trackColor={{ false: '#e2e8f0', true: '#64748b' }}
                thumbColor={highContrast ? '#1e293b' : '#f4f4f5'}
              />
            }
            showChevron={false}
          />
          <SettingRow
            icon="hand-left-outline"
            iconBgColor="#E0E7FF"
            iconColor="#6366f1"
            title="Reduce Motion"
            subtitle="Minimize animations"
            rightElement={
              <Switch
                value={reduceMotion}
                onValueChange={setReduceMotion}
                trackColor={{ false: '#e2e8f0', true: '#c7d2fe' }}
                thumbColor={reduceMotion ? '#6366f1' : '#f4f4f5'}
              />
            }
            showChevron={false}
          />
        </Section>

        {/* Data & Storage Section */}
        <Section title="Data & Storage">
          <SettingRow
            icon="cloud-download-outline"
            iconBgColor="#D1FAE5"
            iconColor="#059669"
            title="Auto-Download Media"
            subtitle="Download images automatically"
            onPress={() => {}}
          />
          <SettingRow
            icon="trash-outline"
            iconBgColor="#FEE2E2"
            iconColor="#dc2626"
            title="Clear Cache"
            subtitle="Free up storage space"
            onPress={() => {}}
          />
        </Section>

        {/* Footer */}
        <View style={styles.footer}>
          <Ionicons name="settings-outline" size={14} color="#94a3b8" />
          <Text style={styles.footerText}>Preferences are synced across devices</Text>
        </View>
      </ScrollView>

      {/* Language Modal */}
      <Modal visible={languageModalVisible} transparent animationType="slide" onRequestClose={() => setLanguageModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Language</Text>
              <TouchableOpacity onPress={() => setLanguageModalVisible(false)}>
                <Ionicons name="close" size={24} color="#64748b" />
              </TouchableOpacity>
            </View>

            <View style={styles.languageList}>
              {languages.map((lang) => (
                <TouchableOpacity
                  key={lang.code}
                  style={[styles.languageItem, selectedLanguage === lang.code && styles.languageItemSelected]}
                  onPress={() => {
                    setSelectedLanguage(lang.code);
                    setLanguageModalVisible(false);
                  }}
                >
                  <Text style={styles.languageFlag}>{lang.flag}</Text>
                  <Text style={[styles.languageLabel, selectedLanguage === lang.code && styles.languageLabelSelected]}>
                    {lang.label}
                  </Text>
                  {selectedLanguage === lang.code && (
                    <Ionicons name="checkmark-circle" size={22} color="#6366f1" />
                  )}
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>
      </Modal>

      {/* Theme Modal */}
      <Modal visible={themeModalVisible} transparent animationType="slide" onRequestClose={() => setThemeModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Theme</Text>
              <TouchableOpacity onPress={() => setThemeModalVisible(false)}>
                <Ionicons name="close" size={24} color="#64748b" />
              </TouchableOpacity>
            </View>

            <View style={styles.themeGrid}>
              {themes.map((theme) => (
                <TouchableOpacity
                  key={theme.id}
                  style={[styles.themeItem, selectedTheme === theme.id && styles.themeItemSelected]}
                  onPress={() => {
                    setSelectedTheme(theme.id);
                    setThemeModalVisible(false);
                  }}
                >
                  <View style={[styles.themeIconWrap, { backgroundColor: theme.id === 'dark' ? '#1e293b' : theme.id === 'system' ? '#f1f5f9' : '#fef9c3' }]}>
                    <Ionicons name={theme.icon as any} size={28} color={theme.color} />
                  </View>
                  <Text style={[styles.themeLabel, selectedTheme === theme.id && styles.themeLabelSelected]}>{theme.label}</Text>
                  {selectedTheme === theme.id && (
                    <View style={styles.themeCheck}>
                      <Ionicons name="checkmark" size={14} color="#fff" />
                    </View>
                  )}
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.themePreview}>
              <Text style={styles.themePreviewTitle}>Preview</Text>
              <View style={[styles.themePreviewBox, selectedTheme === 'dark' && styles.themePreviewDark]}>
                <View style={[styles.themePreviewHeader, selectedTheme === 'dark' && styles.themePreviewHeaderDark]} />
                <View style={styles.themePreviewContent}>
                  <View style={[styles.themePreviewLine, selectedTheme === 'dark' && styles.themePreviewLineDark, { width: '70%' }]} />
                  <View style={[styles.themePreviewLine, selectedTheme === 'dark' && styles.themePreviewLineDark, { width: '50%' }]} />
                </View>
              </View>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  
  // Header
  headerGradient: {
    paddingBottom: 20,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 8,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.15)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitleWrap: {
    flex: 1,
    marginLeft: 12,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#fff',
  },
  headerSubtitle: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.8)',
    marginTop: 2,
  },
  headerIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.15)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  
  // Container
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingTop: 16,
    paddingHorizontal: 16,
    paddingBottom: 40,
  },
  
  // Quick Settings Card
  quickSettingsCard: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#6366f1',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  quickSettingsTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1e293b',
    marginBottom: 16,
  },
  quickSettingsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  quickSettingItem: {
    alignItems: 'center',
    flex: 1,
    paddingVertical: 8,
    borderRadius: 12,
  },
  quickSettingActive: {
    backgroundColor: '#f8fafc',
  },
  quickSettingIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  quickSettingLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#94a3b8',
  },
  quickSettingLabelActive: {
    color: '#1e293b',
  },
  flagEmoji: {
    fontSize: 20,
  },
  
  // Section
  section: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#64748b',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 10,
    marginLeft: 4,
  },
  sectionCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#6366f1',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 1,
  },
  
  // Setting Row
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  settingIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  settingContent: {
    flex: 1,
  },
  settingTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1e293b',
  },
  settingSubtitle: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 2,
  },
  languagePreview: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  
  // Footer
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20,
    gap: 6,
  },
  footerText: {
    fontSize: 12,
    color: '#94a3b8',
  },
  
  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    maxHeight: '85%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1e293b',
  },
  
  // Language List
  languageList: {
    gap: 8,
  },
  languageItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 14,
    backgroundColor: '#f8fafc',
  },
  languageItemSelected: {
    backgroundColor: '#EEF2FF',
    borderWidth: 2,
    borderColor: '#6366f1',
  },
  languageFlag: {
    fontSize: 24,
    marginRight: 14,
  },
  languageLabel: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
  },
  languageLabelSelected: {
    color: '#6366f1',
  },
  
  // Theme Grid
  themeGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  themeItem: {
    alignItems: 'center',
    flex: 1,
    padding: 16,
    borderRadius: 16,
    backgroundColor: '#f8fafc',
    marginHorizontal: 6,
    position: 'relative',
  },
  themeItemSelected: {
    backgroundColor: '#EEF2FF',
    borderWidth: 2,
    borderColor: '#6366f1',
  },
  themeIconWrap: {
    width: 64,
    height: 64,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  themeLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#64748b',
  },
  themeLabelSelected: {
    color: '#6366f1',
  },
  themeCheck: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#6366f1',
    justifyContent: 'center',
    alignItems: 'center',
  },
  
  // Theme Preview
  themePreview: {
    marginTop: 8,
  },
  themePreviewTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748b',
    marginBottom: 12,
  },
  themePreviewBox: {
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  themePreviewDark: {
    backgroundColor: '#1e293b',
    borderColor: '#334155',
  },
  themePreviewHeader: {
    height: 24,
    backgroundColor: '#6366f1',
  },
  themePreviewHeaderDark: {
    backgroundColor: '#4f46e5',
  },
  themePreviewContent: {
    padding: 12,
    gap: 8,
  },
  themePreviewLine: {
    height: 8,
    backgroundColor: '#e2e8f0',
    borderRadius: 4,
  },
  themePreviewLineDark: {
    backgroundColor: '#475569',
  },
});
