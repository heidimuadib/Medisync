import React from 'react';
import { Doctor, Message } from './shared/useChatLogic';

interface ChatMobileUIProps {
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

export default function ChatMobileUI({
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
}: ChatMobileUIProps) {
	if (!selectedDoctor) {
		return (
			<div className="mobile-chat-container">
				<div className="mobile-chat-empty">
					<div className="mobile-chat-empty-icon">💬</div>
					<div className="mobile-chat-empty-title">No doctor selected</div>
					<div className="mobile-chat-empty-sub">Please select a doctor to start chatting</div>
					<button className="mobile-chat-back-btn" onClick={goBack}>
						← Back to Messages
					</button>
				</div>
			</div>
		);
	}

	if (loading) {
		return (
			<div className="mobile-chat-container">
				<div className="mobile-chat-loading">
					<div className="mobile-chat-loading-spinner"></div>
					<div className="mobile-chat-loading-text">Loading messages...</div>
				</div>
			</div>
		);
	}

	return (
		<div className="mobile-chat-container">
			<div className="mobile-chat-header">
				<button className="mobile-chat-back-btn" onClick={goBack}>
					←
				</button>
				<div className="mobile-chat-doctor-info">
					<div className="mobile-chat-doctor-avatar">
						<div className="mobile-chat-doctor-avatar-text">
							{getInitials(selectedDoctor.first_name, selectedDoctor.last_name)}
						</div>
					</div>
					<div className="mobile-chat-doctor-details">
						<div className="mobile-chat-doctor-name">
							Dr. {selectedDoctor.first_name} {selectedDoctor.last_name}
						</div>
						<div className="mobile-chat-doctor-specialization">
							{selectedDoctor.specialization}
						</div>
					</div>
				</div>
			</div>

			<div className="mobile-chat-messages">
				{messages.length === 0 ? (
					<div className="mobile-chat-empty-messages">
						<div className="mobile-chat-empty-messages-icon">💬</div>
						<div className="mobile-chat-empty-messages-title">No messages yet</div>
						<div className="mobile-chat-empty-messages-sub">Start the conversation with your doctor</div>
					</div>
				) : (
					<div className="mobile-chat-messages-list">
						{messages.map((message, index) => {
							const isOwnMessage = message.sender_id === user?.id;
							const showDate = index === 0 || 
								formatDate(message.timestamp) !== formatDate(messages[index - 1].timestamp);
							
							return (
								<React.Fragment key={message.id}>
									{showDate && (
										<div className="mobile-chat-date-divider">
											{formatDate(message.timestamp)}
										</div>
									)}
									<div className={`mobile-chat-message ${isOwnMessage ? 'own' : 'other'}`}>
										<div className="mobile-chat-message-content">
											{message.content}
										</div>
										<div className="mobile-chat-message-time">
											{formatTime(message.timestamp)}
										</div>
									</div>
								</React.Fragment>
							);
						})}
						{isTyping && (
							<div className="mobile-chat-typing">
								<div className="mobile-chat-typing-dots">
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

			<div className="mobile-chat-input">
				<div className="mobile-chat-input-wrapper">
					<input
						className="mobile-chat-input-field"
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
						className="mobile-chat-send-btn"
						onClick={sendMessage}
						disabled={!newMessage.trim()}
					>
						Send
					</button>
				</div>
			</div>

			<style dangerouslySetInnerHTML={{
				__html: `
					.mobile-chat-container {
						display: flex;
						flex-direction: column;
						height: 100vh;
						background: #f8fafc;
					}
					
					.mobile-chat-header {
						background: white;
						border-bottom: 1px solid #e2e8f0;
						padding: 16px 20px;
						display: flex;
						align-items: center;
						gap: 16px;
						position: sticky;
						top: 0;
						z-index: 10;
					}
					
					.mobile-chat-back-btn {
						background: #3b82f6;
						color: white;
						border: none;
						width: 40px;
						height: 40px;
						border-radius: 20px;
						cursor: pointer;
						font-weight: 600;
						font-size: 18px;
						display: flex;
						align-items: center;
						justify-content: center;
						transition: background 0.2s;
					}
					
					.mobile-chat-back-btn:hover {
						background: #2563eb;
					}
					
					.mobile-chat-doctor-info {
						display: flex;
						align-items: center;
						gap: 12px;
						flex: 1;
					}
					
					.mobile-chat-doctor-avatar {
						width: 44px;
						height: 44px;
						border-radius: 22px;
						background: linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%);
						display: flex;
						align-items: center;
						justify-content: center;
						color: white;
						font-weight: 700;
						font-size: 16px;
					}
					
					.mobile-chat-doctor-name {
						font-weight: 700;
						color: #1e293b;
						font-size: 16px;
					}
					
					.mobile-chat-doctor-specialization {
						color: #64748b;
						font-size: 13px;
					}
					
					.mobile-chat-messages {
						flex: 1;
						overflow-y: auto;
						padding: 16px;
					}
					
					.mobile-chat-date-divider {
						text-align: center;
						margin: 16px 0;
						color: #64748b;
						font-size: 13px;
						font-weight: 600;
					}
					
					.mobile-chat-message {
						margin-bottom: 12px;
						display: flex;
						flex-direction: column;
					}
					
					.mobile-chat-message.own {
						align-items: flex-end;
					}
					
					.mobile-chat-message.other {
						align-items: flex-start;
					}
					
					.mobile-chat-message-content {
						max-width: 80%;
						padding: 10px 14px;
						border-radius: 18px;
						font-size: 15px;
						line-height: 1.4;
					}
					
					.mobile-chat-message.own .mobile-chat-message-content {
						background: #3b82f6;
						color: white;
						border-bottom-right-radius: 6px;
					}
					
					.mobile-chat-message.other .mobile-chat-message-content {
						background: white;
						color: #1e293b;
						border: 1px solid #e2e8f0;
						border-bottom-left-radius: 6px;
					}
					
					.mobile-chat-message-time {
						font-size: 11px;
						color: #64748b;
						margin-top: 4px;
					}
					
					.mobile-chat-typing {
						margin-bottom: 12px;
						display: flex;
						align-items: flex-start;
					}
					
					.mobile-chat-typing-dots {
						display: flex;
						gap: 3px;
						padding: 10px 14px;
						background: white;
						border: 1px solid #e2e8f0;
						border-radius: 18px;
						border-bottom-left-radius: 6px;
					}
					
					.mobile-chat-typing-dots span {
						width: 6px;
						height: 6px;
						border-radius: 50%;
						background: #94a3b8;
						animation: typing 1.4s infinite ease-in-out;
					}
					
					.mobile-chat-typing-dots span:nth-child(1) { animation-delay: -0.32s; }
					.mobile-chat-typing-dots span:nth-child(2) { animation-delay: -0.16s; }
					
					@keyframes typing {
						0%, 80%, 100% { transform: scale(0.8); opacity: 0.5; }
						40% { transform: scale(1); opacity: 1; }
					}
					
					.mobile-chat-input {
						background: white;
						border-top: 1px solid #e2e8f0;
						padding: 16px;
						position: sticky;
						bottom: 0;
					}
					
					.mobile-chat-input-wrapper {
						display: flex;
						gap: 10px;
						align-items: center;
					}
					
					.mobile-chat-input-field {
						flex: 1;
						padding: 12px 16px;
						border: 1px solid #e2e8f0;
						border-radius: 24px;
						font-size: 16px;
						outline: none;
						transition: border-color 0.2s;
					}
					
					.mobile-chat-input-field:focus {
						border-color: #3b82f6;
					}
					
					.mobile-chat-send-btn {
						background: #3b82f6;
						color: white;
						border: none;
						padding: 12px 20px;
						border-radius: 24px;
						font-weight: 600;
						cursor: pointer;
						transition: background 0.2s;
						font-size: 14px;
					}
					
					.mobile-chat-send-btn:hover:not(:disabled) {
						background: #2563eb;
					}
					
					.mobile-chat-send-btn:disabled {
						background: #94a3b8;
						cursor: not-allowed;
					}
					
					.mobile-chat-empty,
					.mobile-chat-loading,
					.mobile-chat-empty-messages {
						display: flex;
						flex-direction: column;
						align-items: center;
						justify-content: center;
						height: 100%;
						color: #64748b;
						padding: 20px;
					}
					
					.mobile-chat-empty-icon,
					.mobile-chat-empty-messages-icon {
						font-size: 56px;
						margin-bottom: 16px;
						opacity: 0.7;
					}
					
					.mobile-chat-empty-title,
					.mobile-chat-empty-messages-title {
						font-size: 20px;
						font-weight: 700;
						color: #1e293b;
						margin-bottom: 8px;
						text-align: center;
					}
					
					.mobile-chat-empty-sub,
					.mobile-chat-empty-messages-sub {
						font-size: 14px;
						margin-bottom: 24px;
						text-align: center;
					}
					
					.mobile-chat-loading-spinner {
						width: 40px;
						height: 40px;
						border: 4px solid #e2e8f0;
						border-top: 4px solid #3b82f6;
						border-radius: 50%;
						animation: spin 1s linear infinite;
						margin-bottom: 16px;
					}
					
					.mobile-chat-loading-text {
						font-size: 16px;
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
