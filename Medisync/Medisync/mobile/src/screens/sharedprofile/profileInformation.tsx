import React, { useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { usePatient } from '../../context/PatientContext';
import { useAppointmentSocket } from '../shared_appointments/hooks';
import { useWebNav } from '../../navigation/web/WebNavContext';
import { Ionicons } from '@expo/vector-icons';

// Safe gradient wrapper - falls back to solid color on native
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
    <View style={[style, { backgroundColor: colors[0] || '#1e40af' }]}>
      {children}
    </View>
  );
};

const relationshipLabels: any = {
  'SELF': 'Self',
  'SON': 'Son',
  'DAUGHTER': 'Daughter',
  'SPOUSE': 'Spouse',
  'FATHER': 'Father',
  'MOTHER': 'Mother',
  'BROTHER': 'Brother',
  'SISTER': 'Sister',
  'GRANDFATHER': 'Grandfather',
  'GRANDMOTHER': 'Grandmother',
  'UNCLE': 'Uncle',
  'AUNT': 'Aunt',
  'COUSIN': 'Cousin',
  'OTHER': 'Other',
};

const relationshipIcons: any = {
  'SELF': 'person',
  'SON': 'male',
  'DAUGHTER': 'female',
  'SPOUSE': 'heart',
  'FATHER': 'man',
  'MOTHER': 'woman',
  'BROTHER': 'people',
  'SISTER': 'people',
  'GRANDFATHER': 'man',
  'GRANDMOTHER': 'woman',
  'UNCLE': 'man',
  'AUNT': 'woman',
  'COUSIN': 'people',
  'OTHER': 'person-add',
};

const relationshipColors: any = {
  'SELF': { bg: '#EEF2FF', color: '#6366f1' },
  'SON': { bg: '#DBEAFE', color: '#3b82f6' },
  'DAUGHTER': { bg: '#FCE7F3', color: '#ec4899' },
  'SPOUSE': { bg: '#FEE2E2', color: '#ef4444' },
  'FATHER': { bg: '#D1FAE5', color: '#059669' },
  'MOTHER': { bg: '#FEF3C7', color: '#d97706' },
  'BROTHER': { bg: '#E0E7FF', color: '#4f46e5' },
  'SISTER': { bg: '#F3E8FF', color: '#9333ea' },
  'GRANDFATHER': { bg: '#CCFBF1', color: '#0d9488' },
  'GRANDMOTHER': { bg: '#FDF4FF', color: '#a855f7' },
  'UNCLE': { bg: '#CFFAFE', color: '#0891b2' },
  'AUNT': { bg: '#FFE4E6', color: '#f43f5e' },
  'COUSIN': { bg: '#F0FDF4', color: '#22c55e' },
  'OTHER': { bg: '#F1F5F9', color: '#64748b' },
};

function getAge(dateOfBirth?: string): string {
  if (!dateOfBirth) return 'N/A';
  const today = new Date();
  const dob = new Date(dateOfBirth);
  let age = today.getFullYear() - dob.getFullYear();
  const m = today.getMonth() - dob.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) {
    age--;
  }
  return age.toString();
}

// Patient Card Component
const PatientCard = ({ patient, onPress, isSelf }: { patient: any; onPress: () => void; isSelf: boolean }) => {
  const colors = relationshipColors[patient.relationship_to_user] || relationshipColors['OTHER'];
  const icon = relationshipIcons[patient.relationship_to_user] || 'person';
  
  return (
    <TouchableOpacity 
      style={[styles.card, isSelf && styles.selfCard]} 
      onPress={onPress}
      activeOpacity={0.8}
    >
      {isSelf && (
        <View style={styles.primaryBadge}>
          <Ionicons name="star" size={10} color="#fff" />
          <Text style={styles.primaryBadgeText}>Primary</Text>
        </View>
      )}
      
      <View style={styles.cardContent}>
        {/* Avatar/Icon */}
        <View style={[styles.avatarWrap, { backgroundColor: colors.bg }]}>
          <Ionicons name={icon as any} size={24} color={colors.color} />
        </View>
        
        {/* Info */}
        <View style={styles.cardInfo}>
          <Text style={styles.cardName} numberOfLines={1}>
            {[patient.first_name, patient.middle_name, patient.last_name]
              .filter(Boolean)
              .join(' ')}
          </Text>
          
          <View style={styles.metaRow}>
            <View style={styles.metaItem}>
              <Ionicons name="calendar-outline" size={12} color="#94a3b8" />
              <Text style={styles.metaText}>{getAge(patient.date_of_birth)} yrs</Text>
            </View>
            <View style={styles.metaDot} />
            <View style={styles.metaItem}>
              <Ionicons name={patient.gender === 'MALE' ? 'male' : patient.gender === 'FEMALE' ? 'female' : 'person'} size={12} color="#94a3b8" />
              <Text style={styles.metaText}>{patient.gender || 'N/A'}</Text>
            </View>
          </View>
          
          {/* Relationship Tag */}
          <View style={[styles.relationTag, { backgroundColor: colors.bg }]}>
            <Text style={[styles.relationText, { color: colors.color }]}>
              {relationshipLabels[patient.relationship_to_user]}
            </Text>
          </View>
        </View>
        
        {/* Arrow */}
        <View style={styles.arrowWrap}>
          <Ionicons name="chevron-forward" size={20} color="#cbd5e1" />
        </View>
      </View>
    </TouchableOpacity>
  );
};

