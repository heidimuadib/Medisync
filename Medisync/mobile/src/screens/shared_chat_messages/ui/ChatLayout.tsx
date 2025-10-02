import React from 'react';
import { View, Text, TextInput, TouchableOpacity, ActivityIndicator, Platform } from 'react-native';
import type { Message } from '../types';

type Props = {
	contactName: string;
	contactEmail?: string;
	initials?: string;
	userId?: string | number;
	messages: Message[];
	newMessage: string;
	loading?: boolean;
	isTyping?: boolean;
	messagesEndRef?: any;
	onBack?: () => void;
	onChangeMessage: (v: string) => void;
	onSend: () => void;
	formatTime: (iso: string) => string;
	formatDate?: (iso: string) => string;
};

export default function ChatLayout(props: Props) {
	const { contactName, contactEmail, initials, userId, messages, newMessage, loading, isTyping, messagesEndRef, onBack, onChangeMessage, onSend, formatTime } = props;

	return (
		<View style={{ flex: 1, backgroundColor: '#0b1220' }}>
			{/* Header */}
			<View style={{ flexDirection: 'row', alignItems: 'center', padding: 12, borderBottomWidth: 1, borderBottomColor: '#1f2937' }}>
				<TouchableOpacity onPress={onBack} style={{ paddingRight: 12 }}><Text style={{ color: '#93c5fd', fontSize: 18 }}>←</Text></TouchableOpacity>
				<View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: '#111827', alignItems: 'center', justifyContent: 'center', marginRight: 10 }}>
					<Text style={{ color: '#93c5fd', fontWeight: '600' }}>{initials || (contactName?.[0] || '').toUpperCase()}</Text>
				</View>
				<View style={{ flex: 1 }}>
					<Text style={{ color: 'white', fontWeight: '600' }}>{contactName}</Text>
					{contactEmail ? <Text style={{ color: '#9ca3af', fontSize: 12 }}>{contactEmail}</Text> : null}
				</View>
			</View>

			{/* Body */}
			<View style={{ flex: 1, paddingHorizontal: 12, paddingTop: 8 }}>
				{loading ? (
					<View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
						<ActivityIndicator size="large" color="#60a5fa" />
						<Text style={{ color: '#9ca3af', marginTop: 8 }}>Loading chat…</Text>
					</View>
				) : (
					<View style={{ flex: 1 }}>
						{messages.map((m) => {
							const mine = String(m.senderId) === String(userId);
							return (
								<View key={m.id} style={{ marginVertical: 6, alignItems: mine ? 'flex-end' : 'flex-start' }}>
									<View style={{ maxWidth: '80%', backgroundColor: mine ? '#1f2937' : '#0f172a', borderWidth: 1, borderColor: '#111827', padding: 10, borderRadius: 12 }}>
										<Text style={{ color: 'white' }}>{m.content}</Text>
										<Text style={{ color: '#9ca3af', fontSize: 11, marginTop: 4, textAlign: 'right' }}>{formatTime(m.timestamp)}</Text>
									</View>
								</View>
							);
						})}
						<View ref={messagesEndRef} />
						{isTyping ? <Text style={{ color: '#9ca3af', fontSize: 12, marginTop: 6 }}>Typing…</Text> : null}
					</View>
				)}
			</View>

			{/* Input */}
			<View style={{ flexDirection: 'row', padding: 10, borderTopWidth: 1, borderTopColor: '#1f2937' }}>
				<TextInput
					value={newMessage}
					onChangeText={onChangeMessage}
					placeholder="Type a message"
					placeholderTextColor="#6b7280"
					style={{ flex: 1, backgroundColor: '#0f172a', color: 'white', paddingVertical: Platform.OS === 'web' ? 8 : 10, paddingHorizontal: 12, borderRadius: 10, borderWidth: 1, borderColor: '#1f2937' }}
				/>
				<TouchableOpacity onPress={onSend} style={{ marginLeft: 10, backgroundColor: '#2563eb', paddingHorizontal: 14, alignItems: 'center', justifyContent: 'center', borderRadius: 10 }}>
					<Text style={{ color: 'white', fontWeight: '600' }}>Send</Text>
				</TouchableOpacity>
			</View>
		</View>
	);
}


