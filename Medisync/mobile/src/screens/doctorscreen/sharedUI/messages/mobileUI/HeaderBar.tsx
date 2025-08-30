import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform, Image } from 'react-native';

type Props = {
  title?: string;
  userInitials?: string;
  userProfilePictureUrl?: string;
  onMenuPress?: () => void;
  onAvatarPress?: () => void;
};

export default function HeaderBar({ title = 'Patient Messages', userInitials, userProfilePictureUrl, onMenuPress, onAvatarPress }: Props) {
  return (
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
  );
}

const styles = StyleSheet.create({
  header: {
    backgroundColor: '#3b82f6',
    paddingTop: 60,
    paddingBottom: 20,
    paddingHorizontal: 20,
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
  menuButton: { padding: 8 },
  menuIcon: { fontSize: 24, color: '#ffffff', fontWeight: '600' },
  title: { fontSize: 20, fontWeight: '700', color: '#ffffff', letterSpacing: 1 },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#ffffff',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: { color: '#3b82f6', fontWeight: '700', fontSize: 14 },
  avatarImage: {
    width: 36,
    height: 36,
    borderRadius: 18,
  },
});


