import React, { useState, useCallback } from 'react';
import { 
  Box, 
  Fab, 
  Badge, 
  IconButton, 
  Typography, 
  Slide, 
  Paper,
  useTheme,
  useMediaQuery 
} from '@mui/material';
import { 
  Chat as ChatIcon, 
  Close as CloseIcon, 
  ArrowBack as ArrowBackIcon 
} from '@mui/icons-material';
import { useMessaging } from './useMessaging';
import { ConversationList } from './ConversationList';
import { ChatThread } from './ChatThread';
import type { UserRole } from './types';

/**
 * MessagingFAB — Floating Action Button + Full-Screen Overlay using MUI
 */

interface Props {
  userRole: UserRole;
  hideOnDesktop?: boolean;
}

export const MessagingFAB: React.FC<Props> = ({ userRole, hideOnDesktop = false }) => {
  const theme = useTheme();
  const isDesktop = useMediaQuery(theme.breakpoints.up('lg'));
  const [isOpen, setIsOpen] = useState(false);
  const [showThread, setShowThread] = useState(false);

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
  } = useMessaging({ userRole, isOpen });

  const handleOpen = useCallback(() => {
    setIsOpen(true);
    setShowThread(false);
  }, []);

  const handleClose = useCallback(() => {
    setIsOpen(false);
    setShowThread(false);
    selectConversation(null);
  }, [selectConversation]);

  const handleSelectConvo = useCallback((convo: any) => {
    selectConversation(convo);
    setShowThread(true);
  }, [selectConversation]);

  const handleBackToList = useCallback(() => {
    setShowThread(false);
    selectConversation(null);
  }, [selectConversation]);

  if (hideOnDesktop && isDesktop) return null;

  return (
    <>
      {/* FAB */}
      <Fab
        color="primary"
        aria-label="messages"
        onClick={handleOpen}
        sx={{
          position: 'fixed',
          bottom: 24,
          right: 24,
          zIndex: theme.zIndex.speedDial,
          boxShadow: '0 8px 28px rgba(59, 130, 246, 0.4)',
        }}
      >
        <Badge 
          badgeContent={totalUnread > 99 ? '99+' : totalUnread} 
          color="error"
          sx={{ '& .MuiBadge-badge': { fontWeight: 900 } }}
        >
          <ChatIcon />
        </Badge>
      </Fab>

      {/* Overlay */}
      <Slide direction="up" in={isOpen} mountOnEnter unmountOnExit>
        <Paper
          elevation={0}
          sx={{
            position: 'fixed',
            inset: 0,
            zIndex: theme.zIndex.modal + 1,
            display: 'flex',
            flexDirection: 'column',
            bgcolor: 'background.paper',
            background: 'rgba(12, 19, 45, 0.7)',
            backdropFilter: 'blur(32px)',
            WebkitBackdropFilter: 'blur(32px)',
          }}
        >
          {/* Header */}
          <Box sx={{ p: 1.5, px: 2, display: 'flex', alignItems: 'center', gap: 2, borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
            {showThread && (
              <IconButton size="small" onClick={handleBackToList}>
                <ArrowBackIcon />
              </IconButton>
            )}
            <Typography variant="h6" sx={{ fontWeight: 800, fontFamily: 'Outfit', flex: 1 }}>
              {showThread && activeConversation ? activeConversation.name : 'Messages'}
            </Typography>
            <IconButton size="small" onClick={handleClose}>
              <CloseIcon />
            </IconButton>
          </Box>

          {/* Content Area */}
          <Box sx={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
            {!showThread ? (
              <ConversationList
                conversations={conversations}
                activeId=""
                onSelect={handleSelectConvo}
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
            ) : (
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
                onBack={handleBackToList}
                onTyping={emitTyping}
                userRole={userRole}
              />
            )}
          </Box>
        </Paper>
      </Slide>
    </>
  );
};

export default MessagingFAB;
