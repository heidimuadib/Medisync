import { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import { getApiUrl } from '../../../../utils/networkConfig';

type Patient = {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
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

export function useDoctorMessagesData() {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  const fetchPatients = async () => {
    try {
      setLoading(true);
      const token = await getToken();
      if (!token) {
        setPatients([]);
        return;
      }

      const response = await axios.get(getApiUrl('/users/patients/conversations'), {
        headers: { Authorization: `Bearer ${token}` },
      });

      let combined: Patient[] = [];
      if (response.data && Array.isArray(response.data)) {
        const patientsData: Patient[] = response.data.map((p: any) => ({
          id: p.id,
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
        combined = patientsData;
      }

      // Optionally include staff in doctor's contacts, if backend supports it
      try {
        const staffRes = await axios.get(getApiUrl('/users/staff'), {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (Array.isArray(staffRes.data)) {
          const staffMapped: Patient[] = staffRes.data.map((s: any) => ({
            id: s.id,
            first_name: s.first_name || s.firstName || '',
            last_name: s.last_name || s.lastName || '',
            email: s.email,
            lastMessage: 'No messages yet',
            lastMessageTime: undefined,
            unreadCount: 0,
            isOnline: false,
            lastSeen: 'No recent activity',
            profile_picture_url: s.profile_picture_url || undefined,
          }));
          combined = [...combined, ...staffMapped];
        }
      } catch {
        // If no staff endpoint, silently skip
      }

      setPatients(combined);
    } catch {
      setPatients([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPatients();
  }, []);

  const filteredPatients = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return patients;
    return patients.filter((p) =>
      p.first_name.toLowerCase().includes(q) ||
      p.last_name.toLowerCase().includes(q) ||
      p.email.toLowerCase().includes(q)
    );
  }, [patients, searchQuery]);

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

  const getInitials = (firstName: string, lastName: string): string => {
    return `${firstName?.charAt(0) || ''}${lastName?.charAt(0) || ''}`.toUpperCase();
  };

  return {
    loading,
    patients,
    filteredPatients,
    searchQuery,
    setSearchQuery,
    fetchPatients,
    formatLastMessageTime,
    getInitials,
  };
}

export type { Patient };


