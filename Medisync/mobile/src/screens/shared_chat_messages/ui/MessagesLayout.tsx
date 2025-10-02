import React from 'react';
import { View, Text, TextInput, TouchableOpacity, ActivityIndicator, FlatList, Platform } from 'react-native';
import type { Contact } from '../types';

type Props = {
	userName?: string;
	initials?: string;
	loading?: boolean;
	searchQuery: string;
	onSearchChange: (q: string) => void;
	contacts: Contact[];
	conversations: Contact[];
	onSelect: (c: Contact) => void;
	formatTimeAgo: (iso?: string) => string;
};

export default function MessagesLayout(props: Props) {
	const { userName, initials, loading, searchQuery, onSearchChange, contacts, conversations, onSelect, formatTimeAgo } = props;
	return (
		<View style={{ flex: 1, backgroundColor: '#0b1220' }}>
			{/* Header */}
			<View style={{ padding: 16, borderBottomWidth: 1, borderBottomColor: '#1f2937' }}>
				<View style={{ flexDirection: 'row', alignItems: 'center' }}>
					<View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: '#111827', alignItems: 'center', justifyContent: 'center', marginRight: 10 }}>
						<Text style={{ color: '#93c5fd', fontWeight: '700' }}>{initials}</Text>
					</View>
					<View>
						<Text style={{ color: 'white', fontWeight: '600' }}>Messages</Text>
						{userName ? <Text style={{ color: '#9ca3af', fontSize: 12 }}>{userName}</Text> : null}
					</View>
				</View>
				<View style={{ marginTop: 12, flexDirection: 'row' }}>
					<TextInput
						value={searchQuery}
						onChangeText={onSearchChange}
						placeholder="Search"
						placeholderTextColor="#6b7280"
						style={{ flex: 1, backgroundColor: '#0f172a', color: 'white', paddingVertical: Platform.OS === 'web' ? 8 : 10, paddingHorizontal: 12, borderRadius: 10, borderWidth: 1, borderColor: '#1f2937' }}
					/>
				</View>
			</View>

			{loading ? (
				<View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
					<ActivityIndicator size="large" color="#60a5fa" />
					<Text style={{ color: '#9ca3af', marginTop: 8 }}>Loading…</Text>
				</View>
			) : (
				<View style={{ flex: 1 }}>
					<FlatList
						data={conversations.length ? conversations : contacts}
						keyExtractor={(item) => `${item.role}_${item.id}`}
						renderItem={({ item }) => (
							<TouchableOpacity onPress={() => onSelect(item)} style={{ paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#111827', flexDirection: 'row', alignItems: 'center' }}>
								<View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: '#111827', alignItems: 'center', justifyContent: 'center', marginRight: 12 }}>
									<Text style={{ color: '#93c5fd', fontWeight: '700' }}>{`${item.first_name?.[0] || ''}${item.last_name?.[0] || ''}`.toUpperCase()}</Text>
								</View>
								<View style={{ flex: 1 }}>
									<Text style={{ color: 'white', fontWeight: '600' }}>{`${item.first_name} ${item.last_name}`.trim()}</Text>
									<Text style={{ color: '#9ca3af', fontSize: 12 }}>{item.email}</Text>
								</View>
								<View style={{ alignItems: 'flex-end' }}>
									<Text style={{ color: '#9ca3af', fontSize: 12 }}>{formatTimeAgo(item.lastMessageTime)}</Text>
									{item.unreadCount ? <View style={{ marginTop: 4, backgroundColor: '#2563eb', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10 }}><Text style={{ color: 'white', fontSize: 12 }}>{item.unreadCount}</Text></View> : null}
								</View>
							</TouchableOpacity>
						)}
					/>
				</View>
			)}
		</View>
	);
}


