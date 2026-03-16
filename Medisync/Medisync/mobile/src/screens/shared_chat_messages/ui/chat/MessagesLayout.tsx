import React, { useEffect, useMemo, useState, useRef } from 'react';
import { View, Text, TextInput, TouchableOpacity, ActivityIndicator, FlatList, Platform, StyleSheet, ScrollView, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { Contact } from '../../types/chat.types';
import ChatSettingsModal from '../settings/ChatSettingsModal';
import { Ionicons } from '@expo/vector-icons';
import { User } from 'lucide-react-native';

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
  currentUserRole?: string; // NEW: Current user role to handle team logic
  staffSelector?: React.ReactNode; // Optional staff selector component for header
  selectedStaffId?: string; // For doctor: ID of selected staff member to treat as ONE entity
}

export default function MessagesLayout(props: Props) {
  const { userName, initials, loading, searchQuery, onSearchChange, contacts, conversations, onSelect, formatTimeAgo, currentUserId, currentUserRole, staffSelector, selectedStaffId } = props;
  const [settingsVisible, setSettingsVisible] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0); // Force re-render when contacts update
  const prevContactsHashRef = useRef<string>('');

  // Always show both conversations and contacts, prioritizing conversations first
  const data = useMemo(() => {
    const allItems = [...(conversations || []), ...(contacts || [])];
    // Deduplicate contacts by role_id to prevent duplicate keys
    const contactMap = new Map<string, any>();
    allItems.forEach(contact => {
      // Use role_id as key - each patient should appear once
      const key = `${contact.role || 'PATIENT'}_${contact.id}`;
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
    // Filter out contacts with no messages AND no lastMessageTime (but keep all patients for doctors)
    // But keep them if they're in the contacts list (so users can still start new conversations)
    return list;
  }, [contacts, conversations, refreshKey]);

  // Force re-sort when contacts data changes
  useEffect(() => {
    const src = (conversations && conversations.length ? conversations : contacts);
    // Create a hash of contact IDs and last message times to detect changes
    const contactsHash = src.map(c => `${c.id}-${c.lastMessageTime || ''}-${c.lastMessage || ''}-${c.lastMessageSenderId || ''}-${c.unreadCount || 0}`).join('|');

    // Only update if hash actually changed
    if (contactsHash !== prevContactsHashRef.current) {
      prevContactsHashRef.current = contactsHash;
      setRefreshKey(prev => prev + 1);
    }
  }, [contacts, conversations]);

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
    } catch { }

    return () => {
      if (typeof window !== 'undefined' && typeof window.removeEventListener === 'function') {
        window.removeEventListener('contacts:refresh', handleRefresh);
      }
    };
  }, []);

  // Quick carousel can still show the most recent 12 items from the sorted list
  const carousel = data.slice(0, 12);


  // Force re-render every minute to keep relative time fresh (e.g., "Just now" → "2m ago")
  const RootView = Platform.OS === 'web' ? View : SafeAreaView;

  return (
    <RootView style={styles.safeArea}>
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.titleContainer}>
            <Text style={styles.brandName}>GSY Pharma</Text>
          </View>
          {staffSelector && (
            <View style={styles.staffSelectorContainer}>
              {staffSelector}
            </View>
          )}
          <TouchableOpacity onPress={() => setSettingsVisible(true)} style={styles.settingsTrigger}>
            <Text style={styles.title}>Chats</Text>
          </TouchableOpacity>
        </View>

        {/* Search - Only show when there are contacts */}
        {data.length > 0 && (
          <View style={styles.searchWrap}>
            <TextInput
              value={searchQuery}
              onChangeText={onSearchChange}
              placeholder="Search"
              placeholderTextColor="#64748b"
              style={styles.searchInput}
            />
          </View>
        )}

        {/* Quick Carousel - Only show when there are contacts */}
        {data.length > 0 && (
          <View style={styles.carouselWrap}>
            {carousel.length ? <Text style={styles.recentTitle}>Recent</Text> : null}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.carouselContent}>
              {carousel.map((item) => (
                <TouchableOpacity key={`${item.role || 'PATIENT'}_${item.id}`} onPress={() => onSelect(item)} style={styles.carouselItem}>
                  <View style={styles.carouselAvatar}>
                    <View style={{ marginTop: 54 * 0.15 }}>
                      <User
                        size={54 * 0.85}
                        {...({ color: '#FFFFFF', fill: '#FFFFFF', strokeWidth: 0 } as any)}
                      />
                    </View>
                  </View>
                  <Text numberOfLines={1} style={styles.carouselName}>{item.first_name || 'Unknown'}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}

        {/* Loading state when staff is selected */}
        {loading && staffSelector && (
          <View style={styles.loadingWrap}>
            <ActivityIndicator size="large" color="#3b82f6" />
            <Text style={styles.loadingText}>Loading conversations...</Text>
          </View>
        )}

        {/* Empty state when no contacts */}
        {!loading && data.length === 0 && (
          <View style={styles.emptyStateContainer}>
            <Text style={styles.emptyStateText}>
              {staffSelector ? 'Select a staff member to view patient conversations' : 'No conversations yet'}
            </Text>
          </View>
        )}
        {/* Body - Only show when there are contacts */}
        {!loading && data.length > 0 && (
          <FlatList
            data={data}
            keyExtractor={item => `${item.role || 'PATIENT'}_${item.id}`}
            extraData={refreshKey}
            renderItem={({ item }) => (
              <TouchableOpacity
                onPress={() => onSelect(item)}
                style={[
                  styles.contactRow,
                  item.unreadCount > 0 && { backgroundColor: 'rgba(59,130,246,0.03)' }
                ]}
              >
                <View style={styles.contactAvatar}>
                  <View style={{ marginTop: 40 * 0.15 }}>
                    <User
                      size={40 * 0.85}
                      {...({ color: '#FFFFFF', fill: '#FFFFFF', strokeWidth: 0 } as any)}
                    />
                  </View>
                </View>
                <View style={[styles.rowContent, { marginLeft: 10 }]}>
                  <Text style={[
                      styles.name,
                      (() => {
                        const sId = String(item.lastMessageSenderId || '');
                        const pId = String(item.id || '');
                        const currId = String(currentUserId || '');
                        const cRole = String(currentUserRole || '').toUpperCase();
                        
                        const isLoggedAsTeam = cRole === 'DOCTOR' || cRole === 'STAFF';
                        
                        // It's outgoing if I sent it (my id matches sender id)
                        // OR if I am a team member and the message was NOT sent by the patient.
                        const isOutgoing = (currId !== '' && sId === currId) || (isLoggedAsTeam && sId !== '' && sId !== pId);
                        
                        // ONLY highlight as unread if there's actually an unread count and I didn't send it.
                        const showAsUnread = (item.unreadCount > 0) && !isOutgoing;
                        
                        return showAsUnread ? styles.contactNameUnread : styles.contactNameRead;
                      })()
                  ]} numberOfLines={1}>
                    {item.first_name || 'Unknown'} {item.last_name || ''}
                  </Text>
                  {item.lastMessage ? (
                    <Text style={(() => {
                      const sId = String(item.lastMessageSenderId || '');
                      const pId = String(item.id || '');
                      const currId = String(currentUserId || '');
                      const cRole = String(currentUserRole || '').toUpperCase();
                      const isLoggedAsTeam = cRole === 'DOCTOR' || cRole === 'STAFF';
                      
                      const isOutgoing = (currId !== '' && sId === currId) || (isLoggedAsTeam && sId !== '' && sId !== pId);
                      const showAsUnread = (item.unreadCount > 0) && !isOutgoing;
                      
                      return showAsUnread ? styles.contactLastMessageUnread : styles.contactLastMessageRead;
                    })()} numberOfLines={1}>
                      {(() => {
                        const sId = String(item.lastMessageSenderId || '');
                        const pId = String(item.id || '');
                        const currId = String(currentUserId || '');
                        const cRole = String(currentUserRole || '').toUpperCase();
                        const isLoggedAsTeam = cRole === 'DOCTOR' || cRole === 'STAFF';
                        
                        const isOutgoing = (currId !== '' && sId === currId) || (isLoggedAsTeam && sId !== '' && sId !== pId);
                        return isOutgoing ? `You: ${item.lastMessage}` : item.lastMessage;
                      })()}
                    </Text>
                  ) : (
                    <Text style={styles.preview} numberOfLines={1}>No messages yet</Text>
                  )}
                </View>
                <View style={{ alignItems: 'flex-end', minWidth: 60 }}>
                  <Text style={(() => {
                    const isUnread = item.unreadCount && item.unreadCount > 0;
                    return isUnread ? styles.timeAgoUnread : styles.timeAgo;
                  })()}>{formatTimeAgo(item.lastMessageTime) || 'No messages'}</Text>
                  {(() => {
                    // Only show unread badge if unreadCount > 0
                    const showBadge = item.unreadCount && item.unreadCount > 0;

                    return showBadge ? (
                      <View style={styles.unreadBadge}><Text style={styles.unreadBadgeText}>{item.unreadCount}</Text></View>
                    ) : null;
                  })()}
                </View>
                {item.unreadCount > 0 && (
                  <View style={styles.unreadDot} />
                )}
              </TouchableOpacity>
            )}
            style={styles.contactsList}
          />
        )}

        {/* Settings Modal */}
        <ChatSettingsModal
          visible={settingsVisible}
          onClose={() => setSettingsVisible(false)}
        />
      </View>
    </RootView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#ffffff',
    height: Platform.OS === 'web' ? '100%' : undefined,
    overflow: Platform.OS === 'web' ? 'hidden' : undefined,
  },
  container: {
    flex: 1,
    backgroundColor: '#ffffff',
    borderRadius: 0,
    borderWidth: 0,
    borderColor: 'transparent',
    paddingHorizontal: 16,
    paddingVertical: 8,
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
    marginBottom: 8,
    paddingVertical: 6,
  },
  settingsTrigger: {
    alignItems: 'flex-end',
    paddingVertical: 4,
    paddingHorizontal: 2,
  },
  titleContainer: {
    alignItems: 'flex-start',
  },
  brandName: {
    color: '#0f172a',
    fontWeight: '900',
    fontSize: 22,
    letterSpacing: -0.5,
  },
  staffSelectorContainer: {
    minWidth: 140,
    maxWidth: 180,
    marginHorizontal: 8,
  },
  emptyStateContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingVertical: 60,
  },
  emptyStateText: {
    color: '#64748b',
    fontSize: 16,
    textAlign: 'center',
    lineHeight: 24,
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
    backgroundColor: '#D1D5DB',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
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
    marginBottom: 16,
    paddingHorizontal: 0,
  },
  searchInput: {
    backgroundColor: '#f3f4f6',
    borderRadius: 20,
    color: '#000',
    paddingVertical: Platform.OS === 'web' ? 10 : 8,
    paddingHorizontal: 16,
    fontSize: 16,
    borderWidth: 0,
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
    backgroundColor: '#D1D5DB',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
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
    color: '#0f172a', // Dark Black
    fontWeight: '800', // Very Bold
  },
  contactNameRead: {
    color: '#64748b', // Lighter Gray
    fontWeight: '400', // Normal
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
  leftPanel: {
    width: 360,
    height: '100%',
    borderRightWidth: 1,
    borderRightColor: '#e2e8f0',
    backgroundColor: '#fff',
  },
  rightPanel: {
    flex: 1,
    height: '100%',
    backgroundColor: '#fff',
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
  contactsList: {
    flex: 1,
  },
});
