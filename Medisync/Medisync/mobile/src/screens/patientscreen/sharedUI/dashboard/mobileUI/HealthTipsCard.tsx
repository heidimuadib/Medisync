import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Animated, useWindowDimensions, Platform } from 'react-native';
import { Lightbulb, Heart, Droplets, Moon, Apple, Dumbbell, Brain, Shield, Pill, Stethoscope, Activity, Eye, ChevronLeft, ChevronRight } from 'lucide-react-native';

// Styling constants moved inside the component to use useWindowDimensions() for better responsiveness on Web/Tablet.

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
    tip: 'Vitamin C, zinc, and daily handwashing protect against seasonal illness.',
    category: 'Immunity',
  },
  {
    id: 8,
    icon: 'Eye',
    color: '#6366f1',
    bgColor: '#eef2ff',
    title: 'Screen Breaks',
    tip: 'Follow the 20-20-20 rule: look 20 feet away for 20 seconds every 20 minutes.',
    category: 'Eyes',
  },
  {
    id: 9,
    icon: 'Stethoscope',
    color: '#3b82f6',
    bgColor: '#eff6ff',
    title: 'Regular Checkups',
    tip: 'Preventive care is key. Don\'t wait for symptoms to visit your doctor.',
    category: 'Health',
  },
  {
    id: 10,
    icon: 'Activity',
    color: '#10b981',
    bgColor: '#ecfdf5',
    title: 'Posture Matters',
    tip: 'Keep your spine aligned while sitting to prevent back and neck pain.',
    category: 'Posture',
  },
  {
    id: 11,
    icon: 'Moon',
    color: '#6366f1',
    bgColor: '#eef2ff',
    title: 'Digital Detox',
    tip: 'Put away all screens 30 minutes before bed to allow your brain to prepare for sleep.',
    category: 'Sleep',
  },
  {
    id: 12,
    icon: 'Apple',
    color: '#059669',
    bgColor: '#ecfdf5',
    title: 'Protein Boost',
    tip: 'Ensure your breakfast includes protein to stay full and focused throughout the morning.',
    category: 'Food',
  },
  {
    id: 13,
    icon: 'Brain',
    color: '#8b5cf6',
    bgColor: '#f5f3ff',
    title: 'Gratitude Journal',
    tip: 'Write down three things you are grateful for today to boost your mood and resilience.',
    category: 'Mindset',
  },
  {
    id: 14,
    icon: 'Dumbbell',
    color: '#ef4444',
    bgColor: '#fef2f2',
    title: 'Short Walks',
    tip: 'Take a 10-minute walk after lunch to aid digestion and keep your energy levels steady.',
    category: 'Fitness',
  },
  {
    id: 15,
    icon: 'Droplets',
    color: '#0ea5e9',
    bgColor: '#f0f9ff',
    title: 'Morning Water',
    tip: 'Start your day by drinking a glass of water to rehydrate your body after sleep.',
    category: 'Routine',
  }
];

// API is restored for dynamic, fresh content every time you log in.
const HEALTH_TIPS_API = 'https://health.gov/myhealthfinder/api/v3/topicsearch.json?lang=en&limit=5';

