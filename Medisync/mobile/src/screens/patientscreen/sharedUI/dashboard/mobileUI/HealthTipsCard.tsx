import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Dimensions, Animated } from 'react-native';
import { Lightbulb, Heart, Droplets, Moon, Apple, Dumbbell, Brain, Shield, Pill, Stethoscope, Activity, Eye } from 'lucide-react-native';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const PARENT_PADDING = 20; // Parent container paddingHorizontal
const CARD_PADDING = 16; // Padding inside ScrollView
const CARD_GAP = 16; // Gap between cards
const CARD_WIDTH = SCREEN_WIDTH - (PARENT_PADDING * 2) - (CARD_PADDING * 2); // Full width card accounting for parent padding

// Icon mapping for dynamic tips
const iconMap: { [key: string]: any } = {
  Droplets, Moon, Apple, Dumbbell, Brain, Heart, Shield, Pill, Stethoscope, Activity, Eye,
};

// Default health tips (fallback + base content)
const defaultTips = [
  {
    id: 1,
    icon: 'Droplets',
    color: '#3b82f6',
    bgColor: '#eff6ff',
    title: 'Stay Hydrated',
    tip: 'Drink at least 8 glasses of water daily to keep your body functioning optimally.',
    category: 'Hydration',
  },
  {
    id: 2,
    icon: 'Moon',
    color: '#8b5cf6',
    bgColor: '#f5f3ff',
    title: 'Quality Sleep',
    tip: 'Aim for 7-9 hours of sleep each night for better memory and immunity.',
    category: 'Rest',
  },
  {
    id: 3,
    icon: 'Apple',
    color: '#10b981',
    bgColor: '#ecfdf5',
    title: 'Eat Balanced',
    tip: 'Include fruits, vegetables, and lean proteins in every meal.',
    category: 'Nutrition',
  },
  {
    id: 4,
    icon: 'Dumbbell',
    color: '#f59e0b',
    bgColor: '#fffbeb',
    title: 'Stay Active',
    tip: '30 minutes of moderate exercise daily improves your health.',
    category: 'Exercise',
  },
  {
    id: 5,
    icon: 'Brain',
    color: '#ec4899',
    bgColor: '#fdf2f8',
    title: 'Mental Wellness',
    tip: 'Practice mindfulness and take breaks when needed.',
    category: 'Mental',
  },
  {
    id: 6,
    icon: 'Heart',
    color: '#ef4444',
    bgColor: '#fef2f2',
    title: 'Heart Health',
    tip: 'Reduce sodium and manage stress for a healthy heart.',
    category: 'Cardio',
  },
  {
    id: 7,
    icon: 'Shield',
    color: '#06b6d4',
    bgColor: '#ecfeff',
    title: 'Boost Immunity',
    tip: 'Vitamin C, zinc, and handwashing protect against illness.',
    category: 'Immunity',
  },
];

// API endpoint for fetching tips (can be configured)
const HEALTH_TIPS_API = 'https://health.gov/myhealthfinder/api/v3/topicsearch.json?lang=en&limit=5';

