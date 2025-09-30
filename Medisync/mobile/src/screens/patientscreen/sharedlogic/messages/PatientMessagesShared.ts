import { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import { getApiUrl } from '../../../../utils/networkConfig';

// Platform detection and storage handling
const getToken = async (): Promise<string | null> => {
	if (typeof window !== 'undefined' && (window as any).localStorage) {
		// Web platform
		try {
			return localStorage.getItem('access_token');
		} catch {
			return null;
		}
	}

	// React Native platform - try SecureStore
	try {
		const SecureStore: any = await import('expo-secure-store');
		const getItemAsync = SecureStore?.getItemAsync || SecureStore?.default?.getItemAsync;
		if (typeof getItemAsync === 'function') {
			return await getItemAsync('access_token');
		}
	} catch (error) {
		console.error('Error importing SecureStore:', error);
	}

	return null;
};

export const API_BASE_URL = getApiUrl('');

export interface Doctor {
	id: string;
	first_name: string;
	last_name: string;
	email: string;
	specialization: string;
	lastMessage?: string;
	lastMessageTime?: string;
	unreadCount: number;
	isOnline: boolean;
	lastSeen?: string;
	profile_picture_url?: string;
}

export function usePatientMessagesData() {
    const [doctors, setDoctors] = useState<Doctor[]>([]);
    const [conversations, setConversations] = useState<Doctor[]>([]);
    const [loading, setLoading] = useState<boolean>(true);
    const [searchQuery, setSearchQuery] = useState<string>('');

    const mapDoctor = (doctor: any): Doctor => ({
        id: doctor.id,
        first_name: doctor.first_name || '',
        last_name: doctor.last_name || '',
        email: doctor.email,
        specialization: doctor.specialization || 'General Medicine',
        lastMessage: 'No messages yet',
        lastMessageTime: undefined,
        unreadCount: 0,
        isOnline: false,
        lastSeen: 'No recent activity',
        profile_picture_url: doctor.profile_picture_url || undefined,
    });

    const mapStaffAsContact = (s: any): Doctor => ({
        id: s.id,
        first_name: s.first_name || s.firstName || '',
        last_name: s.last_name || s.lastName || '',
        email: s.email,
        specialization: 'Staff',
        lastMessage: 'No messages yet',
        lastMessageTime: undefined,
        unreadCount: 0,
        isOnline: false,
        lastSeen: 'No recent activity',
        profile_picture_url: undefined,
    });

    const fetchDoctors = async () => {
        try {
            setLoading(true);

            const token = await getToken();
            if (!token) {
                setDoctors([]);
                setConversations([]);
                return;
            }

            const headers = { headers: { Authorization: `Bearer ${token}` } } as const;

            const [doctorsRes, staffRes, convRes] = await Promise.allSettled([
                axios.get(getApiUrl('/users/doctors'), headers),
                axios.get(getApiUrl('/users/staff'), headers),
                axios.get(getApiUrl('/users/doctors/conversations'), { ...headers, timeout: 10000 }),
            ]);

            const doctorList: Doctor[] =
                doctorsRes.status === 'fulfilled' && Array.isArray(doctorsRes.value.data)
                    ? doctorsRes.value.data.map(mapDoctor)
                    : [];

            const staffList: Doctor[] =
                staffRes.status === 'fulfilled' && Array.isArray(staffRes.value.data)
                    ? staffRes.value.data.map(mapStaffAsContact)
                    : [];

            const baseList: Doctor[] = [...doctorList, ...staffList];

            const conversationsData: any[] =
                convRes.status === 'fulfilled' && Array.isArray(convRes.value.data)
                    ? convRes.value.data
                    : [];

            const enhanced: Doctor[] = baseList.map((d) => {
                const c = conversationsData.find((x: any) => x.id === d.id);
                return c
                    ? {
                        ...d,
                        lastMessage: c.lastMessage || 'No messages yet',
                        lastMessageTime: c.lastMessageTime,
                        unreadCount: c.unreadCount || 0,
                        lastSeen: c.lastSeen || 'No recent activity',
                    }
                    : d;
            });

            setDoctors(enhanced);
            const withConvos = enhanced
                .filter((d) => d.lastMessage && d.lastMessage !== 'No messages yet' && d.lastMessageTime)
                .sort((a, b) => new Date(b.lastMessageTime || 0).getTime() - new Date(a.lastMessageTime || 0).getTime());
            setConversations(withConvos);
        } catch {
            setDoctors([]);
            setConversations([]);
        } finally {
            setLoading(false);
        }
    };

	useEffect(() => {
		fetchDoctors();
	}, []);

	const filteredDoctors = useMemo(() => {
		if (!searchQuery.trim()) return doctors;
		const q = searchQuery.toLowerCase();
		return doctors.filter((d) =>
			d.first_name.toLowerCase().includes(q) ||
			d.last_name.toLowerCase().includes(q) ||
			d.specialization.toLowerCase().includes(q)
		);
	}, [searchQuery, doctors]);

	const filteredConversations = useMemo(() => {
		if (!searchQuery.trim()) return conversations;
		const q = searchQuery.toLowerCase();
		return conversations.filter((d) =>
			d.first_name.toLowerCase().includes(q) ||
			d.last_name.toLowerCase().includes(q) ||
			d.specialization.toLowerCase().includes(q) ||
			(d.lastMessage ? d.lastMessage.toLowerCase().includes(q) : false)
		);
	}, [searchQuery, conversations]);

	const handleDoctorPress = (doctor: Doctor) => {
		// This will be implemented by the parent component
	};

	return {
		loading,
		searchQuery,
		setSearchQuery,
		doctors,
		conversations,
		filteredDoctors,
		filteredConversations,
		fetchDoctors,
		handleDoctorPress,
	};
}

export function getInitials(firstName: string, lastName: string): string {
	return `${firstName?.charAt(0) || ''}${lastName?.charAt(0) || ''}`.toUpperCase();
}

export function formatLastMessageTime(timestamp: string | undefined): string {
	if (!timestamp) return '';
	const date = new Date(timestamp);
	const now = new Date();
	const diffInHours = (now.getTime() - date.getTime()) / (1000 * 60 * 60);
	if (diffInHours < 1) return 'Just now';
	if (diffInHours < 24) return `${Math.floor(diffInHours)}h ago`;
	if (diffInHours < 48) return 'Yesterday';
	return date.toLocaleDateString();
}
