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

import AsyncStorage from '@react-native-async-storage/async-storage';

export default function GetStartedScreen() {
  const navigation = useNavigation();

  const handleNavigate = async (screen: string) => {
    try {
      await AsyncStorage.setItem('has_seen_onboarding', 'true');
    } catch (error) {
      console.error('Error saving onboarding status:', error);
    }
    // @ts-ignore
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
      <StatusBar barStyle="dark-content" />
      
      {/* Background Gradient */}
      <LinearGradient
        colors={['#F8FAFC', '#EFF6FF', '#F1F5F9']}
        style={StyleSheet.absoluteFill}
      />

      {/* Floating Animated Blobs (Glassmorphic) */}
      <Animated.View style={[styles.blob, styles.blob1, animatedBlob1]} />
      <Animated.View style={[styles.blob, styles.blob2, animatedBlob2]} />

      {/* Decorative Icons */}
      {/* @ts-ignore */}
      <HeartPulse color="rgba(37, 99, 235, 0.05)" size={180} style={styles.bgIcon1} />
      {/* @ts-ignore */}
      <Stethoscope color="rgba(124, 58, 237, 0.04)" size={140} style={styles.bgIcon2} />
      {/* @ts-ignore */}
      <Activity color="rgba(13, 148, 136, 0.04)" size={120} style={styles.bgIcon3} />

      <View style={styles.content}>
        {/* Header / Logo */}
        <View style={styles.header}>
          <GsPharmaLogo size={72} />
          <Text style={styles.clinicName}>GSY Pharma</Text>
          <Text style={styles.clinicTagline}>Clinic Management System</Text>
        </View>

        {/* Hero Text */}
        <View style={styles.heroSection}>
          <Text style={styles.title}>
            Your Health,{'\n'}
            <Text style={styles.gradientText}>Our Priority</Text>
          </Text>
          <Text style={styles.subtitle}>
            Book appointments, manage your queue, access medical records, and connect with your doctor — all in one place.
          </Text>
        </View>

        {/* Feature Cards (Mini) */}
        <View style={styles.featuresRow}>
          <View style={styles.featureMiniCard}>
            <View style={[styles.iconBox, { borderColor: '#3b82f6', backgroundColor: '#eff6ff' }]}>
              {/* @ts-ignore */}
              <User size={20} color="#3b82f6" />
            </View>
            <Text style={styles.featureText}>Queue{'\n'}Management</Text>
          </View>
          <View style={styles.featureMiniCard}>
            <View style={[styles.iconBox, { borderColor: '#8b5cf6', backgroundColor: '#f5f3ff' }]}>
              {/* @ts-ignore */}
              <Shield size={20} color="#8b5cf6" />
            </View>
            <Text style={styles.featureText}>Medical{'\n'}Records</Text>
          </View>
          <View style={styles.featureMiniCard}>
            <View style={[styles.iconBox, { borderColor: '#14b8a6', backgroundColor: '#f0fdfa' }]}>
              {/* @ts-ignore */}
              <Stethoscope size={20} color="#14b8a6" />
            </View>
            <Text style={styles.featureText}>Online{'\n'}Consultation</Text>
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
              colors={['#2563EB', '#1D4ED8']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.gradientButton}
            >
              <Text style={styles.primaryButtonText}>Create Account</Text>
              {/* @ts-ignore */}
              <ArrowRight size={20} color="white" />
            </LinearGradient>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.secondaryButton}
            onPress={() => handleNavigate('Login')}
            activeOpacity={0.7}
          >
            <Text style={styles.secondaryButtonText}>Sign In</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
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
  clinicName: {
    marginTop: 16,
    fontSize: 26,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.5,
  },
  clinicTagline: {
    marginTop: 4,
    fontSize: 13,
    fontWeight: '600',
    color: '#64748B',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  heroSection: {
    marginTop: 40,
  },
  title: {
    fontSize: width * 0.1,
    fontWeight: '800',
    color: '#0F172A',
    lineHeight: 44,
    letterSpacing: -1,
  },
  gradientText: {
    color: '#2563EB',
  },
  subtitle: {
    fontSize: 16,
    color: '#475569',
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
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  featureText: {
    color: '#64748B',
    fontSize: 11,
    fontWeight: '600',
    textAlign: 'center',
    lineHeight: 15,
  },
  footer: {
    gap: 16,
    marginBottom: 20,
  },
  primaryButton: {
    borderRadius: 16,
    height: 60,
    overflow: 'hidden',
    shadowColor: '#2563EB',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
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
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  secondaryButtonText: {
    color: '#1E293B',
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
    backgroundColor: 'rgba(37, 99, 235, 0.08)',
  },
  blob2: {
    bottom: 100,
    left: -150,
    backgroundColor: 'rgba(124, 58, 237, 0.06)',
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
