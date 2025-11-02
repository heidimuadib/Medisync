import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { MediSyncColors } from '../../theme';

interface HeaderCardProps {
  title?: string;
  subtitle?: string;
  tagline?: string;
}

const HeaderCard = React.memo(function HeaderCard({ 
  title = 'MediSync',
  subtitle = 'Select Your Doctor',
  tagline = 'Quick • Reliable • Secure'
}: HeaderCardProps) {
  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <View style={styles.leftContainer}>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.tagline}>{tagline}</Text>
        </View>
        <View style={styles.rightContainer}>
          <View style={styles.subtitleContainer}>
            <Text style={styles.doctorIcon}>🩺</Text>
            <Text style={styles.subtitle}>{subtitle}</Text>
          </View>
          <View style={styles.queueBadge}>
            <Text style={styles.queueIcon}>📋</Text>
            <Text style={styles.queueBadgeText}>Queueing</Text>
          </View>
        </View>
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
    marginBottom: 8,
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: MediSyncColors.background.card,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
    borderWidth: 1,
    borderColor: MediSyncColors.border.light,
    minHeight: 60, // Stable height to prevent layout shifts
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  leftContainer: {
    flex: 1,
  },
  rightContainer: {
    alignItems: 'flex-end',
  },
  subtitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  doctorIcon: {
    fontSize: 16,
    marginRight: 6,
  },
  queueIcon: {
    fontSize: 12,
    marginRight: 4,
  },

  title: {
    fontSize: 20,
    fontWeight: '700',
    color: MediSyncColors.neutral.gray900,
    marginBottom: 4,
  },

  subtitle: {
    fontSize: 14,
    fontWeight: '600',
    color: MediSyncColors.primary.main,
  },

  queueBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    backgroundColor: MediSyncColors.primary.background,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: MediSyncColors.primary.lightest,
  },
  queueBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: MediSyncColors.primary.dark,
    letterSpacing: 0.2,
  },

  tagline: {
    fontSize: 12,
    fontWeight: '500',
    color: MediSyncColors.neutral.gray500,
  },
});