const ProfileInformationScreen = () => {
  const navigation = Platform.OS !== 'web' ? (useNavigation() as any) : null;
  const webNav = useWebNav();
  const { patients, loadPatients } = usePatient();

  // 🔥 REAL-TIME: Set up socket listeners for patient updates
  useAppointmentSocket(() => {
    // Refresh patients when appointments/patients are updated
    console.log('🔥 Real-time event - refreshing patient list');
    loadPatients();
  });

  // Refresh patients list when component mounts
  useEffect(() => {
    loadPatients();
  }, []);

  // Separate self from family members
  const selfPatient = patients.find(p => p.relationship_to_user === 'SELF');
  const familyMembers = patients.filter(p => p.relationship_to_user !== 'SELF');

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <SafeGradient
        colors={['#1e40af', '#3b82f6', '#60a5fa']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.headerGradient}
      >
        <View style={styles.header}>
          <TouchableOpacity style={styles.backButton} onPress={() => {
            if (navigation && typeof navigation.goBack === 'function' && navigation.canGoBack()) {
              navigation.goBack();
            } else if (webNav) {
              webNav.setActiveScreen('profile');
            }
          }}>
            <Ionicons name="arrow-back" size={24} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.title}>Family Profiles</Text>
          <View style={{ width: 40 }} />
        </View>
        
        {/* Stats */}
        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>{patients.length}</Text>
            <Text style={styles.statLabel}>Total Members</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>{familyMembers.length}</Text>
            <Text style={styles.statLabel}>Family Members</Text>
          </View>
        </View>
      </SafeGradient>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Add Dependent Button */}
        <TouchableOpacity
          style={styles.addButton}
          onPress={() => {
            if (navigation) {
              navigation.navigate('PatientProfileSettingsScreen', { addNew: true, relationship_to_user: 'DEPENDENT' });
            } else if (webNav) {
              webNav.navigateTo('profile-info' as any, { addNew: true, relationship_to_user: 'DEPENDENT' });
            }
          }}
          activeOpacity={0.8}
        >
          <View style={styles.addButtonIcon}>
            <Ionicons name="person-add" size={20} color="#3b82f6" />
          </View>
          <View style={styles.addButtonTextWrap}>
            <Text style={styles.addButtonTitle}>Add Family Member</Text>
            <Text style={styles.addButtonSubtitle}>Register a new family profile</Text>
          </View>
          <Ionicons name="add-circle" size={28} color="#3b82f6" />
        </TouchableOpacity>

        {/* Primary Account Section */}
        {selfPatient && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <View style={styles.sectionIconWrap}>
                <Ionicons name="person-circle" size={18} color="#6366f1" />
              </View>
              <Text style={styles.sectionTitle}>Primary Account</Text>
            </View>
            <PatientCard 
              patient={selfPatient} 
              onPress={() => {
                if (navigation) {
                  navigation.navigate('PatientProfileSettingsScreen', { patientId: selfPatient.id });
                } else if (webNav) {
                  webNav.navigateTo('profile-info' as any, { patientId: selfPatient.id });
                }
              }}
              isSelf={true}
            />
          </View>
        )}

        {/* Family Members Section */}
        {familyMembers.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <View style={[styles.sectionIconWrap, { backgroundColor: '#FEF3C7' }]}>
                <Ionicons name="people" size={18} color="#d97706" />
              </View>
              <Text style={styles.sectionTitle}>Family Members</Text>
              <View style={styles.countBadge}>
                <Text style={styles.countText}>{familyMembers.length}</Text>
              </View>
            </View>
            {familyMembers.map((patient) => (
              <PatientCard 
                key={patient.id}
                patient={patient} 
                onPress={() => {
                  if (navigation) {
                    navigation.navigate('PatientProfileSettingsScreen', { patientId: patient.id });
                  } else if (webNav) {
                    webNav.navigateTo('profile-info' as any, { patientId: patient.id });
                  }
                }}
                isSelf={false}
              />
            ))}
          </View>
        )}

        {/* Empty State for Family Members */}
        {familyMembers.length === 0 && (
          <View style={styles.emptyState}>
            <View style={styles.emptyIcon}>
              <Ionicons name="people-outline" size={48} color="#cbd5e1" />
            </View>
            <Text style={styles.emptyTitle}>No Family Profiles Yet</Text>
            <Text style={styles.emptySubtitle}>
              Add family members to manage their healthcare appointments together
            </Text>
          </View>
        )}

        {/* Footer */}
        <View style={styles.footer}>
          <Ionicons name="shield-checkmark" size={16} color="#94a3b8" />
          <Text style={styles.footerText}>All data is securely stored and protected</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  
  // Header Gradient
  headerGradient: {
    paddingBottom: 20,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 16,
  },
  backButton: {
    height: 40,
    width: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.15)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: '#fff',
    letterSpacing: 0.3,
  },
  
  // Stats Row
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  statItem: {
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  statNumber: {
    fontSize: 28,
    fontWeight: '700',
    color: '#fff',
  },
  statLabel: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.8)',
    marginTop: 2,
  },
  statDivider: {
    width: 1,
    height: 40,
    backgroundColor: 'rgba(255,255,255,0.3)',
  },
  
  // Scroll
  scroll: {
    flex: 1,
    marginTop: -12,
  },
  scrollContent: {
    paddingTop: 20,
    paddingHorizontal: 16,
    paddingBottom: 40,
  },
  
  // Add Button
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 16,
    marginBottom: 20,
    borderWidth: 2,
    borderColor: '#DBEAFE',
    borderStyle: 'dashed',
    shadowColor: '#3b82f6',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 2,
  },
  addButtonIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#EFF6FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  addButtonTextWrap: {
    flex: 1,
  },
  addButtonTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1e293b',
    marginBottom: 2,
  },
  addButtonSubtitle: {
    fontSize: 12,
    color: '#64748b',
  },
  
  // Sections
  section: {
    marginBottom: 20,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    paddingHorizontal: 4,
  },
  sectionIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: '#EEF2FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1e293b',
    flex: 1,
  },
  countBadge: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  countText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#d97706',
  },
  
  // Patient Card
  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    marginBottom: 12,
    padding: 16,
    shadowColor: '#1e40af',
    shadowOpacity: 0.06,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 8,
    elevation: 2,
    position: 'relative',
    overflow: 'hidden',
  },
  selfCard: {
    borderWidth: 2,
    borderColor: '#6366f1',
  },
  primaryBadge: {
    position: 'absolute',
    top: 0,
    right: 0,
    backgroundColor: '#6366f1',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderBottomLeftRadius: 12,
    gap: 4,
  },
  primaryBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#fff',
    textTransform: 'uppercase',
  },
  cardContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarWrap: {
    width: 52,
    height: 52,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  cardInfo: {
    flex: 1,
  },
  cardName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1e293b',
    marginBottom: 4,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    fontSize: 12,
    color: '#64748b',
  },
  metaDot: {
    width: 3,
    height: 3,
    borderRadius: 2,
    backgroundColor: '#cbd5e1',
    marginHorizontal: 8,
  },
  relationTag: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  relationText: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  arrowWrap: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#f8fafc',
    justifyContent: 'center',
    alignItems: 'center',
  },
  
  // Empty State
  emptyState: {
    alignItems: 'center',
    paddingVertical: 40,
    paddingHorizontal: 24,
  },
  emptyIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#f1f5f9',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#475569',
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    color: '#94a3b8',
    textAlign: 'center',
    lineHeight: 20,
  },
  
  // Footer
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 24,
    gap: 8,
  },
  footerText: {
    fontSize: 12,
    color: '#94a3b8',
  },
});
export default ProfileInformationScreen;
