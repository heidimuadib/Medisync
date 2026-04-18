import React from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  Dimensions, 
  Platform, 
  TouchableOpacity,
  StatusBar
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { HeartPulse, Pill, Syringe, Stethoscope, ArrowRight, User, Shield, Activity } from 'lucide-react-native';
import { GsPharmaLogo } from '../sharedUI';
import Animated, { 
  useSharedValue, 
  useAnimatedStyle, 
  withRepeat, 
  withTiming, 
  withDelay,
  Easing 
} from 'react-native-reanimated';

const { width, height } = Dimensions.get('window');

export default function GetStartedScreen() {
  const navigation = useNavigation();

  const handleNavigate = (screen: string) => {
    navigation.navigate(screen);
  };

  // Animation values for floating blobs
  const blob1Pos = useSharedValue(0);
  const blob2Pos = useSharedValue(0);

  React.useEffect(() => {
    blob1Pos.value = withRepeat(
      withTiming(1, { duration: 4000, easing: Easing.inOut(Easing.sin) }),
      -1,
      true
    );
    blob2Pos.value = withRepeat(
      withDelay(1000, withTiming(1, { duration: 5000, easing: Easing.inOut(Easing.sin) })),
      -1,
      true
    );
  }, []);

  const animatedBlob1 = useAnimatedStyle(() => ({
    transform: [
      { translateY: blob1Pos.value * 20 },
      { translateX: Math.sin(blob1Pos.value * Math.PI) * 10 }
    ]
  }));

  const animatedBlob2 = useAnimatedStyle(() => ({
    transform: [
      { translateY: blob2Pos.value * -30 },
      { translateX: Math.cos(blob2Pos.value * Math.PI) * 15 }
    ]
  }));

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      
      {/* Background Gradient */}
      <LinearGradient
        colors={['#040914', '#0a1128', '#070d1a']}
        style={StyleSheet.absoluteFill}
      />

      {/* Floating Animated Blobs (Glassmorphic) */}
      <Animated.View style={[styles.blob, styles.blob1, animatedBlob1]} />
      <Animated.View style={[styles.blob, styles.blob2, animatedBlob2]} />

      {/* Decorative Icons */}
      {/* @ts-ignore */}
      <HeartPulse color="rgba(59, 130, 246, 0.08)" size={180} style={styles.bgIcon1} />
      {/* @ts-ignore */}
      <Stethoscope color="rgba(139, 92, 246, 0.05)" size={140} style={styles.bgIcon2} />
      {/* @ts-ignore */}
      <Activity color="rgba(20, 184, 166, 0.06)" size={120} style={styles.bgIcon3} />

      <View style={styles.content}>
        {/* Header / Logo */}
        <View style={styles.header}>
          <GsPharmaLogo size={64} />
          <View style={styles.badge}>
            <Text style={styles.badgeText}>🔥 GSY Pharma Ecosystem</Text>
          </View>
        </View>

        {/* Hero Text */}
        <View style={styles.heroSection}>
          <Text style={styles.title}>
            Intelligent Care,{'\n'}
            <Text style={styles.gradientText}>Seamless Operations</Text>
          </Text>
          <Text style={styles.subtitle}>
            MediSync by GSY Pharma unifies queue management, medical records, and telemedicine into one breathtaking platform.
          </Text>
        </View>

        {/* Feature Cards (Mini) */}
        <View style={styles.featuresRow}>
          <View style={styles.featureMiniCard}>
            <View style={[styles.iconBox, { borderColor: '#3b82f6' }]}>
              {/* @ts-ignore */}
              <User size={20} color="#3b82f6" />
            </View>
            <Text style={styles.featureText}>Patient Centric</Text>
          </View>
          <View style={styles.featureMiniCard}>
            <View style={[styles.iconBox, { borderColor: '#8b5cf6' }]}>
              {/* @ts-ignore */}
              <Shield size={20} color="#8b5cf6" />
            </View>
            <Text style={styles.featureText}>Secure Care</Text>
          </View>
          <View style={styles.featureMiniCard}>
            <View style={[styles.iconBox, { borderColor: '#14b8a6' }]}>
              {/* @ts-ignore */}
              <Activity size={20} color="#14b8a6" />
            </View>
            <Text style={styles.featureText}>Fast Vitals</Text>
          </View>
        </View>

        {/* Action Buttons */}
        <View style={styles.footer}>
          <TouchableOpacity 
            style={styles.primaryButton}
            onPress={() => handleNavigate('Register')}
            activeOpacity={0.8}
          >
            <LinearGradient
              colors={['#3b82f6', '#2563eb']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.gradientButton}
            >
              <Text style={styles.primaryButtonText}>Get Started</Text>
              {/* @ts-ignore */}
              <ArrowRight size={20} color="white" />
            </LinearGradient>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.secondaryButton}
            onPress={() => handleNavigate('Login')}
            activeOpacity={0.7}
          >
            <Text style={styles.secondaryButtonText}>Access Portal</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#040914',
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 60,
    paddingBottom: 40,
    justifyContent: 'space-between',
    zIndex: 10,
  },
  header: {
    alignItems: 'center',
    marginTop: 20,
  },
  badge: {
    marginTop: 20,
    backgroundColor: 'rgba(59, 130, 246, 0.1)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(59, 130, 246, 0.2)',
  },
  badgeText: {
    color: '#3b82f6',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  heroSection: {
    marginTop: 40,
  },
  title: {
    fontSize: width * 0.1,
    fontWeight: '800',
    color: 'white',
    lineHeight: 44,
    letterSpacing: -1,
  },
  gradientText: {
    color: '#3b82f6',
    // In React Native we don't have text-gradient easily without SVG, 
    // but we can use a primary color that stands out.
  },
  subtitle: {
    fontSize: 16,
    color: '#94a3b8',
    marginTop: 16,
    lineHeight: 24,
    maxWidth: '90%',
  },
  featuresRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 30,
  },
  featureMiniCard: {
    alignItems: 'center',
    flex: 1,
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  featureText: {
    color: '#94a3b8',
    fontSize: 11,
    fontWeight: '600',
  },
  footer: {
    gap: 16,
    marginBottom: 20,
  },
  primaryButton: {
    borderRadius: 16,
    height: 60,
    overflow: 'hidden',
    shadowColor: '#3b82f6',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 8,
  },
  gradientButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  primaryButtonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: '700',
    marginRight: 8,
  },
  secondaryButton: {
    height: 60,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
  },
  secondaryButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  blob: {
    position: 'absolute',
    width: 300,
    height: 300,
    borderRadius: 150,
  },
  blob1: {
    top: -50,
    right: -100,
    backgroundColor: 'rgba(59, 130, 246, 0.15)',
  },
  blob2: {
    bottom: 100,
    left: -150,
    backgroundColor: 'rgba(139, 92, 246, 0.12)',
  },
  bgIcon1: {
    position: 'absolute',
    top: height * 0.2,
    right: -40,
    transform: [{ rotate: '-15deg' }],
  },
  bgIcon2: {
    position: 'absolute',
    bottom: height * 0.15,
    left: -20,
    transform: [{ rotate: '15deg' }],
  },
  bgIcon3: {
    position: 'absolute',
    top: height * 0.45,
    left: width * 0.5,
  }
});