export default function HealthTipsCard() {
  const [tips, setTips] = useState(defaultTips);
  const [currentIndex, setCurrentIndex] = useState(0);
  const scrollViewRef = useRef<ScrollView>(null);
  
  // Fetch tips from API (daily rotation based on day of year)
  useEffect(() => {
    const fetchTips = async () => {
      try {
        // Get day of year for daily rotation
        const now = new Date();
        const startOfYear = new Date(now.getFullYear(), 0, 0);
        const dayOfYear = Math.floor((now.getTime() - startOfYear.getTime()) / (24 * 60 * 60 * 1000));
        
        // Rotate default tips based on day - show different tip first each day
        const rotatedTips = [
          ...defaultTips.slice(dayOfYear % defaultTips.length),
          ...defaultTips.slice(0, dayOfYear % defaultTips.length),
        ];
        setTips(rotatedTips);
        
        // Try fetching from MyHealthfinder API for extra content
        const response = await fetch(`${HEALTH_TIPS_API}&topicId=${500 + (dayOfYear % 100)}`);
        if (response.ok) {
          const data = await response.json();
          if (data?.Result?.Resources?.Resource?.length > 0) {
            const apiTip = {
              id: 100,
              icon: ['Heart', 'Activity', 'Stethoscope', 'Eye', 'Pill'][dayOfYear % 5],
              color: ['#ef4444', '#10b981', '#3b82f6', '#8b5cf6', '#f59e0b'][dayOfYear % 5],
              bgColor: ['#fef2f2', '#ecfdf5', '#eff6ff', '#f5f3ff', '#fffbeb'][dayOfYear % 5],
              title: data.Result.Resources.Resource[0]?.Title?.substring(0, 22) || 'Daily Tip',
              tip: data.Result.Resources.Resource[0]?.Categories || 'Stay healthy today!',
              category: 'Today',
            };
            // Add API tip as first item
            setTips([apiTip, ...rotatedTips.slice(0, 6)]);
          }
        }
      } catch (error) {
        // Silently fall back to rotated default tips
        console.log('Using default health tips');
      }
    };

    fetchTips();
  }, []);

  const SNAP_WIDTH = CARD_WIDTH; // Card width for snapping

  const handleScroll = (event: any) => {
    const offsetX = event.nativeEvent.contentOffset.x;
    const index = Math.round(offsetX / (SNAP_WIDTH + CARD_GAP));
    setCurrentIndex(Math.max(0, Math.min(index, tips.length - 1)));
  };

  const scrollToIndex = (index: number) => {
    scrollViewRef.current?.scrollTo({ x: index * (SNAP_WIDTH + CARD_GAP), animated: true });
    setCurrentIndex(index);
  };

  return (
    <View style={styles.card}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.headerIcon}>
            <Lightbulb size={16} {...({ color: '#f59e0b' } as any)} />
          </View>
          <Text style={styles.headerTitle}>Health Tips</Text>
        </View>
        <Text style={styles.swipeHint}>Swipe →</Text>
      </View>

      {/* Horizontal Scrolling Tips */}
      <ScrollView
        ref={scrollViewRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={handleScroll}
        snapToInterval={SNAP_WIDTH + CARD_GAP}
        snapToAlignment="start"
        decelerationRate="fast"
        contentContainerStyle={styles.scrollContent}
      >
        {tips.map((tip, index) => {
          const IconComponent = iconMap[tip.icon] || Heart;
          return (
            <View key={tip.id} style={[styles.tipCard, { width: CARD_WIDTH }]}>
              <View style={[styles.iconBadge, { backgroundColor: tip.bgColor }]}>
                <IconComponent size={20} {...({ color: tip.color } as any)} />
              </View>
              <View style={styles.textContent}>
                <View style={styles.titleRow}>
                  <Text style={styles.tipTitle} numberOfLines={1}>{tip.title}</Text>
                  <View style={[styles.categoryBadge, { backgroundColor: tip.bgColor }]}>
                    <Text style={[styles.categoryText, { color: tip.color }]}>{tip.category}</Text>
                  </View>
                </View>
                <Text style={styles.tipText} numberOfLines={2}>{tip.tip}</Text>
              </View>
            </View>
          );
        })}
      </ScrollView>

      {/* Progress Dots */}
      <View style={styles.dotsContainer}>
        {tips.map((_, index) => (
          <TouchableOpacity
            key={index}
            onPress={() => scrollToIndex(index)}
            style={[
              styles.dot,
              index === currentIndex && styles.dotActive,
            ]}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    paddingTop: 14,
    paddingBottom: 12,
    marginBottom: 16,
    shadowColor: '#64748b',
    shadowOpacity: 0.08,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
    paddingHorizontal: 16,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerIcon: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: '#fffbeb',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0f172a',
  },
  swipeHint: {
    fontSize: 11,
    color: '#94a3b8',
    fontWeight: '600',
  },
  scrollContent: {
    paddingHorizontal: CARD_PADDING,
  },
  tipCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    borderRadius: 14,
    padding: 12,
    marginRight: CARD_GAP,
    gap: 10,
  },
  iconBadge: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textContent: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 3,
  },
  tipTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1e293b',
    flex: 1,
  },
  categoryBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 5,
  },
  categoryText: {
    fontSize: 9,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  tipText: {
    fontSize: 12,
    color: '#64748b',
    lineHeight: 16,
  },
  dotsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 10,
    gap: 4,
  },
  dot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: '#e2e8f0',
  },
  dotActive: {
    width: 14,
    backgroundColor: '#3b82f6',
  },
});
