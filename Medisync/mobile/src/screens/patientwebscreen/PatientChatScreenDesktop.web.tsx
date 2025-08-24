import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../context/AuthContext.web';
import io from 'socket.io-client';
import { usePatientWebNav } from '../../navigation/PatientWebNavContext';
import type { Doctor as SharedDoctor } from './shared/PatientMessagesShared';

const getSocketUrl = (): string => {
	if (typeof window !== 'undefined') {
		const hostname = window.location.hostname;
		return hostname === 'localhost' || hostname === '127.0.0.1'
			? 'http://localhost:3001'
			: `http://${hostname}:3001`;
	}
	return 'http://localhost:3001';
};

interface Doctor extends SharedDoctor {}

interface Message {
	id: string;
	senderId: string;
	senderName: string;
	receiverId: string;
	content: string;
	timestamp: string;
	isRead: boolean;
	status: 'sending' | 'sent' | 'delivered' | 'read' | 'failed';
}

export default function PatientChatScreenDesktop() {
	const { user } = useAuth();
	const { selectedDoctor, setSelectedDoctor } = usePatientWebNav();

	const [doctors, setDoctors] = useState<Doctor[]>([]);
	const [messages, setMessages] = useState<Message[]>([]);
	const [newMessage, setNewMessage] = useState('');
	const [loading, setLoading] = useState(false);
	const [doctorsLoading, setDoctorsLoading] = useState(true);
	const [socket, setSocket] = useState<any>(null);
	const [isTyping, setIsTyping] = useState(false);
	const [typingTimeout, setTypingTimeout] = useState<NodeJS.Timeout | null>(null);

	useEffect(() => {
		if (user && user.role !== 'PATIENT') return;
	}, [user]);

	const fetchDoctors = async () => {
		try {
			setDoctorsLoading(true);
			const token = localStorage.getItem('access_token');
			if (!token) throw new Error('No authentication token');
			const base = typeof window !== 'undefined'
				? (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1' ? 'http://localhost:3001' : `http://${window.location.hostname}:3001`)
				: 'http://localhost:3001';
			const response = await fetch(`${base}/api/users/doctors/conversations`, { headers: { Authorization: `Bearer ${token}` } });
			if (!response.ok) throw new Error('Failed to fetch doctors');
			const data = await response.json();
			setDoctors(Array.isArray(data) ? (data as Doctor[]) : []);
		} catch {
			setDoctors([]);
		} finally {
			setDoctorsLoading(false);
		}
	};

	const fetchMessages = async (doctorId: string) => {
		try {
			setLoading(true);
			const token = localStorage.getItem('access_token');
			if (!token) throw new Error('No authentication token');
			const base = typeof window !== 'undefined'
				? (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1' ? 'http://localhost:3001' : `http://${window.location.hostname}:3001`)
				: 'http://localhost:3001';
			const response = await fetch(`${base}/api/chat/messages/${doctorId}`, { headers: { Authorization: `Bearer ${token}` } });
			if (!response.ok) throw new Error('Failed to fetch messages');
			const data = await response.json();
			setMessages(Array.isArray(data)
				? data.map((msg: any) => ({
					id: msg.id,
					senderId: msg.sender_id,
					senderName: msg.sender_id === user?.id ? `${user?.first_name || ''} ${user?.last_name || ''}` : `${selectedDoctor?.first_name || ''} ${selectedDoctor?.last_name || ''}`,
					receiverId: msg.receiver_id,
					content: msg.content,
					timestamp: msg.created_at,
					isRead: msg.is_read || false,
					status: 'read',
				}))
				: []);
		} catch {
			setMessages([]);
		} finally {
			setLoading(false);
		}
	};

	useEffect(() => {
		if (!user) return;
		const token = localStorage.getItem('access_token');
		if (!token) return;
		const newSocket = io(getSocketUrl(), { auth: { token } });
		setSocket(newSocket);
		return () => {
			newSocket.disconnect();
		};
	}, [user]);

	useEffect(() => {
		if (!socket || !selectedDoctor || !user) return;
		// fetch on select
		fetchMessages(selectedDoctor.id);
		const roomId = `chat_${Math.min(parseInt(user.id), parseInt(selectedDoctor.id))}_${Math.max(parseInt(user.id), parseInt(selectedDoctor.id))}`;
		socket.emit('chat:join', { roomId });
		const onMessage = (receivedMessage: any) => {
			if ((receivedMessage.senderId === selectedDoctor.id && receivedMessage.receiverId === user.id) || (receivedMessage.senderId === user.id && receivedMessage.receiverId === selectedDoctor.id)) {
				setMessages((prev) => {
					if (receivedMessage.senderId === user.id) {
						return prev.map((msg) => (msg.id.startsWith('temp_') && msg.senderId === user.id && msg.content === receivedMessage.messageText
							? { id: receivedMessage.id, senderId: receivedMessage.senderId, senderName: `${user.first_name || ''} ${user.last_name || ''}`, receiverId: receivedMessage.receiverId, content: receivedMessage.messageText, timestamp: receivedMessage.sent_at, isRead: false, status: 'delivered' }
							: msg));
					}
					if (prev.some((m) => m.id === receivedMessage.id)) return prev;
					return [...prev, {
						id: receivedMessage.id,
						senderId: receivedMessage.senderId,
						senderName: receivedMessage.senderId === user.id ? `${user.first_name || ''} ${user.last_name || ''}` : `${selectedDoctor.first_name || ''} ${selectedDoctor.last_name || ''}`,
						receiverId: receivedMessage.receiverId,
						content: receivedMessage.messageText,
						timestamp: receivedMessage.sent_at,
						isRead: false,
						status: 'delivered',
					}];
				});
				if (receivedMessage.senderId !== user.id) socket.emit('chat:read', { messageId: receivedMessage.id, roomId });
			}
		};
		socket.on('chat:message', onMessage);
		return () => {
			socket.emit('chat:leave', { roomId });
			socket.off('chat:message', onMessage);
		};
	}, [socket, selectedDoctor, user]);

	const sendMessage = useCallback(async () => {
		if (!newMessage.trim() || !selectedDoctor || !socket || !user) return;
		const messageToSend = { roomId: `chat_${Math.min(parseInt(user.id), parseInt(selectedDoctor.id))}_${Math.max(parseInt(user.id), parseInt(selectedDoctor.id))}`, receiverId: selectedDoctor.id, messageText: newMessage.trim() };
		const optimisticMessage: Message = { id: `temp_${Date.now()}`, senderId: user.id, senderName: `${user.first_name || ''} ${user.last_name || ''}`, receiverId: selectedDoctor.id, content: newMessage.trim(), timestamp: new Date().toISOString(), isRead: false, status: 'sending' };
		setMessages((prev) => [...prev, optimisticMessage]);
		setNewMessage('');
		socket.emit('chat:message', messageToSend);
		setTimeout(() => { setMessages((prev) => prev.map((m) => (m.id === optimisticMessage.id ? { ...m, status: 'failed' } : m))); }, 10000);
	}, [newMessage, selectedDoctor, socket, user]);

	const formatTime = (t: string) => new Date(t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
	const formatDate = (t: string) => {
		const d = new Date(t); const today = new Date(); const y = new Date(today); y.setDate(y.getDate() - 1);
		if (d.toDateString() === today.toDateString()) return 'Today';
		if (d.toDateString() === y.toDateString()) return 'Yesterday';
		return d.toLocaleDateString();
	};
	const getInitials = (name: string) => name.split(' ').map((n) => n[0]).join('').toUpperCase();

	if (!user || user.role !== 'PATIENT') {
		return <div className="container"><div className="error-text">Access denied. Only patients can view this screen.</div></div>;
	}

	return (
		<div className="chat-container">
			<div className="chat-header"><h1 className="header-title">Doctor Chat</h1></div>
			<div className="chat-content">
				<div className="doctors-section">
					<h2 className="section-title">Doctors</h2>
					{doctorsLoading ? (
						<div className="loading-container"><div className="loading-text">Loading doctors...</div></div>
					) : (
						<div className="doctors-list">
							{doctors.map((doctor) => (
								<div key={doctor.id} className={`doctor-card ${selectedDoctor?.id === doctor.id ? 'selected' : ''}`} onClick={() => { setSelectedDoctor(doctor); fetchMessages(doctor.id); }}>
									<div className="doctor-avatar"><span className="avatar-text">{getInitials(`${doctor.first_name} ${doctor.last_name}`)}</span></div>
									<div className="doctor-info">
										<div className="doctor-name">Dr. {doctor.first_name} {doctor.last_name}</div>
										<div className="doctor-specialization">{doctor.specialization || 'General Medicine'}</div>
										{doctor.lastMessage && <div className="last-message">{doctor.lastMessage}</div>}
									</div>
									{doctor.unreadCount > 0 && <div className="unread-badge"><span className="unread-count">{doctor.unreadCount}</span></div>}
								</div>
							))}
						</div>
					)}
				</div>

				{selectedDoctor ? (
					<div className="chat-section">
						<div className="chat-header-info">
							<div className="chat-header-avatar"><span className="chat-avatar-text">{getInitials(`${selectedDoctor.first_name} ${selectedDoctor.last_name}`)}</span></div>
							<div>
								<div className="chat-header-name">Dr. {selectedDoctor.first_name} {selectedDoctor.last_name}</div>
								<div className="chat-header-specialization">{selectedDoctor.specialization || 'General Medicine'}</div>
							</div>
						</div>
						{loading ? (
							<div className="loading-container"><div className="loading-text">Loading messages...</div></div>
						) : (
							<div className="messages-container">
								{messages.map((message, index) => {
									const isOwn = message.senderId === user?.id;
									const showDate = index === 0 || formatDate(message.timestamp) !== formatDate(messages[index - 1].timestamp);
									return (
										<div key={message.id}>
											{showDate && (<div className="date-separator"><span className="date-separator-text">{formatDate(message.timestamp)}</span></div>)}
											<div className={`message-container ${isOwn ? 'own-message' : 'other-message'}`}>
												{!isOwn && (<div className="other-message-avatar"><span className="other-avatar-text">{getInitials(`${selectedDoctor.first_name} ${selectedDoctor.last_name}`)}</span></div>)}
												<div className={`message-bubble ${isOwn ? 'own-bubble' : 'other-bubble'}`}>
													<div className="message-text">{message.content}</div>
													<div className="message-footer">
														<span className={`message-time ${isOwn ? 'own-time' : 'other-time'}`}>{formatTime(message.timestamp)}</span>
													</div>
												</div>
											</div>
										</div>
									);
								})}
							</div>
						)}
						<div className="input-container">
							<div className="input-wrapper">
								<textarea className="message-input" placeholder="Type your message..." value={newMessage} onChange={(e) => setNewMessage((e.target as any).value)} maxLength={500} rows={1} />
								<button className={`send-button ${newMessage.trim() ? 'active' : 'inactive'}`} onClick={sendMessage} disabled={!newMessage.trim()}>📤</button>
							</div>
						</div>
					</div>
				) : (
					<div className="no-doctor-container">
						<div className="no-doctor-icon">💬</div>
						<div className="no-doctor-title">Select a Doctor</div>
						<div className="no-doctor-subtitle">Choose a doctor from the list to start chatting</div>
					</div>
				)}
			</div>

			<style dangerouslySetInnerHTML={{ __html: `
				.chat-container {
					display: flex;
					flex-direction: column;
					height: 100vh;
					background: #f8f9fa;
					font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
				}

				.chat-header {
					background: #2c3e50;
					color: white;
					padding: 1rem 2rem;
					box-shadow: 0 2px 4px rgba(0,0,0,0.1);
					z-index: 10;
				}

				.header-title {
					margin: 0;
					font-size: 1.5rem;
					font-weight: 600;
				}

				.chat-content {
					display: flex;
					flex: 1;
					overflow: hidden;
				}

				.doctors-section {
					width: 350px;
					background: white;
					border-right: 1px solid #e9ecef;
					overflow-y: auto;
					padding: 1rem;
				}

				.section-title {
					margin: 0 0 1rem 0;
					font-size: 1.2rem;
					font-weight: 600;
					color: #2c3e50;
				}

				.doctors-list {
					display: flex;
					flex-direction: column;
					gap: 0.75rem;
				}

				.doctor-card {
					display: flex;
					align-items: center;
					padding: 1rem;
					background: #f8f9fa;
					border-radius: 12px;
					cursor: pointer;
					transition: all 0.2s ease;
					border: 2px solid transparent;
				}

				.doctor-card:hover {
					background: #e9ecef;
					transform: translateY(-1px);
				}

				.doctor-card.selected {
					background: #e3f2fd;
					border-color: #2196f3;
				}

				.doctor-avatar {
					width: 48px;
					height: 48px;
					border-radius: 50%;
					background: #2196f3;
					display: flex;
					align-items: center;
					justify-content: center;
					margin-right: 1rem;
					flex-shrink: 0;
				}

				.avatar-text {
					color: white;
					font-weight: 600;
					font-size: 1.1rem;
				}

				.doctor-info {
					flex: 1;
					min-width: 0;
				}

				.doctor-name {
					font-weight: 600;
					color: #2c3e50;
					margin-bottom: 0.25rem;
					font-size: 0.95rem;
				}

				.doctor-specialization {
					color: #6c757d;
					font-size: 0.85rem;
					margin-bottom: 0.5rem;
				}

				.last-message {
					color: #495057;
					font-size: 0.85rem;
					white-space: nowrap;
					overflow: hidden;
					text-overflow: ellipsis;
				}

				.unread-badge {
					background: #e74c3c;
					color: white;
					border-radius: 50%;
					width: 24px;
					height: 24px;
					display: flex;
					align-items: center;
					justify-content: center;
					font-size: 0.75rem;
					font-weight: 600;
					flex-shrink: 0;
				}

				.chat-section {
					flex: 1;
					display: flex;
					flex-direction: column;
					background: white;
				}

				.chat-header-info {
					display: flex;
					align-items: center;
					padding: 1rem 2rem;
					border-bottom: 1px solid #e9ecef;
					background: white;
				}

				.chat-header-avatar {
					width: 40px;
					height: 40px;
					border-radius: 50%;
					background: #2196f3;
					display: flex;
					align-items: center;
					justify-content: center;
					margin-right: 1rem;
				}

				.chat-avatar-text {
					color: white;
					font-weight: 600;
					font-size: 1rem;
				}

				.chat-header-name {
					font-weight: 600;
					color: #2c3e50;
					font-size: 1.1rem;
				}

				.chat-header-specialization {
					color: #6c757d;
					font-size: 0.9rem;
				}

				.messages-container {
					flex: 1;
					overflow-y: auto;
					padding: 1rem 2rem;
					padding-bottom: 6rem;
					background: #f8f9fa;
				}

				.date-separator {
					text-align: center;
					margin: 1rem 0;
				}

				.date-separator-text {
					background: #e9ecef;
					color: #6c757d;
					padding: 0.5rem 1rem;
					border-radius: 20px;
					font-size: 0.85rem;
					font-weight: 500;
				}

				.message-container {
					display: flex;
					margin-bottom: 1rem;
					align-items: flex-end;
				}

				.own-message {
					justify-content: flex-end;
				}

				.other-message {
					justify-content: flex-start;
				}

				.other-message-avatar {
					width: 32px;
					height: 32px;
					border-radius: 50%;
					background: #6c757d;
					display: flex;
					align-items: center;
					justify-content: center;
					margin-right: 0.5rem;
					flex-shrink: 0;
				}

				.other-avatar-text {
					color: white;
					font-weight: 600;
					font-size: 0.85rem;
				}

				.message-bubble {
					max-width: 60%;
					padding: 0.75rem 1rem;
					border-radius: 18px;
					position: relative;
				}

				.own-bubble {
					background: #2196f3;
					color: white;
					border-bottom-right-radius: 6px;
				}

				.other-bubble {
					background: white;
					color: #2c3e50;
					border: 1px solid #e9ecef;
					border-bottom-left-radius: 6px;
				}

				.message-text {
					margin-bottom: 0.5rem;
					line-height: 1.4;
					word-wrap: break-word;
				}

				.message-footer {
					display: flex;
					align-items: center;
					justify-content: flex-end;
					gap: 0.5rem;
				}

				.message-time {
					font-size: 0.75rem;
					opacity: 0.8;
				}

				.own-time {
					color: rgba(255, 255, 255, 0.9);
				}

				.other-time {
					color: #6c757d;
				}

				.input-container {
					background: white;
					border-top: 1px solid #e9ecef;
					padding: 1rem 2rem;
					position: fixed;
					bottom: 0;
					left: 350px;
					right: 0;
					z-index: 5;
					box-shadow: 0 -2px 10px rgba(0,0,0,0.1);
				}

				.input-wrapper {
					display: flex;
					align-items: flex-end;
					gap: 0.75rem;
					background: #f8f9fa;
					border-radius: 24px;
					padding: 0.5rem;
					border: 1px solid #e9ecef;
				}

				.message-input {
					flex: 1;
					border: none;
					background: transparent;
					resize: none;
					padding: 0.75rem;
					font-family: inherit;
					font-size: 0.95rem;
					line-height: 1.4;
					max-height: 120px;
					min-height: 20px;
					outline: none;
					color: #2c3e50;
				}

				.message-input::placeholder {
					color: #adb5bd;
				}

				.send-button {
					width: 40px;
					height: 40px;
					border-radius: 50%;
					border: none;
					background: #2196f3;
					color: white;
					cursor: pointer;
					display: flex;
					align-items: center;
					justify-content: center;
					font-size: 1.1rem;
					transition: all 0.2s ease;
					flex-shrink: 0;
				}

				.send-button:hover:not(:disabled) {
					background: #1976d2;
					transform: scale(1.05);
				}

				.send-button:disabled {
					background: #adb5bd;
					cursor: not-allowed;
				}

				.send-button.active {
					background: #2196f3;
				}

				.send-button.inactive {
					background: #adb5bd;
				}

				.no-doctor-container {
					flex: 1;
					display: flex;
					flex-direction: column;
					align-items: center;
					justify-content: center;
					color: #6c757d;
					text-align: center;
					padding: 2rem;
				}

				.no-doctor-icon {
					font-size: 4rem;
					margin-bottom: 1rem;
					opacity: 0.5;
				}

				.no-doctor-title {
					font-size: 1.5rem;
					font-weight: 600;
					margin-bottom: 0.5rem;
					color: #2c3e50;
				}

				.no-doctor-subtitle {
					font-size: 1rem;
					opacity: 0.8;
				}

				.loading-container {
					display: flex;
					align-items: center;
					justify-content: center;
					padding: 2rem;
				}

				.loading-text {
					color: #6c757d;
					font-size: 1rem;
				}

				.error-text {
					color: #e74c3c;
					text-align: center;
					padding: 2rem;
					font-size: 1.1rem;
				}

				/* Responsive adjustments */
				@media (max-width: 1200px) {
					.doctors-section {
						width: 300px;
					}
					
					.message-bubble {
						max-width: 70%;
					}
				}

				@media (max-width: 768px) {
					.chat-content {
						flex-direction: column;
					}
					
					.doctors-section {
						width: 100%;
						max-height: 200px;
						border-right: none;
						border-bottom: 1px solid #e9ecef;
					}
					
					.message-bubble {
						max-width: 80%;
					}
					
					.input-container {
						left: 0;
						right: 0;
					}
					
					.messages-container {
						padding-bottom: 6rem;
					}
				}
			` }} />
		</div>
	);
}
