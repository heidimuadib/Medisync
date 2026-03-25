import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Modal,
  Platform,
  Linking,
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
    <View style={[style, { backgroundColor: colors[0] || '#3b82f6' }]}>
      {children}
    </View>
  );
};

// FAQ Data
const faqData = [
  {
    id: 1,
    question: 'How do I book an appointment?',
    answer: 'Go to the Home tab, select a doctor or specialty, choose an available time slot, and confirm your booking. You\'ll receive a confirmation notification.',
  },
  {
    id: 2,
    question: 'How can I cancel or reschedule?',
    answer: 'Navigate to your Appointments tab, find the appointment you want to modify, and tap "Reschedule" or "Cancel". Cancellations must be made at least 24 hours in advance.',
  },
  {
    id: 3,
    question: 'How do I add a family member?',
    answer: 'Go to Profile > Personal Information > Add Family Member. Fill in their details and relationship to you. They\'ll be added as a dependent under your account.',
  },
  {
    id: 4,
    question: 'Is my health data secure?',
    answer: 'Yes! GSY Pharma uses industry-standard encryption and complies with healthcare data protection regulations. Your data is never shared without your consent.',
  },
  {
    id: 5,
    question: 'How do I view my medical records?',
    answer: 'Go to Profile > My Files to access your prescriptions, lab results, and medical documents. You can also download or share them with your healthcare providers.',
  },
  {
    id: 6,
    question: 'What payment methods are accepted?',
    answer: 'We accept major credit/debit cards, GCash, Maya, and bank transfers. You can also use your HMO insurance for covered services.',
  },
];

// Contact Options
const contactOptions = [
  { id: 'chat', icon: 'chatbubbles', label: 'Live Chat', subtitle: 'Chat with support', color: '#3b82f6', available: true },
  { id: 'email', icon: 'mail', label: 'Email Us', subtitle: 'support@gsypharma.online', color: '#059669', available: true },
  { id: 'phone', icon: 'call', label: 'Call Us', subtitle: '+63 32 123 4567', color: '#f59e0b', available: true },
  { id: 'messenger', icon: 'logo-facebook', label: 'Messenger', subtitle: '@GSYPharma', color: '#1877f2', available: true },
];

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
    disabled={!onPress}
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

// FAQ Item Component
const FAQItem = ({ item, isExpanded, onToggle }: { item: typeof faqData[0]; isExpanded: boolean; onToggle: () => void }) => (
  <TouchableOpacity style={styles.faqItem} onPress={onToggle} activeOpacity={0.7}>
    <View style={styles.faqHeader}>
      <View style={styles.faqIconWrap}>
        <Ionicons name="help-circle" size={20} color="#3b82f6" />
      </View>
      <Text style={styles.faqQuestion}>{item.question}</Text>
      <Ionicons name={isExpanded ? 'chevron-up' : 'chevron-down'} size={20} color="#94a3b8" />
    </View>
    {isExpanded && (
      <View style={styles.faqAnswer}>
        <Text style={styles.faqAnswerText}>{item.answer}</Text>
      </View>
    )}
  </TouchableOpacity>
);

