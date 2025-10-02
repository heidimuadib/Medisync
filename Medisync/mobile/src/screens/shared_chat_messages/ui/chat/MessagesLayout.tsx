import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ActivityIndicator, FlatList, Platform, StyleSheet, ScrollView } from 'react-native';
import type { Contact } from '../../types/chat.types';
import ChatSettingsModal from '../settings/ChatSettingsModal';

interface Props {
  userName?: string;
  initials?: string;
  loading?: boolean;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  contacts: Contact[];
  conversations: Contact[];
  onSelect: (c: Contact) => void;
  formatTimeAgo: (iso?: string) => string;
}

export default function MessagesLayout(props: Props) {
  const { userName, initials, loading, searchQuery, onSearchChange, contacts, conversations, onSelect, formatTimeAgo } = props;
  const [settingsVisible, setSettingsVisible] = useState(false);
  const data = conversations.length ? conversations : contacts;
  const carousel = (conversations.length ? conversations : contacts).slice(0, 12);

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.menuButton} onPress={() => setSettingsVisible(true)}>
          <Text style={styles.menuIcon}>☰</Text>
        </TouchableOpacity>
        <View style={styles.titleContainer}>
          <Text style={styles.title}>Messages</Text>
        </View>
      </View>

      {/* Search */}
      <View style={styles.searchWrap}>
        <TextInput
          value={searchQuery}
          onChangeText={onSearchChange}
          placeholder="Search"
          placeholderTextColor="#64748b"
          style={styles.searchInput}
        />
      </View>

      {/* Quick Carousel */}
      <View style={styles.carouselWrap}>
        {carousel.length ? <Text style={styles.recentTitle}>Recent</Text> : null}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.carouselContent}>
          {carousel.map((item) => (
            <TouchableOpacity key={`${item.role || 'ANY'}_${item.id}`} onPress={() => onSelect(item)} style={styles.carouselItem}>
              <View style={styles.carouselAvatar}>
                <Text style={styles.carouselAvatarText}>{`${item.first_name?.[0] || ''}${item.last_name?.[0] || ''}`.toUpperCase() || '?'}</Text>
              </View>
              <Text numberOfLines={1} style={styles.carouselName}>{item.first_name || 'Unknown'}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>
      {/* Body */}
      {loading ? (
        <View style={styles.loadingWrap}>
          <ActivityIndicator size="large" color="#3b82f6" />
          <Text style={styles.loadingText}>Loading…</Text>
        </View>
      ) : (
        <FlatList
          data={data}
          keyExtractor={item => `${item.role || ''}_${item.id}`}
          renderItem={({ item }) => (
            <TouchableOpacity onPress={() => onSelect(item)} style={styles.contactRow}>
              <View style={styles.contactAvatar}>
                <Text style={styles.contactAvatarText}>{`${item.first_name?.[0] || ''}${item.last_name?.[0] || ''}`.toUpperCase()}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.contactName}>{`${item.first_name || ''} ${item.last_name || ''}`.trim() || 'Unknown'}</Text>
                <Text style={styles.contactEmail}>{item.email || 'No email'}</Text>
                {item.lastMessage ? (
                  <Text numberOfLines={1} style={styles.contactLastMessage}>{item.lastMessage}</Text>
                ) : null}
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={styles.timeAgo}>{formatTimeAgo(item.lastMessageTime) || 'No messages'}</Text>
                {item.unreadCount ? (
                  <View style={styles.unreadBadge}><Text style={styles.unreadBadgeText}>{item.unreadCount}</Text></View>
                ) : null}
              </View>
            </TouchableOpacity>
          )}
          style={{ flex: 1 }}
        />
      )}

      {/* Settings Modal */}
      <ChatSettingsModal
        visible={settingsVisible}
        onClose={() => setSettingsVisible(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.25)',
    borderRadius: 0,
    borderWidth: 0,
    borderColor: 'transparent',
    padding: 16,
    margin: 0,
    shadowColor: 'transparent',
    shadowOpacity: 0,
    shadowRadius: 0,
    shadowOffset: { width: 0, height: 0 },
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    paddingVertical: 8,
  },
  menuButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(59, 130, 246, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuIcon: {
    fontSize: 18,
    color: '#3b82f6',
    fontWeight: '600',
  },
  titleContainer: {
    flex: 1,
    alignItems: 'flex-end',
    paddingRight: 8,
  },
  title: {
    color: '#0f172a',
    fontWeight: '800',
    fontSize: 20,
    letterSpacing: -0.5,
  },
  userName: {
    color: '#64748b',
    fontSize: 13,
    marginTop: 2,
  },
  carouselWrap: {
    marginBottom: 12,
  },
  recentTitle: {
    color: '#64748b',
    fontSize: 12,
    marginLeft: 4,
    marginBottom: 8,
    letterSpacing: 0.3,
  },
  carouselContent: {
    paddingHorizontal: 0,
  },
  carouselItem: {
    alignItems: 'center',
    marginRight: 12,
  },
  carouselAvatar: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: '#1d4ed8',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#3b82f6',
    shadowOpacity: 0.12,
    shadowRadius: 6,
  },
  carouselAvatarText: {
    color: 'white',
    fontWeight: '800',
    fontSize: 18,
    letterSpacing: 1.2,
  },
  carouselName: {
    maxWidth: 64,
    color: '#0f172a',
    fontSize: 12,
    marginTop: 6,
  },
  searchWrap: {
    marginBottom: 12,
  },
  searchInput: {
    backgroundColor: 'rgba(255,255,255,0.5)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e0e7ef',
    color: '#0f172a',
    paddingVertical: Platform.OS === 'web' ? 8 : 10,
    paddingHorizontal: 14,
    fontSize: 16,
  },
  loadingWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    color: '#64748b',
    marginTop: 8,
  },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(59,130,246,0.08)',
    gap: 12,
  },
  contactAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#1d4ed8',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
    shadowColor: '#3b82f6',
    shadowOpacity: 0.12,
    shadowRadius: 6,
  },
  contactAvatarText: {
    color: 'white',
    fontWeight: '700',
    fontSize: 18,
  },
  contactName: {
    color: '#0f172a',
    fontWeight: '700',
    fontSize: 16,
  },
  contactEmail: {
    color: '#64748b',
    fontSize: 13,
    marginTop: 2,
  },
  contactLastMessage: {
    color: '#0f172a',
    fontSize: 13,
    marginTop: 4,
    opacity: 0.8,
  },
  timeAgo: {
    color: '#64748b',
    fontSize: 12,
    marginBottom: 2,
  },
  unreadBadge: {
    backgroundColor: '#3b82f6',
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 2,
    marginTop: 4,
    alignSelf: 'flex-end',
  },
  unreadBadgeText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '700',
  },
});
