import React from 'react';
import { useDoctorChatLogic } from './shared/DoctorChatShared';

interface DoctorChatScreenMobileProps {
  selectedPatient?: any;
  onBackToMessages?: () => void;
}

export default function DoctorChatScreenMobile({ selectedPatient: initialPatient, onBackToMessages }: DoctorChatScreenMobileProps) {
	const {
		user,
		patients,
		selectedPatient,
		messages,
		newMessage,
		setNewMessage,
		loading,
		patientsLoading,
		messagesEndRef,
		handlePatientSelect,
		resetToPatientList,
		sendMessage,
		formatTime,
		formatDate,
		getInitials,
	} = useDoctorChatLogic();

	// Auto-select the patient if provided as prop
	React.useEffect(() => {
		if (initialPatient && !selectedPatient) {
			handlePatientSelect(initialPatient);
		}
	}, [initialPatient, selectedPatient, handlePatientSelect]);

	if (!user || user.role !== 'DOCTOR') {
		return <div className="container"><div className="error-text">Access denied. Only doctors can view this screen.</div></div>;
	}

	// Show patient list if no patient selected
	if (!selectedPatient) {
		return (
			<div className="mobile-container">
				<div className="mobile-header">
					<h1 className="mobile-header-title">Patients</h1>
					<p className="mobile-header-subtitle">Select a patient to start chatting</p>
				</div>

				{patientsLoading ? (
					<div className="loading-container">
						<div className="loading-text">Loading patients...</div>
					</div>
				) : (
					<div className="mobile-patients-list">
						{patients.map((patient) => (
							<div key={patient.id} className="mobile-patient-card" onClick={() => handlePatientSelect(patient)}>
								<div className="mobile-patient-avatar">
									<span className="mobile-avatar-text">{getInitials(`${patient.first_name} ${patient.last_name}`)}</span>
								</div>
								<div className="mobile-patient-info">
									<div className="mobile-patient-name">{patient.first_name} {patient.last_name}</div>
									<div className="mobile-patient-email">{patient.email}</div>
									{patient.lastMessage && <div className="mobile-last-message">{patient.lastMessage}</div>}
								</div>
								{patient.unreadCount > 0 && (
									<div className="mobile-unread-badge">
										<span className="mobile-unread-count">{patient.unreadCount}</span>
									</div>
								)}
							</div>
						))}
					</div>
				)}

				<style dangerouslySetInnerHTML={{ __html: `
					.mobile-container { padding: 20px; background-color: #f8fafc; min-height: 100vh; }
					.mobile-header { text-align: center; margin-bottom: 24px; }
					.mobile-header-title { font-size: 24px; font-weight: 600; color: #1e293b; margin: 0 0 8px 0; }
					.mobile-header-subtitle { font-size: 16px; color: #64748b; margin: 0; }
					.mobile-patients-list { display: flex; flex-direction: column; gap: 12px; }
					.mobile-patient-card { display: flex; align-items: center; padding: 16px; background-color: white; border-radius: 12px; border: 1px solid #e2e8f0; cursor: pointer; transition: all 0.2s ease; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
					.mobile-patient-card:hover { border-color: #3b82f6; box-shadow: 0 4px 8px rgba(0,0,0,0.15); }
					.mobile-patient-avatar { width: 48px; height: 48px; border-radius: 24px; background-color: #3b82f6; display: flex; justify-content: center; align-items: center; margin-right: 16px; flex-shrink: 0; }
					.mobile-avatar-text { color: white; font-weight: 600; font-size: 16px; }
					.mobile-patient-info { flex: 1; min-width: 0; }
					.mobile-patient-name { font-size: 16px; font-weight: 600; color: #1e293b; margin-bottom: 4px; }
					.mobile-patient-email { font-size: 14px; color: #64748b; margin-bottom: 4px; }
					.mobile-last-message { font-size: 14px; color: #94a3b8; font-style: italic; }
					.mobile-unread-badge { background-color: #ef4444; border-radius: 12px; min-width: 24px; height: 24px; display: flex; justify-content: center; align-items: center; flex-shrink: 0; }
					.mobile-unread-count { color: white; font-size: 12px; font-weight: 600; }
					.loading-container { display: flex; justify-content: center; align-items: center; padding: 40px; }
					.loading-text { font-size: 16px; color: #64748b; }
				` }} />
			</div>
		);
	}

	// Show chat if patient is selected
	return (
		<div className="mobile-chat-container">
			<div className="mobile-chat-header">
				<button className="mobile-back-button" onClick={onBackToMessages || resetToPatientList}>← Back</button>
				<div className="mobile-chat-header-info">
					<div className="mobile-chat-avatar">
						<span className="mobile-chat-avatar-text">{getInitials(`${selectedPatient.first_name} ${selectedPatient.last_name}`)}</span>
					</div>
					<div>
						<div className="mobile-chat-name">{selectedPatient.first_name} {selectedPatient.last_name}</div>
						<div className="mobile-chat-email">{selectedPatient.email}</div>
					</div>
				</div>
			</div>

			{loading ? (
				<div className="mobile-loading-container">
					<div className="mobile-loading-text">Loading messages...</div>
				</div>
			) : (
				<div className="mobile-messages-container">
					{messages.map((message, index) => {
						const isOwn = message.senderId === user?.id;
						const showDate = index === 0 || formatDate(message.timestamp) !== formatDate(messages[index - 1].timestamp);
						return (
							<div key={message.id}>
								{showDate && (
									<div className="mobile-date-separator">
										<span className="mobile-date-separator-text">{formatDate(message.timestamp)}</span>
									</div>
								)}
								<div className={`mobile-message-container ${isOwn ? 'mobile-own-message' : 'mobile-other-message'}`}>
									{!isOwn && (
										<div className="mobile-other-avatar">
											<span className="mobile-other-avatar-text">{getInitials(`${selectedPatient.first_name} ${selectedPatient.last_name}`)}</span>
										</div>
									)}
									<div className={`mobile-message-bubble ${isOwn ? 'mobile-own-bubble' : 'mobile-other-bubble'}`}>
										<div className="mobile-message-text">{message.content}</div>
										<div className="mobile-message-footer">
											<span className={`mobile-message-time ${isOwn ? 'mobile-own-time' : 'mobile-other-time'}`}>
												{formatTime(message.timestamp)}
											</span>
										</div>
									</div>
								</div>
							</div>
						);
					})}
					<div ref={messagesEndRef} />
				</div>
			)}

			<div className="mobile-input-container">
				<div className="mobile-input-wrapper">
					<textarea 
						className="mobile-message-input" 
						placeholder="Type your message..." 
						value={newMessage} 
						onChange={(e) => setNewMessage((e.target as any).value)} 
						maxLength={500} 
						rows={1} 
					/>
					<button 
						className={`mobile-send-button ${newMessage.trim() ? 'mobile-active' : 'mobile-inactive'}`} 
						onClick={sendMessage} 
						disabled={!newMessage.trim()}
					>
						📤
					</button>
				</div>
			</div>

			<style dangerouslySetInnerHTML={{ __html: `
				.mobile-chat-container {
					display: flex;
					flex-direction: column;
					height: 100vh;
					background-color: #f8fafc;
					font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
					position: fixed;
					top: 0;
					left: 0;
					right: 0;
					bottom: 0;
					z-index: 999;
					overflow: hidden;
				}

				.mobile-chat-header {
					background-color: white;
					padding: 16px;
					border-bottom: 1px solid #e2e8f0;
					display: flex;
					align-items: center;
					gap: 12px;
					position: fixed;
					top: 0;
					left: 0;
					right: 0;
					z-index: 1000;
					box-shadow: 0 2px 4px rgba(0,0,0,0.1);
				}

				.mobile-back-button {
					background: none;
					border: none;
					color: #3b82f6;
					font-weight: 600;
					font-size: 16px;
					cursor: pointer;
					padding: 8px;
					border-radius: 8px;
					transition: background-color 0.2s;
				}

				.mobile-back-button:hover {
					background-color: #f1f5f9;
				}

				.mobile-chat-header-info {
					display: flex;
					align-items: center;
					gap: 12px;
				}

				.mobile-chat-avatar {
					width: 40px;
					height: 40px;
					border-radius: 20px;
					background-color: #3b82f6;
					display: flex;
					justify-content: center;
					align-items: center;
				}

				.mobile-chat-avatar-text {
					color: white;
					font-weight: 600;
					font-size: 14px;
				}

				.mobile-chat-name {
					font-size: 16px;
					font-weight: 600;
					color: #1e293b;
				}

				.mobile-chat-email {
					font-size: 12px;
					color: #64748b;
				}

				.mobile-messages-container {
					flex: 1;
					padding: 20px;
					padding-top: 80px;
					padding-bottom: 120px;
					overflow-y: auto;
					display: flex;
					flex-direction: column;
					gap: 8px;
					-webkit-overflow-scrolling: touch;
					scroll-behavior: smooth;
				}

				.mobile-date-separator {
					text-align: center;
					margin: 16px 0;
				}

				.mobile-date-separator-text {
					font-size: 12px;
					color: #64748b;
					background-color: #f1f5f9;
					padding: 6px 12px;
					border-radius: 12px;
					font-weight: 500;
				}

				.mobile-message-container {
					display: flex;
					align-items: flex-end;
					gap: 8px;
				}

				.mobile-message-container.mobile-own-message {
					justify-content: flex-end;
				}

				.mobile-message-container.mobile-other-message {
					justify-content: flex-start;
				}

				.mobile-other-avatar {
					width: 32px;
					height: 32px;
					border-radius: 16px;
					background-color: #3b82f6;
					display: flex;
					justify-content: center;
					align-items: center;
					margin-right: 8px;
					flex-shrink: 0;
				}

				.mobile-other-avatar-text {
					color: white;
					font-weight: 600;
					font-size: 12px;
				}

				.mobile-message-bubble {
					max-width: 70%;
					padding: 12px 16px;
					border-radius: 20px;
					position: relative;
				}

				.mobile-own-bubble {
					background-color: #3b82f6;
					color: white;
					border-bottom-right-radius: 6px;
				}

				.mobile-other-bubble {
					background-color: #f1f5f9;
					color: #1e293b;
					border-bottom-left-radius: 6px;
				}

				.mobile-message-text {
					font-size: 16px;
					line-height: 22px;
					margin-bottom: 6px;
					word-wrap: break-word;
				}

				.mobile-message-footer {
					display: flex;
					justify-content: space-between;
					align-items: center;
					margin-top: 4px;
				}

				.mobile-message-time {
					font-size: 11px;
					font-weight: 500;
				}

				.mobile-own-time {
					color: #dbeafe;
					text-align: right;
				}

				.mobile-other-time {
					color: #94a3b8;
				}

				.mobile-input-container {
					background-color: white;
					border-top: 1px solid #e2e8f0;
					padding: 20px;
					position: fixed;
					bottom: 0;
					left: 0;
					right: 0;
					z-index: 1000;
					box-shadow: 0 -2px 10px rgba(0,0,0,0.1);
				}

				.mobile-input-wrapper {
					display: flex;
					align-items: flex-end;
					gap: 12px;
				}

				.mobile-message-input {
					flex: 1;
					background-color: #f8fafc;
					border: 1px solid #e2e8f0;
					border-radius: 24px;
					padding: 12px 20px;
					font-size: 16px;
					color: #1e293b;
					resize: none;
					font-family: inherit;
					outline: none;
					transition: border-color 0.2s;
				}

				.mobile-message-input:focus {
					border-color: #3b82f6;
				}

				.mobile-send-button {
					width: 44px;
					height: 44px;
					border-radius: 22px;
					border: none;
					display: flex;
					justify-content: center;
					align-items: center;
					cursor: pointer;
					font-size: 18px;
					transition: background-color 0.2s;
				}

				.mobile-send-button.mobile-active {
					background-color: #3b82f6;
				}

				.mobile-send-button.mobile-inactive {
					background-color: #e2e8f0;
					cursor: not-allowed;
				}

				.mobile-send-button.mobile-active:hover {
					background-color: #2563eb;
				}

				.mobile-loading-container {
					flex: 1;
					display: flex;
					justify-content: center;
					align-items: center;
					padding-top: 80px;
				}

				.mobile-loading-text {
					font-size: 16px;
					color: #64748b;
				}

				.error-text {
					font-size: 16px;
					color: #ef4444;
					text-align: center;
					margin-top: 100px;
				}
			` }} />
		</div>
	);
}
