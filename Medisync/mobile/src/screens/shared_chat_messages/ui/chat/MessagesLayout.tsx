import React, { useEffect, useMemo, useState, useRef } from 'react';
import { View, Text, TextInput, TouchableOpacity, ActivityIndicator, FlatList, Platform, StyleSheet, ScrollView, Image } from 'react-native';
import type { Contact } from '../../types/chat.types';
import ChatSettingsModal from '../settings/ChatSettingsModal';
import { Ionicons } from '@expo/vector-icons';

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
  currentUserId?: string; // Current user ID to determine if last message was sent by current user
}

export default function MessagesLayout(props: Props) {
  const { userName, initials, loading, searchQuery, onSearchChange, contacts, conversations, onSelect, formatTimeAgo, currentUserId } = props;
  const [settingsVisible, setSettingsVisible] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0); // Force re-render when contacts update
  const prevContactsHashRef = useRef<string>('');

  // Always show all contacts (doctors + staff), but sort so active conversations appear first
  const data = useMemo(() => {
    // Deduplicate contacts by ID to prevent duplicate keys
    const contactMap = new Map<string, any>();
    contacts.forEach(contact => {
      const key = `${contact.role || ''}_${contact.id}`;
      if (!contactMap.has(key)) {
        contactMap.set(key, contact);
      } else {
        // If duplicate exists, prefer the one with more recent lastMessageTime
        const existing = contactMap.get(key);
        const existingTime = existing?.lastMessageTime ? new Date(existing.lastMessageTime).getTime() : 0;
        const newTime = contact?.lastMessageTime ? new Date(contact.lastMessageTime).getTime() : 0;
        if (newTime > existingTime) {
          contactMap.set(key, contact);
        }
      }
    });
    
    const list = Array.from(contactMap.values());
    list.sort((a: any, b: any) => {
      const ta = a?.lastMessageTime ? new Date(a.lastMessageTime).getTime() : 0;
      const tb = b?.lastMessageTime ? new Date(b.lastMessageTime).getTime() : 0;
      if (tb !== ta) return tb - ta; // Newest conversations first
      const an = `${a.first_name || ''} ${a.last_name || ''}`.trim().toLowerCase();
      const bn = `${b.first_name || ''} ${b.last_name || ''}`.trim().toLowerCase();
      return an.localeCompare(bn);
    });
    // Filter out contacts with no messages (no lastMessage and no lastMessageTime)
    // But keep them if they're in the contacts list (so users can still start new conversations)
    return list;
  }, [contacts, refreshKey]);

  // Force re-sort when contacts data changes
  useEffect(() => {
    // Create a hash of contact IDs and last message times to detect changes
    const contactsHash = contacts.map(c => `${c.id}-${c.lastMessageTime || ''}-${c.lastMessage || ''}-${c.lastMessageSenderId || ''}-${c.unreadCount || 0}`).join('|');
    
    // Only update if hash actually changed
    if (contactsHash !== prevContactsHashRef.current) {
      prevContactsHashRef.current = contactsHash;
      setRefreshKey(prev => prev + 1);
    }
  }, [contacts]);

  // Listen for contacts refresh events to force re-render
  useEffect(() => {
    const handleRefresh = () => {
      setRefreshKey(prev => prev + 1);
    };

    // Web
    if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
      window.addEventListener('contacts:refresh', handleRefresh);
    }
    // Native
    try {
      // @ts-ignore
      const RN = require('react-native');
      if (RN?.DeviceEventEmitter?.addListener) {
        const sub = RN.DeviceEventEmitter.addListener('contacts:refresh', handleRefresh);
        return () => {
          if (typeof window !== 'undefined' && typeof window.removeEventListener === 'function') {
            window.removeEventListener('contacts:refresh', handleRefresh);
          }
          sub?.remove?.();
        };
      }
    } catch {}

    return () => {
      if (typeof window !== 'undefined' && typeof window.removeEventListener === 'function') {
        window.removeEventListener('contacts:refresh', handleRefresh);
      }
    };
  }, []);

  // Quick carousel can still show the most recent 12 items from the sorted list
  const carousel = data.slice(0, 12);


  // Force re-render every minute to keep relative time fresh (e.g., "Just now" → "2m ago")
  useEffect(() => {
    const id = setInterval(() => {
      // no-op: change state by toggling a dummy update
      // We can trigger re-render by updating a ref-less state if needed; simplest is forcing state update
      // but to keep clean, just call setSettingsVisible to same value doesn't re-render; so use a dummy state
    }, 60000);
    return () => clearInterval(id);
  }, []);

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
          extraData={refreshKey}
          renderItem={({ item }) => (
            <TouchableOpacity onPress={() => onSelect(item)} style={styles.contactRow}>
              <View style={styles.contactAvatar}>
                <Text style={styles.contactAvatarText}>{`${item.first_name?.[0] || ''}${item.last_name?.[0] || ''}`.toUpperCase()}</Text>
              </View>
              <View style={{ flex: 1 }}>
                {(() => {
                  // Determine if last message was sent by current user
                  const lastMessageByMe = currentUserId && item.lastMessageSenderId && String(item.lastMessageSenderId) === String(currentUserId);
                  // Apply bold only if: receiver sent it AND it's unread. If I sent it, always gray.
                  const isUnread = !lastMessageByMe && item.unreadCount && item.unreadCount > 0;
                  
                  return (
                    <>
                      <Text style={[styles.contactName, isUnread ? styles.contactNameUnread : styles.contactNameRead]}>
                  {`${item.first_name || ''} ${item.last_name || ''}`.trim() || 'Unknown'}
                </Text>
                {item.lastMessage ? (
                        <Text numberOfLines={1} style={isUnread ? styles.contactLastMessageUnread : styles.contactLastMessageRead}>
                    {item.lastMessage}
                  </Text>
                ) : (
                  <Text numberOfLines={1} style={styles.contactLastMessageRead}>No messages yet</Text>
                )}
                    </>
                  );
                })()}
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                {(() => {
                  const lastMessageByMe = currentUserId && item.lastMessageSenderId && String(item.lastMessageSenderId) === String(currentUserId);
                  const isUnread = !lastMessageByMe && item.unreadCount && item.unreadCount > 0;
                  
                  return (
                    <>
                      <Text style={isUnread ? styles.timeAgoUnread : styles.timeAgo}>{formatTimeAgo(item.lastMessageTime) || 'No messages'}</Text>
                      {item.unreadCount && item.unreadCount > 0 ? (
                  <View style={styles.unreadBadge}><Text style={styles.unreadBadgeText}>{item.unreadCount}</Text></View>
                ) : null}
                    </>
                  );
                })()}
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
    fontWeight: '700',
    fontSize: 16,
  },
  contactNameUnread: {
    color: '#0f172a',
    fontWeight: '800',
  },
  contactNameRead: {
    color: '#0f172a',
    fontWeight: '600',
  },
  contactEmail: {
    color: '#64748b',
    fontSize: 13,
    marginTop: 2,
  },
  contactLastMessage: {
    fontSize: 13,
    marginTop: 4,
  },
  contactLastMessageUnread: {
    color: '#0f172a',
    fontWeight: '600',
    opacity: 1,
  },
  contactLastMessageRead: {
    color: '#64748b',
    fontWeight: '400',
    opacity: 0.9,
  },
  timeAgo: {
    color: '#64748b',
    fontSize: 12,
    marginBottom: 2,
  },
  timeAgoUnread: {
    color: '#3b82f6',
    fontSize: 12,
    marginBottom: 2,
    fontWeight: '600',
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
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(59,130,246,0.08)',
    gap: 12,
  },
  avatarImg: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  avatarInitials: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#1d4ed8',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#3b82f6',
    shadowOpacity: 0.12,
    shadowRadius: 6,
  },
  avatarInitialsText: {
    color: 'white',
    fontWeight: '700',
    fontSize: 18,
  },
  avatarFallback: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#f3f4f6',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#cbd5e1',
    shadowOpacity: 0.12,
    shadowRadius: 6,
  },
  rowContent: {
    flex: 1,
  },
  name: {
    color: '#0f172a',
    fontWeight: '700',
    fontSize: 16,
  },
  preview: {
    color: '#64748b',
    fontSize: 13,
    marginTop: 2,
    opacity: 0.8,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#3b82f6',
    marginLeft: 8,
  },
});
