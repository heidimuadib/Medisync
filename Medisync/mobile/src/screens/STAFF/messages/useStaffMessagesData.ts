import { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import { getApiUrl } from '../../../utils/networkConfig';

export type ContactType = 'PATIENT' | 'DOCTOR';

export type Contact = {
  id: string;
  type: ContactType;
  first_name: string;
  last_name: string;
  email: string;
  specialization?: string;
  lastMessage?: string;
  lastMessageTime?: string;
  unreadCount: number;
  isOnline: boolean;
  lastSeen?: string;
  profile_picture_url?: string;
};

const getToken = async (): Promise<string | null> => {
  if (typeof window !== 'undefined' && (window as any).localStorage) {
    try {
      return localStorage.getItem('access_token');
    } catch {
      return null;
    }
  }
  try {
    const SecureStore: any = await import('expo-secure-store');
    const getItemAsync = SecureStore?.getItemAsync || SecureStore?.default?.getItemAsync;
    if (typeof getItemAsync === 'function') {
      return await getItemAsync('access_token');
    }
  } catch {
    // ignore
  }
  return null;
};

export function useStaffMessagesData() {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  const fetchContacts = async () => {
    try {
      setLoading(true);
      const token = await getToken();
      if (!token) {
        setContacts([]);
        return;
      }

      // Fetch doctors
      let doctors: Contact[] = [];
      try {
        const res = await axios.get(getApiUrl('/users/doctors'), {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (Array.isArray(res.data)) {
          doctors = res.data.map((d: any) => ({
            id: d.id,
            type: 'DOCTOR' as const,
            first_name: d.first_name || '',
            last_name: d.last_name || '',
            email: d.email,
            specialization: d.specialization || 'General Medicine',
            lastMessage: 'No messages yet',
            lastMessageTime: undefined,
            unreadCount: 0,
            isOnline: false,
            lastSeen: 'No recent activity',
            profile_picture_url: d.profile_picture_url || undefined,
          }));
        }
      } catch {
        // ignore partial failures
      }

      // Fetch patients (conversations for recency/unread if available)
      let patients: Contact[] = [];
      try {
        const res = await axios.get(getApiUrl('/users/patients/conversations'), {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (Array.isArray(res.data)) {
          patients = res.data.map((p: any) => ({
            id: p.id,
            type: 'PATIENT' as const,
            first_name: p.first_name || '',
            last_name: p.last_name || '',
            email: p.email,
            lastMessage: p.lastMessage || 'No messages yet',
            lastMessageTime: p.lastMessageTime,
            unreadCount: p.unreadCount || 0,
            isOnline: false,
            lastSeen: p.lastSeen || 'No recent activity',
            profile_picture_url: p.profile_picture_url || undefined,
          }));
        }
      } catch {
        // fallback: try basic patients list if conversations endpoint not available
        try {
          const res = await axios.get(getApiUrl('/users/patients'), {
            headers: { Authorization: `Bearer ${token}` },
          });
          if (Array.isArray(res.data)) {
            patients = res.data.map((p: any) => ({
              id: p.id,
              type: 'PATIENT' as const,
              first_name: p.first_name || '',
              last_name: p.last_name || '',
              email: p.email,
              lastMessage: 'No messages yet',
              lastMessageTime: undefined,
              unreadCount: 0,
              isOnline: false,
              lastSeen: 'No recent activity',
              profile_picture_url: p.profile_picture_url || undefined,
            }));
          }
        } catch {
          // ignore
        }
      }

      // Combine doctors and patients
      setContacts([...patients, ...doctors]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchContacts();
  }, []);

  const filteredContacts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return contacts;
    return contacts.filter((c) =>
      c.first_name.toLowerCase().includes(q) ||
      c.last_name.toLowerCase().includes(q) ||
      c.email.toLowerCase().includes(q) ||
      (c.specialization ? c.specialization.toLowerCase().includes(q) : false)
    );
  }, [contacts, searchQuery]);

  const getInitials = (firstName: string, lastName: string): string => {
    return `${firstName?.charAt(0) || ''}${lastName?.charAt(0) || ''}`.toUpperCase();
  };

  const formatLastMessageTime = (timestamp?: string): string => {
    if (!timestamp) return '';
    const date = new Date(timestamp);
    const now = new Date();
    const diffInHours = (now.getTime() - date.getTime()) / (1000 * 60 * 60);
    if (diffInHours < 1) return 'Just now';
    if (diffInHours < 24) return `${Math.floor(diffInHours)}h ago`;
    if (diffInHours < 48) return 'Yesterday';
    return date.toLocaleDateString();
  };

  return {
    loading,
    contacts,
    filteredContacts,
    searchQuery,
    setSearchQuery,
    fetchContacts,
    getInitials,
    formatLastMessageTime,
  };
}