export default function SupportScreen() {
  const navigation = useNavigation();
  
  // State
  const [expandedFaq, setExpandedFaq] = useState<number | null>(null);
  const [aboutModalVisible, setAboutModalVisible] = useState(false);
  const [contactModalVisible, setContactModalVisible] = useState(false);

  const handleContact = (type: string) => {
    switch (type) {
      case 'email':
        Linking.openURL('mailto:support@gsypharma.online');
        break;
      case 'phone':
        Linking.openURL('tel:+63321234567');
        break;
      case 'messenger':
        Linking.openURL('https://m.me/GSYPharma');
        break;
      case 'chat':
        // In-app chat would go here
        break;
    }
    setContactModalVisible(false);
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <StatusBar barStyle="light-content" backgroundColor="#3b82f6" />
      
      {/* Header */}
      <SafeGradient
        colors={['#2563eb', '#3b82f6', '#60a5fa']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.headerGradient}
      >
        <View style={styles.headerBar}>
          <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
            <Ionicons name="arrow-back" size={22} color="#fff" />
          </TouchableOpacity>
          <View style={styles.headerTitleWrap}>
            <Text style={styles.headerTitle}>Help & Support</Text>
            <Text style={styles.headerSubtitle}>We're here to help</Text>
          </View>
          <View style={styles.headerIconWrap}>
            <Ionicons name="help-buoy" size={24} color="rgba(255,255,255,0.9)" />
          </View>
        </View>
      </SafeGradient>

      <ScrollView style={styles.container} showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        
        {/* Quick Help Card */}
        <View style={styles.quickHelpCard}>
          <View style={styles.quickHelpIcon}>
            <Ionicons name="headset" size={32} color="#3b82f6" />
          </View>
          <View style={styles.quickHelpContent}>
            <Text style={styles.quickHelpTitle}>Need immediate help?</Text>
            <Text style={styles.quickHelpSubtitle}>Our support team is available 24/7</Text>
          </View>
          <TouchableOpacity style={styles.quickHelpBtn} onPress={() => setContactModalVisible(true)}>
            <Ionicons name="chatbubbles" size={18} color="#fff" />
            <Text style={styles.quickHelpBtnText}>Chat Now</Text>
          </TouchableOpacity>
        </View>

        {/* Quick Actions */}
        <View style={styles.quickActionsGrid}>
          <TouchableOpacity style={styles.quickActionItem} onPress={() => setContactModalVisible(true)}>
            <View style={[styles.quickActionIcon, { backgroundColor: '#DBEAFE' }]}>
              <Ionicons name="chatbubble-ellipses" size={22} color="#3b82f6" />
            </View>
            <Text style={styles.quickActionLabel}>Contact Us</Text>
          </TouchableOpacity>
          
          <TouchableOpacity style={styles.quickActionItem} onPress={() => Linking.openURL('mailto:feedback@gsypharma.online')}>
            <View style={[styles.quickActionIcon, { backgroundColor: '#D1FAE5' }]}>
              <Ionicons name="star" size={22} color="#059669" />
            </View>
            <Text style={styles.quickActionLabel}>Feedback</Text>
          </TouchableOpacity>
          
          <TouchableOpacity style={styles.quickActionItem} onPress={() => Linking.openURL('https://gsypharma.online/report')}>
            <View style={[styles.quickActionIcon, { backgroundColor: '#FEE2E2' }]}>
              <Ionicons name="bug" size={22} color="#dc2626" />
            </View>
            <Text style={styles.quickActionLabel}>Report Bug</Text>
          </TouchableOpacity>
          
          <TouchableOpacity style={styles.quickActionItem} onPress={() => setAboutModalVisible(true)}>
            <View style={[styles.quickActionIcon, { backgroundColor: '#F3E8FF' }]}>
              <Ionicons name="information-circle" size={22} color="#9333ea" />
            </View>
            <Text style={styles.quickActionLabel}>About</Text>
          </TouchableOpacity>
        </View>

        {/* FAQ Section */}
        <Section title="Frequently Asked Questions">
          {faqData.map((faq) => (
            <FAQItem
              key={faq.id}
              item={faq}
              isExpanded={expandedFaq === faq.id}
              onToggle={() => setExpandedFaq(expandedFaq === faq.id ? null : faq.id)}
            />
          ))}
        </Section>

        {/* Resources Section */}
        <Section title="Resources">
          <SettingRow
            icon="book-outline"
            iconBgColor="#E0E7FF"
            iconColor="#6366f1"
            title="User Guide"
            subtitle="Learn how to use GSY Pharma"
            onPress={() => Linking.openURL('https://gsypharma.online/guide')}
          />
          <SettingRow
            icon="videocam-outline"
            iconBgColor="#FCE7F3"
            iconColor="#db2777"
            title="Video Tutorials"
            subtitle="Watch step-by-step guides"
            onPress={() => Linking.openURL('https://gsypharma.online/tutorials')}
          />
          <SettingRow
            icon="newspaper-outline"
            iconBgColor="#FEF3C7"
            iconColor="#f59e0b"
            title="Blog & Updates"
            subtitle="Latest news and health tips"
            onPress={() => Linking.openURL('https://gsypharma.online/blog')}
          />
        </Section>

        {/* Legal Section */}
        <Section title="Legal">
          <SettingRow
            icon="document-text-outline"
            iconBgColor="#F3F4F6"
            iconColor="#6B7280"
            title="Terms of Service"
            subtitle="Read our terms"
            onPress={() => Linking.openURL('https://gsypharma.online/terms')}
          />
          <SettingRow
            icon="shield-outline"
            iconBgColor="#D1FAE5"
            iconColor="#059669"
            title="Privacy Policy"
            subtitle="How we protect your data"
            onPress={() => Linking.openURL('https://gsypharma.online/privacy')}
          />
          <SettingRow
            icon="medical-outline"
            iconBgColor="#FEE2E2"
            iconColor="#dc2626"
            title="Medical Disclaimer"
            subtitle="Important health information"
            onPress={() => Linking.openURL('https://gsypharma.online/disclaimer')}
          />
        </Section>

        {/* Footer */}
        <View style={styles.footer}>
          <Ionicons name="heart" size={14} color="#ef4444" />
          <Text style={styles.footerText}>Made with care for your health</Text>
        </View>
      </ScrollView>

      {/* Contact Modal */}
      <Modal visible={contactModalVisible} transparent animationType="slide" onRequestClose={() => setContactModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Contact Support</Text>
              <TouchableOpacity onPress={() => setContactModalVisible(false)}>
                <Ionicons name="close" size={24} color="#64748b" />
              </TouchableOpacity>
            </View>

            <Text style={styles.modalSubtitle}>Choose how you'd like to reach us</Text>

            <View style={styles.contactGrid}>
              {contactOptions.map((option) => (
                <TouchableOpacity
                  key={option.id}
                  style={styles.contactItem}
                  onPress={() => handleContact(option.id)}
                >
                  <View style={[styles.contactIconWrap, { backgroundColor: `${option.color}15` }]}>
                    <Ionicons name={option.icon as any} size={28} color={option.color} />
                  </View>
                  <Text style={styles.contactLabel}>{option.label}</Text>
                  <Text style={styles.contactSubtitle}>{option.subtitle}</Text>
                  {option.available && (
                    <View style={styles.availableBadge}>
                      <View style={styles.availableDot} />
                      <Text style={styles.availableText}>Available</Text>
                    </View>
                  )}
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.supportHours}>
              <Ionicons name="time-outline" size={16} color="#64748b" />
              <Text style={styles.supportHoursText}>Support available 24/7</Text>
            </View>
          </View>
        </View>
      </Modal>

      {/* About Modal */}
      <Modal visible={aboutModalVisible} transparent animationType="slide" onRequestClose={() => setAboutModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>About GSY Pharma</Text>
              <TouchableOpacity onPress={() => setAboutModalVisible(false)}>
                <Ionicons name="close" size={24} color="#64748b" />
              </TouchableOpacity>
            </View>

            <View style={styles.aboutContent}>
              {/* Logo */}
              <View style={styles.aboutLogo}>
                <View style={styles.aboutLogoInner}>
                  <Ionicons name="medical" size={40} color="#3b82f6" />
                </View>
              </View>
              
              <Text style={styles.aboutAppName}>GSY Pharma</Text>
              <Text style={styles.aboutVersion}>Version 1.0.0</Text>
              
              <Text style={styles.aboutDescription}>
                Your trusted healthcare companion. Book appointments, manage health records, and connect with healthcare providers seamlessly.
              </Text>

              {/* Stats */}
              <View style={styles.aboutStats}>
                <View style={styles.aboutStatItem}>
                  <Text style={styles.aboutStatValue}>10K+</Text>
                  <Text style={styles.aboutStatLabel}>Users</Text>
                </View>
                <View style={styles.aboutStatDivider} />
                <View style={styles.aboutStatItem}>
                  <Text style={styles.aboutStatValue}>500+</Text>
                  <Text style={styles.aboutStatLabel}>Doctors</Text>
                </View>
                <View style={styles.aboutStatDivider} />
                <View style={styles.aboutStatItem}>
                  <Text style={styles.aboutStatValue}>50+</Text>
                  <Text style={styles.aboutStatLabel}>Clinics</Text>
                </View>
              </View>

              {/* Social Links */}
              <View style={styles.socialLinks}>
                <TouchableOpacity style={styles.socialBtn} onPress={() => Linking.openURL('https://facebook.com/GSYPharma')}>
                  <Ionicons name="logo-facebook" size={22} color="#1877f2" />
                </TouchableOpacity>
                <TouchableOpacity style={styles.socialBtn} onPress={() => Linking.openURL('https://twitter.com/GSYPharma')}>
                  <Ionicons name="logo-twitter" size={22} color="#1da1f2" />
                </TouchableOpacity>
                <TouchableOpacity style={styles.socialBtn} onPress={() => Linking.openURL('https://instagram.com/GSYPharma')}>
                  <Ionicons name="logo-instagram" size={22} color="#e4405f" />
                </TouchableOpacity>
                <TouchableOpacity style={styles.socialBtn} onPress={() => Linking.openURL('https://gsypharma.online')}>
                  <Ionicons name="globe-outline" size={22} color="#3b82f6" />
                </TouchableOpacity>
              </View>

              <Text style={styles.aboutCopyright}>© 2024 GSY Pharma Healthcare Inc.</Text>
              <Text style={styles.aboutLocation}>Cebu City, Philippines</Text>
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
  
  // Quick Help Card
  quickHelpCard: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    shadowColor: '#3b82f6',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 2,
  },
  quickHelpIcon: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: '#DBEAFE',
    justifyContent: 'center',
    alignItems: 'center',
  },
  quickHelpContent: {
    flex: 1,
    marginLeft: 14,
  },
  quickHelpTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1e293b',
  },
  quickHelpSubtitle: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 2,
  },
  quickHelpBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#3b82f6',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    gap: 6,
  },
  quickHelpBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#fff',
  },
  
  // Quick Actions Grid
  quickActionsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  quickActionItem: {
    alignItems: 'center',
    flex: 1,
  },
  quickActionIcon: {
    width: 52,
    height: 52,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  quickActionLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748b',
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
    shadowColor: '#3b82f6',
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
  
  // FAQ
  faqItem: {
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  faqHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
  },
  faqIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: '#DBEAFE',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  faqQuestion: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: '#1e293b',
  },
  faqAnswer: {
    paddingHorizontal: 16,
    paddingBottom: 16,
    paddingLeft: 60,
  },
  faqAnswerText: {
    fontSize: 13,
    color: '#64748b',
    lineHeight: 20,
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
    maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1e293b',
  },
  modalSubtitle: {
    fontSize: 14,
    color: '#64748b',
    marginBottom: 20,
  },
  
  // Contact Grid
  contactGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 20,
  },
  contactItem: {
    width: '48%',
    backgroundColor: '#f8fafc',
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
  },
  contactIconWrap: {
    width: 56,
    height: 56,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
  },
  contactLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1e293b',
    marginBottom: 2,
  },
  contactSubtitle: {
    fontSize: 11,
    color: '#64748b',
    marginBottom: 8,
  },
  availableBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  availableDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#22c55e',
  },
  availableText: {
    fontSize: 10,
    color: '#22c55e',
    fontWeight: '600',
  },
  supportHours: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
  },
  supportHoursText: {
    fontSize: 13,
    color: '#64748b',
  },
  
  // About Modal
  aboutContent: {
    alignItems: 'center',
    paddingVertical: 16,
  },
  aboutLogo: {
    width: 88,
    height: 88,
    borderRadius: 24,
    backgroundColor: '#DBEAFE',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  aboutLogoInner: {
    width: 70,
    height: 70,
    borderRadius: 18,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
  },
  aboutAppName: {
    fontSize: 24,
    fontWeight: '800',
    color: '#1e293b',
  },
  aboutVersion: {
    fontSize: 14,
    color: '#64748b',
    marginTop: 4,
    marginBottom: 16,
  },
  aboutDescription: {
    fontSize: 14,
    color: '#64748b',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 24,
    paddingHorizontal: 16,
  },
  aboutStats: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    borderRadius: 16,
    padding: 16,
    marginBottom: 24,
    width: '100%',
  },
  aboutStatItem: {
    flex: 1,
    alignItems: 'center',
  },
  aboutStatValue: {
    fontSize: 20,
    fontWeight: '800',
    color: '#3b82f6',
  },
  aboutStatLabel: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 2,
  },
  aboutStatDivider: {
    width: 1,
    height: 30,
    backgroundColor: '#e2e8f0',
  },
  socialLinks: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 20,
  },
  socialBtn: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: '#f8fafc',
    justifyContent: 'center',
    alignItems: 'center',
  },
  aboutCopyright: {
    fontSize: 12,
    color: '#94a3b8',
    marginBottom: 4,
  },
  aboutLocation: {
    fontSize: 11,
    color: '#cbd5e1',
  },
});
