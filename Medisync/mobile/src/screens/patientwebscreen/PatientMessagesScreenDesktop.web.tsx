import React from 'react';
import { useAuth } from '../../context/AuthContext.web';
import { usePatientMessagesData, getInitials, formatLastMessageTime } from './shared/PatientMessagesShared';
import { usePatientWebNav } from '../../navigation/PatientWebNavContext';

export default function PatientMessagesScreenDesktop() {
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
			<div style={{ display: 'flex', minHeight: '100vh', alignItems: 'center', justifyContent: 'center', background: '#f8fafc' }}>
				<div style={{ width: 40, height: 40, border: '4px solid #e2e8f0', borderTop: '4px solid #3b82f6', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
				<style>{'@keyframes spin {0% {transform: rotate(0)} 100% {transform: rotate(360deg)}}'}</style>
			</div>
		);
	}

	return (
		<div className="desktop-container">
			<div className="desktop-header">
				<div className="desktop-header-title">Messages</div>
				<div className="desktop-user-info">
					<div className="desktop-user-name">{user ? `${user.first_name} ${user.last_name}` : 'User'}</div>
					<div className="desktop-user-avatar">
						<div className="desktop-user-avatar-text">{user ? getInitials(user.first_name || '', user.last_name || '') : 'U'}</div>
					</div>
				</div>
			</div>

			<div className="desktop-content">
				<div className="desktop-left-panel">
					<div className="desktop-search">
						<div className="desktop-search-icon">🔍</div>
						<input className="desktop-search-input" placeholder="Search doctors..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
					</div>
					<div className="desktop-section-title">Available Doctors</div>
					<div className="desktop-list">
						{filteredDoctors.length > 0 ? (
							filteredDoctors.map((doctor) => (
								<div className="desktop-row" key={doctor.id} onClick={() => goToChat(doctor)}>
									<div className="desktop-avatar">
										<div className="desktop-avatar-text">{getInitials(doctor.first_name, doctor.last_name)}</div>
									</div>
									<div className="desktop-row-main">
										<div className="desktop-row-name">Dr. {doctor.first_name} {doctor.last_name}</div>
										<div className="desktop-row-sub">{doctor.specialization}</div>
									</div>
								</div>
							))
						) : (
							<div className="desktop-empty">
								<div className="desktop-empty-icon">👨‍⚕️</div>
								<div className="desktop-empty-title">No doctors available</div>
								<div className="desktop-empty-sub">Check your network connection or try refreshing</div>
							</div>
						)}
					</div>
				</div>

				<div className="desktop-right-panel">
					<div className="desktop-section-title">Recent Conversations</div>
					<div className="desktop-list">
						{filteredConversations.length > 0 ? (
							filteredConversations.map((doctor) => (
								<div className="desktop-row" key={doctor.id} onClick={() => goToChat(doctor)}>
									<div className="desktop-avatar">
										<div className="desktop-avatar-text">{getInitials(doctor.first_name, doctor.last_name)}</div>
									</div>
									<div className="desktop-row-main">
										<div className="desktop-row-name">Dr. {doctor.first_name} {doctor.last_name}</div>
										<div className="desktop-row-meta">
											<div className="desktop-row-time">{formatLastMessageTime(doctor.lastMessageTime)}</div>
										</div>
										<div className="desktop-row-last">{doctor.lastMessage}</div>
									</div>
								</div>
							))
						) : (
							<div className="desktop-empty">
								<div className="desktop-empty-icon">
									💬
								</div>
								<div className="desktop-empty-title">No conversations yet</div>
								<div className="desktop-empty-sub">Start a conversation with your doctor</div>
							</div>
						)}
					</div>
				</div>
			</div>

			<style dangerouslySetInnerHTML={{
				__html: `
					.desktop-container { background: #f8fafc; min-height: 100vh; font-family: -apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif; }
					.desktop-header { background: #3b82f6; color: #fff; padding: 16px 20px; display:flex; align-items:center; justify-content:space-between; }
					.desktop-header-title { font-weight:700; font-size: 20px; letter-spacing: .5px; }
					.desktop-user-info { display:flex; align-items:center; gap: 10px; }
					.desktop-user-name { font-weight:600; }
					.desktop-user-avatar { width: 36px; height: 36px; border-radius: 18px; background:#fff; color:#3b82f6; display:flex; align-items:center; justify-content:center; font-weight:700; }
					.desktop-user-avatar-text { font-size: 14px; }
					.desktop-content { display:flex; gap: 20px; padding: 20px; }
					.desktop-left-panel { width: 32%; min-width: 300px; max-width: 420px; background:#fff; border:1px solid #e2e8f0; border-radius: 12px; padding: 16px; }
					.desktop-right-panel { flex:1; background:#fff; border:1px solid #e2e8f0; border-radius: 12px; padding: 16px; }
					.desktop-search { display:flex; align-items:center; gap: 10px; background:#f1f5f9; padding: 10px 12px; border-radius: 12px; margin-bottom: 14px; }
					.desktop-search-input { flex:1; border:none; background:none; outline:none; font-size: 16px; color:#1e293b; }
					.desktop-section-title { font-size: 16px; font-weight: 700; color:#1e293b; margin: 10px 0; }
					.desktop-list { display:flex; flex-direction:column; gap: 8px; }
					.desktop-row { display:flex; gap: 12px; align-items:flex-start; padding: 12px; border:1px solid #e2e8f0; border-radius: 12px; cursor:pointer; transition:.2s; }
					.desktop-row:hover { border-color:#3b82f6; box-shadow:0 4px 14px rgba(59,130,246,.12); transform: translateY(-1px); }
					.desktop-avatar { width:48px; height:48px; border-radius:24px; background: linear-gradient(135deg,#3b82f6 0%,#1d4ed8 100%); color:#fff; display:flex; align-items:center; justify-content:center; font-weight:700; }
					.desktop-avatar-text { font-size: 16px; }
					.desktop-row-main { flex:1; min-width:0; }
					.desktop-row-name { font-weight:600; color:#1e293b; margin-bottom: 4px; }
					.desktop-row-sub { color:#64748b; font-size: 13px; }
					.desktop-row-meta { display:flex; justify-content:space-between; align-items:center; color:#64748b; font-size:12px; margin-bottom: 6px; }
					.desktop-row-time { white-space:nowrap; }
					.desktop-row-last { color:#64748b; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
					.desktop-empty { text-align:center; padding: 32px 12px; color:#64748b; }
					.desktop-empty-icon { font-size: 56px; opacity:.7; margin-bottom: 10px; }
					.desktop-empty-title { font-weight:700; color:#1e293b; margin-bottom: 6px; }
					.desktop-empty-sub { }
				`}}
			/>
		</div>
	);
}
