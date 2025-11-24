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
};

export default function Header({ userName = 'Maria', onNotificationsPress, profilePicture }: Props) {
  const [imageError, setImageError] = useState(false);
  const profilePictureUrl = useMemo(() => getProfilePictureUrl(profilePicture), [profilePicture]);
  const showSilhouette = !profilePictureUrl || imageError;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.header}>
        <View style={styles.profileContainer}>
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
        </View>
        <View style={styles.actions}>
          <NotificationPopover />
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    backgroundColor: '#f8fafc',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12, // Reduced vertical padding
    backgroundColor: 'transparent',
  },
  profileContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 2,
    borderColor: '#ffffff',
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    backgroundColor: '#D1D5DB',
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
  },
  silhouetteContainer: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  avatarImage: {
    width: 44,
    height: 44,
    borderRadius: 22,
  },
  welcomeTextContainer: {
    justifyContent: 'center',
  },
  welcomeLabel: {
    fontSize: 13,
    color: '#64748b',
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  userName: {
    fontSize: 18,
    fontWeight: '800',
    color: '#1e293b',
    letterSpacing: -0.5,
  },
  actions: { flexDirection: 'row', alignItems: 'center' },
});


