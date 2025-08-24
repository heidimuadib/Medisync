import { useEffect, useMemo, useState } from 'react';
import axios from 'axios';

// Dynamic API URL that works on both web and mobile
const getApiBaseUrl = (): string => {
	if (typeof window !== 'undefined') {
		// For web, use current hostname
		const hostname = window.location.hostname;
		if (hostname === 'localhost' || hostname === '127.0.0.1') {
			return 'http://localhost:3001/api';
		}
		return `http://${hostname}:3001/api`;
	}
	// For mobile, use localhost (mobile app runs on device)
	return 'http://localhost:3001/api';
};

export const API_BASE_URL = getApiBaseUrl();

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
}

export function usePatientMessagesData() {
	const [doctors, setDoctors] = useState<Doctor[]>([]);
	const [conversations, setConversations] = useState<Doctor[]>([]);
	const [loading, setLoading] = useState<boolean>(true);
	const [searchQuery, setSearchQuery] = useState<string>('');

	const fetchDoctors = async () => {
		try {
			setLoading(true);
			
			const token = localStorage.getItem('access_token');
			if (!token) {
				setLoading(false);
				return;
			}

			let allDoctorsData: Doctor[] = [];
			try {
				const allDoctorsResponse = await axios.get(`${API_BASE_URL}/users/doctors`, {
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
					}));
				}
			} catch (error) {
				console.error('Error fetching all doctors:', error);
			}

			try {
				const convResponse = await axios.get(`${API_BASE_URL}/users/doctors/conversations`, {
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
		// For web, we can use window.location or router navigation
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
