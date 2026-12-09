import React, { useState, useCallback } from 'react';
import { Box, Paper, useTheme, useMediaQuery } from '@mui/material';
import { useMessaging } from './MessagingContext';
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
    initiateCall,
  } = useMessaging();

  const [mobileShowThread, setMobileShowThread] = useState(false);

  const handleSelectConversation = useCallback((convo: any) => {
    selectConversation(convo);
    setMobileShowThread(true);
  }, [selectConversation]);

  const handleBack = useCallback(() => {
    setMobileShowThread(false);
    selectConversation(null);
  }, [selectConversation]);

  // Plain white panel — the old glass style was a dark blurred card.
  const panelStyle = {
    background: '#ffffff',
    border: '1px solid #e2e8f0',
    boxShadow: 'none',
  };

  return (
    <Box sx={{ position: 'relative', width: '100%', height: '100%' }}>
      <Paper
        elevation={0}
        sx={{
          display: 'flex',
          height: { xs: 'calc(100vh - 116px)', md: 'calc(100vh - 64px)' }, // Precise height to align with sidebar-bottom
          width: '100%',
          borderRadius: '6px',
          overflow: 'hidden',
          position: 'relative',
          ...panelStyle
        }}
      >
        {/* Sidebar: Conversation List */}
        <Box
          sx={{
            display: isMobile && mobileShowThread ? 'none' : 'flex',
            flexDirection: 'column',
            width: isMobile ? '100%' : 380,
            borderRight: isMobile ? 'none' : '1px solid #e2e8f0',
            bgcolor: '#f8fafc',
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
    </Box>
  );
};

export default MessagingPage;
