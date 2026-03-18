import React from 'react';
import { View, Text, StyleSheet, Platform, TouchableOpacity } from 'react-native';
import { Stethoscope, ArrowLeft } from 'lucide-react-native';
import { GSYPharmaColors } from '../../theme';

interface HeaderCardProps {
  title?: string;
  subtitle?: string;
  tagline?: string;
  onBack?: () => void;
}

const HeaderCard = React.memo(function HeaderCard({
  title = 'Doctor Queue',
  subtitle,
  tagline = 'Fast • Trusted • Safe',
  onBack
}: HeaderCardProps) {
  const isStaff = !!onBack;

  return (
    <View style={[styles.container, isStaff && { marginTop: 0, marginBottom: 8 }]}>
      {/* Gradient Overlay */}
      <View style={styles.gradientOverlay} />

      <View style={styles.headerContent}>
        {isStaff && (
          <TouchableOpacity onPress={onBack} style={styles.backButton}>
            <ArrowLeft size={24} {...({ color: '#0f172a' } as any)} />
          </TouchableOpacity>
        )}

        <View style={[styles.titleSection, isStaff && { alignItems: 'flex-end', paddingRight: 0 }]}>
          <Text style={[styles.mainTitle, isStaff && { textAlign: 'right' }]}>{title}</Text>
          <Text style={[styles.tagline, isStaff && { textAlign: 'right', marginTop: 2 }]}>{tagline}</Text>
        </View>

        {!isStaff && subtitle && (
          <View style={styles.badgeContainer}>
            <Stethoscope size={14} {...({ color: GSYPharmaColors.primary.main } as any)} style={{ marginRight: 5 }} />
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
    borderRadius: 20,
    paddingVertical: 16,
    paddingHorizontal: 20,
    backgroundColor: '#FFFFFF',
    // Flat white aesthetic
    borderWidth: 1,
    borderColor: '#e2e8f0',
    // shadowColor: '#3B82F6',
    // shadowOffset: { width: 0, height: 4 },
    // shadowOpacity: 0.05,
    // shadowRadius: 12,
    // elevation: 4,
    overflow: 'hidden',
    position: 'relative',
  },
  gradientOverlay: {
    display: 'none',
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
    gap: 10,
  },
  mainTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: '#0f172a',
    letterSpacing: -0.5,
  },
  badgeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    backgroundColor: '#e0f2fe',
    flexShrink: 0,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0284c7',
    letterSpacing: 0.2,
  },
  tagline: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748B',
    letterSpacing: 0.2,
    lineHeight: 18,
  },
  backButton: {
    padding: 8,
    marginRight: 10,
    backgroundColor: '#f1f5f9',
    borderRadius: 12,
  },
});