export default function HealthTipsCard() {
  const { width: windowWidth } = useWindowDimensions();
  const [tips, setTips] = useState(defaultTips);
  const [currentIndex, setCurrentIndex] = useState(0);
  const scrollViewRef = useRef<ScrollView>(null);

  // Responsive layout logic
  const isDesktop = windowWidth >= 768;
  const containerPadding = 20; 
  const contentPadding = 16;
  const cardGap = 16;
  
  // Calculate container width similar to the dashboard max-width logic
  const maxContentWidth = 1165; 
  const effectiveWindowWidth = Math.min(windowWidth, maxContentWidth);
  const usableWidth = effectiveWindowWidth - (containerPadding * 2);
  
  // Always show 1 card per view (Full Width) to stay focused on one tip at a time.
  const cardWidth = usableWidth;

  const scrollToIndex = (index: number) => {
    scrollViewRef.current?.scrollTo({ x: index * (cardWidth + cardGap), animated: true });
    setCurrentIndex(index);
  };

  const handleNext = () => {
    if (currentIndex < tips.length - 1) {
      scrollToIndex(currentIndex + 1);
    } else {
      // Loop back to start
      scrollToIndex(0);
    }
  };

  const handlePrev = () => {
    if (currentIndex > 0) {
      scrollToIndex(currentIndex - 1);
    } else {
      // Loop to end
      scrollToIndex(tips.length - 1);
    }
  };

  const handleScroll = (event: any) => {
    const offsetX = event.nativeEvent.contentOffset.x;
    const index = Math.round(offsetX / (cardWidth + cardGap));
    setCurrentIndex(Math.max(0, Math.min(index, tips.length - 1)));
  };

  // Enable mouse-wheel horizontal scroll for Web (non-touch screens)
  useEffect(() => {
    if (Platform.OS === 'web') {
      const scrollView = scrollViewRef.current as any;
      const hostNode = scrollView?.getScrollableNode?.() || scrollView?._node;
      
      if (hostNode) {
        const handleWheel = (e: WheelEvent) => {
          if (e.deltaY !== 0) {
            e.preventDefault();
            hostNode.scrollLeft += e.deltaY;
          }
        };
        
        hostNode.addEventListener('wheel', handleWheel, { passive: false });
        return () => hostNode.removeEventListener('wheel', handleWheel);
      }
    }
  }, [tips.length, cardWidth]); 

  // Rotate tips daily based on day of year to provide fresh content every day
  useEffect(() => {
    const fetchTips = async () => {
      try {
        const now = new Date();
        const startOfYear = new Date(now.getFullYear(), 0, 0);
        const dayOfYear = Math.floor((now.getTime() - startOfYear.getTime()) / (24 * 60 * 60 * 1000));
        
        // Initial setup with local rotated tips
        const startIndex = dayOfYear % defaultTips.length;
        const initialTips = [
          ...defaultTips.slice(startIndex),
          ...defaultTips.slice(0, startIndex),
        ];
        setTips(initialTips);

        // Fetch from MyHealthfinder API for infinite variety.
        // On Web (localhost/CORS issues), we use a proxy only if needed, or stick to local.
        // On Mobile, this fetch works directly without CORS issues.
        const topicId = 527 + (dayOfYear % 50); // Using a more stable range of topic IDs
        let url = `${HEALTH_TIPS_API}&topicId=${topicId}`;
        
        // Web CORS bypass for development if on browser
        if (Platform.OS === 'web' && window.location.hostname === 'localhost') {
           url = `https://api.allorigins.win/get?url=${encodeURIComponent(url)}`;
        }

        const response = await fetch(url);
        if (response.ok) {
          const rawData = await response.json();
          // allorigins wraps the response in a contents string
          const data = Platform.OS === 'web' ? JSON.parse(rawData.contents) : rawData;
          
          if (data?.Result?.Resources?.Resource?.length > 0) {
            const apiTips = data.Result.Resources.Resource.slice(0, 3).map((res: any, idx: number) => ({
              id: 1000 + idx,
              icon: ['Activity', 'Stethoscope', 'Pill', 'Heart', 'Shield'][idx % 5],
              color: ['#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#06b6d4'][idx % 5],
              bgColor: ['#ecfdf5', '#eff6ff', '#fffbeb', '#fef2f2', '#ecfeff'][idx % 5],
              title: res.Title?.length > 25 ? res.Title.substring(0, 22) + '...' : res.Title,
              tip: (res.Categories || res.Sections?.section[0]?.Title || 'Health Tip').substring(0, 100),
              category: 'Fresh Content',
            }));
            
            // Merge API tips at the front for maximum variety
            setTips(prev => [...apiTips, ...prev]);
          }
        }
      } catch (error) {
        // Silently use the local rotated tips if API is unreachable
        console.log('HealthTips: Using local database as fallback');
      }
    };

    fetchTips();
  }, []);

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

        {isDesktop ? (
          <View style={styles.navigationButtons}>
            <TouchableOpacity 
              onPress={handlePrev} 
              style={styles.navButton}
              activeOpacity={0.7}
            >
              <ChevronLeft size={16} {...({ color: '#64748b' } as any)} />
            </TouchableOpacity>
            
            <Text style={styles.navText}>Swipe</Text>
            
            <TouchableOpacity 
              onPress={handleNext} 
              style={styles.navButton}
              activeOpacity={0.7}
            >
              <ChevronRight size={16} {...({ color: '#64748b' } as any)} />
            </TouchableOpacity>
          </View>
        ) : (
          <Text style={styles.swipeHint}>Swipe →</Text>
        )}
      </View>

      {/* Horizontal Scrolling Tips */}
      <ScrollView
        ref={scrollViewRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={handleScroll}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        snapToInterval={cardWidth + cardGap}
        snapToAlignment="start"
        decelerationRate="fast"
        contentContainerStyle={[
          styles.scrollContent,
          isDesktop && { paddingHorizontal: 0 } // No extra horizontal padding needed on desktop if using layout width
        ]}
      >
        {tips.map((tip, index) => {
          const IconComponent = iconMap[tip.icon] || Heart;
          return (
            <View key={tip.id} style={[styles.tipCard, { width: cardWidth, marginRight: cardGap }]}>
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
  navigationButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f1f5f9',
    borderRadius: 12,
    paddingHorizontal: 4,
    paddingVertical: 2,
  },
  navButton: {
    padding: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#64748b',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginHorizontal: 4,
  },
  scrollContent: {
    paddingHorizontal: 16,
  },
  tipCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    borderRadius: 18,
    padding: 16,
    gap: 12,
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
