import React from 'react';
import { View, Text, StyleSheet, Platform } from 'react-native';
import { Stethoscope } from 'lucide-react-native';
import { GSYPharmaColors } from '../../theme';
import Logo from '../../../lsmobileandweb/sharedUI/components/Logo';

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
            <Logo size="small" showSubtitle={false} style={styles.logoStyle} />
            <Text style={styles.mainTitle}>{title}</Text>
          </View>
          <View style={styles.taglineRow}>
            <Text style={styles.tagline}>{tagline}</Text>
          </View>
        </View>
        {subtitle && (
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
  logoStyle: {
    marginRight: 0,
  },
  mainTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0f172a',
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
  taglineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  tagline: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748B',
    letterSpacing: 0.2,
    lineHeight: 18,
  },
});
