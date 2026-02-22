import React, { useState, useMemo } from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { User } from 'lucide-react-native';
import { NotificationPopover } from '../NotificationPopover';
import { getProfilePictureUrl } from '../../../../../services/userService';

type Props = {
  userName?: string;
  onNotificationsPress?: () => void;
  profilePicture?: string;
  onProfilePress?: () => void;
};

export default function Header({ userName = 'Maria', onNotificationsPress, profilePicture, onProfilePress }: Props) {
  const [imageError, setImageError] = useState(false);
  const profilePictureUrl = useMemo(() => getProfilePictureUrl(profilePicture), [profilePicture]);
  const showSilhouette = !profilePictureUrl || imageError;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity 
          style={styles.profileContainer}
          onPress={onProfilePress}
          activeOpacity={0.7}
          disabled={!onProfilePress}
        >
          <View style={styles.avatar}>
            {showSilhouette ? (
              <View style={styles.silhouetteContainer}>
                <View style={{ marginTop: 44 * 0.15 }}>
                  <User
                    size={44 * 0.85}
                    {...({ color: '#FFFFFF', fill: '#FFFFFF', strokeWidth: 0 } as any)}
                  />
                </View>
              </View>
            ) : (
              <Image
                source={{ uri: profilePictureUrl }}
                style={styles.avatarImage}
                onError={() => setImageError(true)}
              />
            )}
          </View>
          <View style={styles.welcomeTextContainer}>
            <Text style={styles.welcomeLabel}>Welcome back,</Text>
            <Text style={styles.userName}>{userName}</Text>
          </View>
        </TouchableOpacity>
        <View style={styles.actions}>
          <NotificationPopover />
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    backgroundColor: '#F0F4F8',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 14,
    backgroundColor: '#F0F4F8',
  },
  profileContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#ffffff',
    shadowColor: '#3b82f6',
    shadowOpacity: 0.2,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    backgroundColor: '#3b82f6',
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 4,
  },
  silhouetteContainer: {
    width: 48,
    height: 48,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  avatarImage: {
    width: 48,
    height: 48,
    borderRadius: 16,
  },
  welcomeTextContainer: {
    justifyContent: 'center',
  },
  welcomeLabel: {
    fontSize: 14,
    color: '#64748b',
    fontWeight: '600',
  },
  userName: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0f172a',
    letterSpacing: -0.5,
  },
  actions: { flexDirection: 'row', alignItems: 'center' },
});


