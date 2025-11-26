import React from 'react';
import { View, Text, StyleSheet, Platform } from 'react-native';
import { Stethoscope, Activity } from 'lucide-react-native';
import { MediSyncColors } from '../../theme';

interface HeaderCardProps {
  title?: string;
  subtitle?: string;
  tagline?: string;
}

const HeaderCard = React.memo(function HeaderCard({
  title = 'Doctor Queue',
  subtitle,
  tagline = 'Fast • Trusted • Safe'
}: HeaderCardProps) {
  return (
    <View style={styles.container}>
      {/* Gradient Overlay */}
      <View style={styles.gradientOverlay} />

      <View style={styles.headerContent}>
        <View style={styles.titleSection}>
          <View style={styles.titleRow}>
            <Activity size={24} {...({ color: MediSyncColors.primary.main, strokeWidth: 2.5 } as any)} />
            <Text style={styles.mainTitle}>{title}</Text>
          </View>
          <View style={styles.taglineRow}>
            <Text style={styles.tagline}>{tagline}</Text>
          </View>
        </View>
        {subtitle && (
          <View style={styles.badgeContainer}>
            <Stethoscope size={14} {...({ color: MediSyncColors.primary.main } as any)} style={{ marginRight: 5 }} />
            <Text style={styles.badgeText}>{subtitle}</Text>
          </View>
        )}
      </View>
    </View>
  );
});

HeaderCard.displayName = 'HeaderCard';
export default HeaderCard;

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 16,
    marginTop: 8,
    marginBottom: 6,
    borderRadius: 18,
    paddingVertical: 10, // Further reduced from 12 to 10 (compressed by ~15%)
    paddingHorizontal: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#bfdbfe',
    shadowColor: '#3B82F6',
    shadowOffset: { width: 0, height: 2 }, // Softer shadow
    shadowOpacity: 0.08, // Enhanced opacity
    shadowRadius: 12, // Increased radius
    elevation: 6, // Increased elevation
    minHeight: 52, // Further reduced from 58 to 52 (compressed by ~10%)
    overflow: 'hidden',
    position: 'relative',
    ...Platform.select({
      web: {
        background: 'linear-gradient(135deg, #FFFFFF 0%, #F8FAFC 100%)',
        backdropFilter: 'blur(12px)',
        WebkitBackdropFilter: 'blur(12px)',
        transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
      },
    }),
  },
  gradientOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '100%',
    backgroundColor: 'rgba(59, 130, 246, 0.02)',
    ...Platform.select({
      web: {
        background: 'linear-gradient(135deg, rgba(59, 130, 246, 0.05) 0%, rgba(59, 130, 246, 0.02) 50%, transparent 100%)',
      },
    }),
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    position: 'relative',
    zIndex: 1,
  },
  titleSection: {
    flex: 1,
    paddingRight: 12,
    minWidth: 0,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
    gap: 8,
  },
  badgeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 16,
    backgroundColor: 'rgba(59, 130, 246, 0.08)',
    flexShrink: 0,
    ...Platform.select({
      web: {
        background: 'linear-gradient(135deg, rgba(59, 130, 246, 0.1) 0%, rgba(59, 130, 246, 0.05) 100%)',
        transition: 'all 0.2s ease',
      },
    }),
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: MediSyncColors.primary.main,
    letterSpacing: 0.2,
    fontFamily: Platform.OS === 'ios' ? 'SF Pro Text' : Platform.OS === 'android' ? 'Roboto' : 'system-ui',
  },
  mainTitle: {
    fontSize: 26, // Increased from 24
    fontWeight: '900',
    color: '#0F172A',
    letterSpacing: -1,
    fontFamily: Platform.OS === 'ios' ? 'SF Pro Display' : Platform.OS === 'android' ? 'Roboto' : 'system-ui',
    ...Platform.select({
      web: {
        background: 'linear-gradient(135deg, #0F172A 0%, #1E293B 100%)',
        WebkitBackgroundClip: 'text',
        WebkitTextFillColor: 'transparent',
        backgroundClip: 'text',
      },
    }),
  },
  taglineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 0,
  },
  tagline: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
    letterSpacing: 0.5,
    fontFamily: Platform.OS === 'ios' ? 'SF Pro Text' : Platform.OS === 'android' ? 'Roboto' : 'system-ui',
    lineHeight: 16,
  },
});
