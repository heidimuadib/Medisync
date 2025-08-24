import React from 'react';
import { useAuth } from '../../context/AuthContext.web';
import { usePatientMessagesData, getInitials, formatLastMessageTime } from './shared/PatientMessagesShared';
import { usePatientWebNav } from '../../navigation/PatientWebNavContext';

export default function PatientMessagesScreenMobile() {
	const { user } = useAuth();
	const { setActiveScreen, setSelectedDoctor } = usePatientWebNav();
	const {
		loading,
		searchQuery,
		setSearchQuery,
		filteredDoctors,
		filteredConversations,
		handleDoctorPress,
	} = usePatientMessagesData();

	const goToChat = (doctor: any) => {
		setSelectedDoctor(doctor);
		setActiveScreen('chat');
		if (handleDoctorPress) handleDoctorPress(doctor);
	};

	if (loading) {
		return (
			<div className="loading-container">
				<div className="loading-spinner"></div>
				<div className="loading-text">Loading doctors...</div>
				<style dangerouslySetInnerHTML={{ __html: `
					.loading-container{display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:100vh;background:#f8fafc}
					.loading-spinner{width:40px;height:40px;border:4px solid #e2e8f0;border-top:4px solid #3b82f6;border-radius:50%;animation:spin 1s linear infinite;margin-bottom:16px}
					.loading-text{font-size:18px;color:#64748b;font-weight:500}
					@keyframes spin{0%{transform:rotate(0)}100%{transform:rotate(360deg)}}
				`}} />
			</div>
		);
	}

	return (
		<div className="mobile-messages-container">
			<div className="mobile-header">
				<div className="mobile-header-content">
					<h1 className="mobile-header-title">Messages</h1>
					<div className="mobile-user-info">
						<span className="mobile-user-name">{user ? `${user.first_name} ${user.last_name}` : 'User'}</span>
						<div className="mobile-user-avatar"><span className="mobile-user-avatar-text">{user ? getInitials(user.first_name || '', user.last_name || '') : 'U'}</span></div>
					</div>
				</div>
			</div>

			<div className="mobile-search-container">
				<div className="mobile-search-wrapper">
					<span className="mobile-search-icon">🔍</span>
					<input className="mobile-search-input" placeholder="Search doctors..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
				</div>
			</div>

			<div className="mobile-carousel-section">
				<h2 className="mobile-section-title">Available Doctors</h2>
				{filteredDoctors.length > 0 ? (
					<div className="mobile-doctors-carousel">
						{filteredDoctors.map((d) => (
							<div key={d.id} className="mobile-doctor-card" onClick={() => goToChat(d)}>
								<div className="mobile-avatar-container">
									<span className="mobile-avatar-text">{getInitials(d.first_name, d.last_name)}</span>
								</div>
								<div className="mobile-doctor-name">Dr. {d.first_name} {d.last_name}</div>
								<div className="mobile-doctor-specialization">{d.specialization}</div>
							</div>
						))}
					</div>
				) : (
					<div className="mobile-empty-carousel-state">
						<div className="mobile-empty-icon">👨‍⚕️</div>
						<div className="mobile-empty-text">No doctors available</div>
						<div className="mobile-empty-subtext">Check back later for available doctors</div>
					</div>
				)}
			</div>

			<div className="mobile-conversations-section">
				<h2 className="mobile-section-title">Recent Conversations</h2>
				{filteredConversations.length > 0 ? (
					<div className="mobile-conversations-list">
						{filteredConversations.map((d) => (
							<div key={d.id} className="mobile-conversation-item" onClick={() => goToChat(d)}>
								<div className="mobile-conversation-avatar"><span className="mobile-conversation-avatar-text">{getInitials(d.first_name, d.last_name)}</span></div>
								<div className="mobile-conversation-content">
									<div className="mobile-conversation-header">
										<div className="mobile-conversation-name">Dr. {d.first_name} {d.last_name}</div>
										<div className="mobile-conversation-time">{formatLastMessageTime(d.lastMessageTime)}</div>
									</div>
									<div className="mobile-last-message">{d.lastMessage}</div>
								</div>
							</div>
						))}
					</div>
				) : (
					<div className="mobile-empty-state">
						<div className="mobile-empty-state-icon">💬</div>
						<div className="mobile-empty-state-title">No conversations yet</div>
						<div className="mobile-empty-subtitle">Start a conversation with your doctor</div>
					</div>
				)}
			</div>

			<style dangerouslySetInnerHTML={{ __html: `
				.mobile-messages-container { min-height:100vh; background:#f8fafc; font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif; }
				.mobile-header { background: linear-gradient(135deg,#3b82f6 0%,#1d4ed8 100%); padding: 20px 0; }
				.mobile-header-content { max-width: 1200px; margin: 0 auto; padding: 0 20px; display:flex; align-items:center; justify-content:space-between; }
				.mobile-header-title { color:#fff; font-weight:700; font-size: 22px; }
				.mobile-user-info { display:flex; align-items:center; gap:10px; }
				.mobile-user-name { color:#fff; font-weight:600; }
				.mobile-user-avatar { width:36px; height:36px; border-radius:18px; background:rgba(255,255,255,.25); display:flex; align-items:center; justify-content:center; border:2px solid rgba(255,255,255,.35); }
				.mobile-user-avatar-text { color:#fff; font-weight:700; font-size: 14px; }
				.mobile-search-container { background:#fff; padding: 16px 20px; border-bottom:1px solid #e2e8f0; }
				.mobile-search-wrapper { display:flex; align-items:center; gap:10px; background:#f1f5f9; padding: 10px 14px; border-radius: 12px; }
				.mobile-search-input { border:none; background:none; outline:none; flex:1; font-size: 16px; color:#1e293b; }
				.mobile-carousel-section { background:#fff; padding: 18px 20px; border-bottom:1px solid #e2e8f0; }
				.mobile-section-title { font-weight:700; color:#1e293b; margin-bottom: 10px; }
				.mobile-doctors-carousel { display:flex; gap:12px; overflow-x:auto; padding-bottom: 4px; }
				.mobile-doctor-card { min-width: 110px; border:1px solid #e2e8f0; border-radius:12px; padding: 12px 10px; text-align:center; transition:.2s; cursor:pointer; }
				.mobile-doctor-card:hover { border-color:#3b82f6; box-shadow:0 4px 12px rgba(59,130,246,.12) }
				.mobile-avatar-container { width:60px; height:60px; border-radius:30px; background: linear-gradient(135deg,#3b82f6 0%,#1d4ed8 100%); display:flex; align-items:center; justify-content:center; color:#fff; font-weight:700; margin: 0 auto 8px auto; }
				.mobile-avatar-text { font-size:18px; }
				.mobile-doctor-name { font-size: 14px; font-weight:600; color:#1e293b; margin-bottom:4px; }
				.mobile-doctor-specialization { font-size: 12px; color:#64748b; }
				.mobile-conversations-section { background:#fff; padding: 18px 20px; }
				.mobile-conversations-list { display:flex; flex-direction:column; gap:8px; }
				.mobile-conversation-item { display:flex; gap:12px; align-items:center; padding: 12px; border:1px solid #e2e8f0; border-radius: 12px; transition:.2s; cursor:pointer; }
				.mobile-conversation-item:hover { border-color:#3b82f6; box-shadow:0 4px 12px rgba(59,130,246,.08) }
				.mobile-conversation-avatar { width:48px; height:48px; border-radius:24px; background: linear-gradient(135deg,#3b82f6 0%,#1d4ed8 100%); display:flex; align-items:center; justify-content:center; color:#fff; font-weight:700; }
				.mobile-conversation-avatar-text { font-size:16px; }
				.mobile-conversation-content { flex:1; min-width:0; }
				.mobile-conversation-header { display:flex; align-items:center; justify-content:space-between; margin-bottom:4px; }
				.mobile-conversation-name { font-weight:600; color:#1e293b; }
				.mobile-conversation-time { color:#64748b; font-size:12px; white-space:nowrap; margin-left:8px; }
				.mobile-last-message { color:#64748b; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
				.mobile-empty-carousel-state,.mobile-empty-state { text-align:center; padding: 28px 12px; color:#64748b; }
				.mobile-empty-icon { font-size: 56px; opacity:.7; margin-bottom: 10px; }
				.mobile-empty-text,.mobile-empty-state-title { font-weight:700; color:#1e293b; margin-bottom: 6px; }
				.mobile-empty-subtext,.mobile-empty-subtitle { font-size: 14px; color: #94a3b8; }
			`}} />
		</div>
	);
}
