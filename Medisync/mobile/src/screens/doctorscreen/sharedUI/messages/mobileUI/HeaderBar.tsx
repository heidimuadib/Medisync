import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

type Props = {
  title?: string;
  userInitials?: string;
  userProfilePictureUrl?: string;
  onMenuPress?: () => void;
  onAvatarPress?: () => void;
};

export default function HeaderBar({ title = 'Patient Messages', userInitials, userProfilePictureUrl, onMenuPress, onAvatarPress }: Props) {
  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <TouchableOpacity
          style={[styles.menuButton, Platform.OS === 'web' && { cursor: 'pointer' } as any]}
          onPress={onMenuPress}
          {...(Platform.OS === 'web' && { role: 'button', tabIndex: 0 })}
        >
          <Text style={styles.menuIcon}>☰</Text>
        </TouchableOpacity>
        <Text style={styles.title}>{title}</Text>
        <TouchableOpacity
          style={[styles.avatar, Platform.OS === 'web' && { cursor: 'pointer' } as any]}
          onPress={onAvatarPress}
          {...(Platform.OS === 'web' && { role: 'button', tabIndex: 0 })}
        >
          {userProfilePictureUrl ? (
            <Image source={{ uri: userProfilePictureUrl }} style={styles.avatarImage} />
          ) : (
            <Text style={styles.avatarText}>{userInitials}</Text>
          )}
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    backgroundColor: '#3b82f6',
  },
  header: {
    backgroundColor: '#3b82f6',
    marginTop: 60,
    paddingTop: 20,
    paddingBottom: 26,
    paddingHorizontal: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 8,
  },
  menuButton: { padding: 12 },
  menuIcon: { fontSize: 28, color: '#ffffff', fontWeight: '600' },
  title: { fontSize: 22, fontWeight: '700', color: '#ffffff', letterSpacing: 1 },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#ffffff',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: { color: '#3b82f6', fontWeight: '700', fontSize: 16 },
  avatarImage: {
    width: 50,
    height: 50,
    borderRadius: 25,
  },
});


