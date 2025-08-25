import React from 'react';
import { Doctor, Message } from './shared/useChatLogic';

interface ChatDesktopUIProps {
	user: any;
	selectedDoctor: Doctor | null;
	messages: Message[];
	newMessage: string;
	loading: boolean;
	isTyping: boolean;
	messagesEndRef: React.RefObject<HTMLDivElement | null>;
	setNewMessage: (message: string) => void;
	sendMessage: () => void;
	handleTyping: () => void;
	goBack: () => void;
	formatTime: (timestamp: string) => string;
	formatDate: (timestamp: string) => string;
	getInitials: (firstName: string, lastName: string) => string;
}

export default function ChatDesktopUI({
	user,
	selectedDoctor,
	messages,
	newMessage,
	loading,
	isTyping,
	messagesEndRef,
	setNewMessage,
	sendMessage,
	handleTyping,
	goBack,
	formatTime,
	formatDate,
	getInitials,
}: ChatDesktopUIProps) {
	if (!selectedDoctor) {
		return (
			<div className="desktop-chat-container">
				<div className="desktop-chat-empty">
					<div className="desktop-chat-empty-icon">💬</div>
					<div className="desktop-chat-empty-title">No doctor selected</div>
					<div className="desktop-chat-empty-sub">Please select a doctor to start chatting</div>
					<button className="desktop-chat-back-btn" onClick={goBack}>
						← Back to Messages
					</button>
				</div>
			</div>
		);
	}

	if (loading) {
		return (
			<div className="desktop-chat-container">
				<div className="desktop-chat-loading">
					<div className="desktop-chat-loading-spinner"></div>
					<div className="desktop-chat-loading-text">Loading messages...</div>
				</div>
			</div>
		);
	}

	return (
		<div className="desktop-chat-container">
			<div className="desktop-chat-header">
				<button className="desktop-chat-back-btn" onClick={goBack}>
					← Back
				</button>
				<div className="desktop-chat-doctor-info">
					<div className="desktop-chat-doctor-avatar">
						<div className="desktop-chat-doctor-avatar-text">
							{getInitials(selectedDoctor.first_name, selectedDoctor.last_name)}
						</div>
					</div>
					<div className="desktop-chat-doctor-details">
						<div className="desktop-chat-doctor-name">
							Dr. {selectedDoctor.first_name} {selectedDoctor.last_name}
						</div>
						<div className="desktop-chat-doctor-specialization">
							{selectedDoctor.specialization}
						</div>
					</div>
				</div>
			</div>

			<div className="desktop-chat-messages">
				{messages.length === 0 ? (
					<div className="desktop-chat-empty-messages">
						<div className="desktop-chat-empty-messages-icon">💬</div>
						<div className="desktop-chat-empty-messages-title">No messages yet</div>
						<div className="desktop-chat-empty-messages-sub">Start the conversation with your doctor</div>
					</div>
				) : (
					<div className="desktop-chat-messages-list">
						{messages.map((message, index) => {
							const isOwnMessage = message.sender_id === user?.id;
							const showDate = index === 0 || 
								formatDate(message.timestamp) !== formatDate(messages[index - 1].timestamp);
							
							return (
								<React.Fragment key={message.id}>
									{showDate && (
										<div className="desktop-chat-date-divider">
											{formatDate(message.timestamp)}
										</div>
									)}
									<div className={`desktop-chat-message ${isOwnMessage ? 'own' : 'other'}`}>
										<div className="desktop-chat-message-content">
											{message.content}
										</div>
										<div className="desktop-chat-message-time">
											{formatTime(message.timestamp)}
										</div>
									</div>
								</React.Fragment>
							);
						})}
						{isTyping && (
							<div className="desktop-chat-typing">
								<div className="desktop-chat-typing-dots">
									<span></span>
									<span></span>
									<span></span>
								</div>
							</div>
						)}
						<div ref={messagesEndRef} />
					</div>
				)}
			</div>

			<div className="desktop-chat-input">
				<div className="desktop-chat-input-wrapper">
					<input
						className="desktop-chat-input-field"
						type="text"
						placeholder="Type your message..."
						value={newMessage}
						onChange={(e) => setNewMessage(e.target.value)}
						onKeyPress={(e) => {
							if (e.key === 'Enter') {
								sendMessage();
							}
						}}
						onInput={handleTyping}
					/>
					<button 
						className="desktop-chat-send-btn"
						onClick={sendMessage}
						disabled={!newMessage.trim()}
					>
						Send
					</button>
				</div>
			</div>

			<style dangerouslySetInnerHTML={{
				__html: `
					.desktop-chat-container {
						display: flex;
						flex-direction: column;
						height: 100vh;
						background: #f8fafc;
					}
					
					.desktop-chat-header {
						background: white;
						border-bottom: 1px solid #e2e8f0;
						padding: 16px 20px;
						display: flex;
						align-items: center;
						gap: 16px;
					}
					
					.desktop-chat-back-btn {
						background: #3b82f6;
						color: white;
						border: none;
						padding: 8px 16px;
						border-radius: 8px;
						cursor: pointer;
						font-weight: 600;
						transition: background 0.2s;
					}
					
					.desktop-chat-back-btn:hover {
						background: #2563eb;
					}
					
					.desktop-chat-doctor-info {
						display: flex;
						align-items: center;
						gap: 12px;
					}
					
					.desktop-chat-doctor-avatar {
						width: 48px;
						height: 48px;
						border-radius: 24px;
						background: linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%);
						display: flex;
						align-items: center;
						justify-content: center;
						color: white;
						font-weight: 700;
						font-size: 18px;
					}
					
					.desktop-chat-doctor-name {
						font-weight: 700;
						color: #1e293b;
						font-size: 18px;
					}
					
					.desktop-chat-doctor-specialization {
						color: #64748b;
						font-size: 14px;
					}
					
					.desktop-chat-messages {
						flex: 1;
						overflow-y: auto;
						padding: 20px;
					}
					
					.desktop-chat-date-divider {
						text-align: center;
						margin: 20px 0;
						color: #64748b;
						font-size: 14px;
						font-weight: 600;
					}
					
					.desktop-chat-message {
						margin-bottom: 16px;
						display: flex;
						flex-direction: column;
					}
					
					.desktop-chat-message.own {
						align-items: flex-end;
					}
					
					.desktop-chat-message.other {
						align-items: flex-start;
					}
					
					.desktop-chat-message-content {
						max-width: 70%;
						padding: 12px 16px;
						border-radius: 18px;
						font-size: 16px;
						line-height: 1.4;
					}
					
					.desktop-chat-message.own .desktop-chat-message-content {
						background: #3b82f6;
						color: white;
						border-bottom-right-radius: 6px;
					}
					
					.desktop-chat-message.other .desktop-chat-message-content {
						background: white;
						color: #1e293b;
						border: 1px solid #e2e8f0;
						border-bottom-left-radius: 6px;
					}
					
					.desktop-chat-message-time {
						font-size: 12px;
						color: #64748b;
						margin-top: 4px;
					}
					
					.desktop-chat-typing {
						margin-bottom: 16px;
						display: flex;
						align-items: flex-start;
					}
					
					.desktop-chat-typing-dots {
						display: flex;
						gap: 4px;
						padding: 12px 16px;
						background: white;
						border: 1px solid #e2e8f0;
						border-radius: 18px;
						border-bottom-left-radius: 6px;
					}
					
					.desktop-chat-typing-dots span {
						width: 8px;
						height: 8px;
						border-radius: 50%;
						background: #94a3b8;
						animation: typing 1.4s infinite ease-in-out;
					}
					
					.desktop-chat-typing-dots span:nth-child(1) { animation-delay: -0.32s; }
					.desktop-chat-typing-dots span:nth-child(2) { animation-delay: -0.16s; }
					
					@keyframes typing {
						0%, 80%, 100% { transform: scale(0.8); opacity: 0.5; }
						40% { transform: scale(1); opacity: 1; }
					}
					
					.desktop-chat-input {
						background: white;
						border-top: 1px solid #e2e8f0;
						padding: 20px;
					}
					
					.desktop-chat-input-wrapper {
						display: flex;
						gap: 12px;
						align-items: center;
					}
					
					.desktop-chat-input-field {
						flex: 1;
						padding: 12px 16px;
						border: 1px solid #e2e8f0;
						border-radius: 24px;
						font-size: 16px;
						outline: none;
						transition: border-color 0.2s;
					}
					
					.desktop-chat-input-field:focus {
						border-color: #3b82f6;
					}
					
					.desktop-chat-send-btn {
						background: #3b82f6;
						color: white;
						border: none;
						padding: 12px 24px;
						border-radius: 24px;
						font-weight: 600;
						cursor: pointer;
						transition: background 0.2s;
					}
					
					.desktop-chat-send-btn:hover:not(:disabled) {
						background: #2563eb;
					}
					
					.desktop-chat-send-btn:disabled {
						background: #94a3b8;
						cursor: not-allowed;
					}
					
					.desktop-chat-empty,
					.desktop-chat-loading,
					.desktop-chat-empty-messages {
						display: flex;
						flex-direction: column;
						align-items: center;
						justify-content: center;
						height: 100%;
						color: #64748b;
					}
					
					.desktop-chat-empty-icon,
					.desktop-chat-empty-messages-icon {
						font-size: 64px;
						margin-bottom: 16px;
						opacity: 0.7;
					}
					
					.desktop-chat-empty-title,
					.desktop-chat-empty-messages-title {
						font-size: 24px;
						font-weight: 700;
						color: #1e293b;
						margin-bottom: 8px;
					}
					
					.desktop-chat-empty-sub,
					.desktop-chat-empty-messages-sub {
						font-size: 16px;
						margin-bottom: 24px;
					}
					
					.desktop-chat-loading-spinner {
						width: 48px;
						height: 48px;
						border: 4px solid #e2e8f0;
						border-top: 4px solid #3b82f6;
						border-radius: 50%;
						animation: spin 1s linear infinite;
						margin-bottom: 16px;
					}
					
					.desktop-chat-loading-text {
						font-size: 18px;
						font-weight: 600;
					}
					
					@keyframes spin {
						0% { transform: rotate(0deg); }
						100% { transform: rotate(360deg); }
					}
				`}}
			/>
		</div>
	);
}
