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

	const fetchDoctors = async () => {
		try {
			setLoading(true);
			
			const token = await getToken();
			if (!token) {
				setLoading(false);
				return;
			}

			let allDoctorsData: Doctor[] = [];
			try {
				const allDoctorsResponse = await axios.get(getApiUrl('/users/doctors'), {
					headers: { Authorization: `Bearer ${token}` },
				});
				
				if (Array.isArray(allDoctorsResponse.data)) {
					allDoctorsData = allDoctorsResponse.data.map((doctor: any) => ({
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
					}));
				}
			} catch (error) {
				console.error('Error fetching all doctors:', error);
			}

			try {
				const convResponse = await axios.get(getApiUrl('/users/doctors/conversations'), {
					headers: { Authorization: `Bearer ${token}` },
					timeout: 10000,
				});
				
				if (Array.isArray(convResponse.data)) {
					const enhanced = allDoctorsData.map((d) => {
						const c = (convResponse.data as any[]).find((x: any) => x.id === d.id);
						return c
							? {
								...d,
								lastMessage: c.lastMessage || 'No messages yet',
								lastMessageTime: c.lastMessageTime,
								unreadCount: c.unreadCount || 0,
								lastSeen: c.lastSeen || 'No recent activity',
								profile_picture_url: d.profile_picture_url,
							}
							: d;
					});
					
					setDoctors(enhanced);
					const withConvos = enhanced
						.filter((d) => d.lastMessage && d.lastMessage !== 'No messages yet' && d.lastMessageTime)
						.sort((a, b) => new Date(b.lastMessageTime || 0).getTime() - new Date(a.lastMessageTime || 0).getTime());
					
					setConversations(withConvos);
				} else {
					setDoctors(allDoctorsData);
					setConversations([]);
				}
			} catch (error) {
				console.error('Error fetching conversations:', error);
				setDoctors(allDoctorsData);
				setConversations([]);
			}
		} catch (error: any) {
			console.error('General error:', error);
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
