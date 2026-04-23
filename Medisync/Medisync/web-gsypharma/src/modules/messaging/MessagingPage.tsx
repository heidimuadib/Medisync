import React, { useState, useCallback } from 'react';
import { Box, Paper, useTheme, useMediaQuery } from '@mui/material';
import { useMessaging } from './useMessaging';
import { ConversationList } from './ConversationList';
import { ChatThread } from './ChatThread';
import { CallOverlay } from './CallOverlay';
import type { UserRole } from './types';

/**
 * MessagingPage — Full messaging page using MUI layout units
 */

interface Props {
  userRole: UserRole;
}

export const MessagingPage: React.FC<Props> = ({ userRole }) => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  
  const {
    conversations,
    activeConversation,
    messages,
    loading,
    messagesLoading,
    search,
    setSearch,
    filterTab,
    setFilterTab,
    totalUnread,
    typingUsers,
    currentUserId,
    staffList,
    selectedStaff,
    selectConversation,
    selectStaff,
    sendMessage,
    sendImage,
    sendAudio,
    sendFile,
    emitTyping,
    localStream,
    remoteStream,
    isCalling,
    isRinging,
    callType,
    initiateCall,
    answerCall,
    endCall,
    toggleMute,
    toggleVideo,
  } = useMessaging({ userRole, isOpen: true });

  const [mobileShowThread, setMobileShowThread] = useState(false);

  const handleSelectConversation = useCallback((convo: any) => {
    selectConversation(convo);
    setMobileShowThread(true);
  }, [selectConversation]);

  const handleBack = useCallback(() => {
    setMobileShowThread(false);
    selectConversation(null);
  }, [selectConversation]);

  // Design tokens for glassmorphism
  const glassStyle = {
    background: 'rgba(12, 19, 45, 0.4)',
    backdropFilter: 'blur(20px)',
    WebkitBackdropFilter: 'blur(20px)',
    border: '1px solid rgba(255, 255, 255, 0.08)',
    boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
  };

  return (
    <Box sx={{ position: 'relative', width: '100%', height: '100%' }}>
      <Paper
        elevation={0}
        sx={{
          display: 'flex',
          height: { xs: 'calc(100vh - 116px)', md: 'calc(100vh - 64px)' }, // Precise height to align with sidebar-bottom
          width: '100%',
          borderRadius: 4,
          overflow: 'hidden',
          position: 'relative',
          ...glassStyle
        }}
      >
        {/* Sidebar: Conversation List */}
        <Box
          sx={{
            display: isMobile && mobileShowThread ? 'none' : 'flex',
            flexDirection: 'column',
            width: isMobile ? '100%' : 380,
            borderRight: isMobile ? 'none' : '1px solid rgba(255,255,255,0.08)',
            bgcolor: 'rgba(0,0,0,0.1)',
            height: '100%',
            overflow: 'hidden'
          }}
        >
          <ConversationList
            conversations={conversations}
            activeId={activeConversation?.id || ''}
            onSelect={handleSelectConversation}
            search={search}
            onSearchChange={setSearch}
            filterTab={filterTab}
            onFilterChange={setFilterTab}
            loading={loading}
            totalUnread={totalUnread}
            userRole={userRole}
            staffList={staffList}
            selectedStaff={selectedStaff}
            onStaffSelect={selectStaff}
          />
        </Box>

        {/* Main Content: Chat Thread */}
        <Box
          sx={{
            display: isMobile && !mobileShowThread ? 'none' : 'flex',
            flexDirection: 'column',
            flex: 1,
            height: '100%',
            minWidth: 0,
            overflow: 'hidden'
          }}
        >
          <ChatThread
            conversation={activeConversation}
            messages={messages}
            loading={messagesLoading}
            currentUserId={currentUserId}
            typingUsers={typingUsers}
            onSendMessage={sendMessage}
            onSendImage={sendImage}
            onSendAudio={sendAudio}
            onSendFile={sendFile}
            onBack={handleBack}
            onTyping={emitTyping}
            onCallAudio={() => initiateCall('audio')}
            onCallVideo={() => initiateCall('video')}
            userRole={userRole}
          />
        </Box>
      </Paper>

      {/* Call Overlay */}
      <CallOverlay
        isCalling={isCalling}
        isRinging={isRinging}
        callType={callType}
        localStream={localStream}
        remoteStream={remoteStream}
        partnerName={activeConversation?.name || 'Unknown'}
        partnerAvatar={activeConversation?.profile_picture_url}
        onAnswer={answerCall}
        onReject={endCall}
        onEndCall={endCall}
        onToggleMute={toggleMute}
        onToggleVideo={toggleVideo}
      />
    </Box>
  );
};

export default MessagingPage;
