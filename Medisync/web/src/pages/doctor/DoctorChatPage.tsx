import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useSocket } from '../../context/SocketContext';
import { useAuth } from '../../context/AuthContext';
import { useQuery } from '@tanstack/react-query';
import api from '../../services/api';
import {
  Container,
  Typography,
  Box,
  TextField,
  Button,
  List,
  ListItem,
  ListItemText,
  Paper,
  Grid,
  Avatar,
  Chip,
  Divider,
  IconButton,
  Badge,
  CircularProgress,
  Alert,
} from '@mui/material';
import {
  Send as SendIcon,
  Person as PersonIcon,
  Chat as ChatIcon,
  Refresh as RefreshIcon,
} from '@mui/icons-material';

interface Patient {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  lastMessage?: string;
  lastMessageTime?: string;
  unreadCount: number;
}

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

const fetchPatientsWithConversations = async () => {
  const { data } = await api.get('/users/patients/conversations');
  return data;
};

const fetchMessages = async (patientId: string) => {
  const { data } = await api.get(`/chat/messages/${patientId}`);
  return data;
};

const DoctorChatPage = () => {
  const socketContext = useSocket();
  const socket = socketContext.socket;
  const { user } = useAuth();
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [typingTimeout, setTypingTimeout] = useState<NodeJS.Timeout | null>(null);

  // Fetch patients with conversations
  const { data: patients, isLoading: patientsLoading, refetch: refetchPatients } = useQuery<Patient[]>({
    queryKey: ['patientsConversations'],
    queryFn: fetchPatientsWithConversations,
    enabled: !!user,
  });

  // Fetch messages for selected patient
  const { data: fetchedMessages, refetch: refetchMessages } = useQuery<Message[]>({
    queryKey: ['messages', selectedPatient?.id],
    queryFn: () => fetchMessages(selectedPatient!.id),
    enabled: !!selectedPatient,
    select: (data) => data.map((msg: any) => ({
      id: msg.id,
      senderId: msg.sender_id,
      senderName: msg.sender_id === user?.id ? `${user?.first_name || ''} ${user?.last_name || ''}` : `${selectedPatient?.first_name || ''} ${selectedPatient?.last_name || ''}`,
      receiverId: msg.receiver_id,
      content: msg.content,
      timestamp: msg.created_at,
      isRead: msg.is_read || false,
      status: 'read' as const,
    })),
  });

  // Update messages when fetched messages change
  useEffect(() => {
    if (fetchedMessages) {
      setMessages(fetchedMessages);
    }
  }, [fetchedMessages]);

  // Scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Socket event handlers
  useEffect(() => {
    if (!socket || !selectedPatient) return;

    // Use standardized room ID format for consistency
    // Always use the format: chat_${smallerId}_${largerId}
    const roomId = `chat_${Math.min(parseInt(user?.id || '0'), parseInt(selectedPatient.id || '0'))}_${Math.max(parseInt(user?.id || '0'), parseInt(selectedPatient.id || '0'))}`;
    
    console.log('Web - Joining standardized chat room:', roomId);
    // Join chat room
    socket.emit('chat:join', { roomId });

    // Listen for new messages
    socket.on('chat:message', (receivedMessage: any) => {
      console.log('Received message:', receivedMessage);
      
      // Normalize IDs to strings to avoid type mismatch (server may send numbers)
      const sId = String(receivedMessage.senderId);
      const rId = String(receivedMessage.receiverId);
      const me = String(user?.id || '');
      const patient = String(selectedPatient.id);
      
      if ((sId === patient && rId === me) || (sId === me && rId === patient)) {
        
        setMessages((prevMessages) => {
          // Replace optimistic message if it's our own
          if (sId === me) {
            return prevMessages.map(msg => 
              msg.id.startsWith('temp_') && msg.senderId === user?.id && msg.content === receivedMessage.messageText
                ? {
                    id: receivedMessage.id,
                    senderId: sId,
                    senderName: `${user?.first_name || ''} ${user?.last_name || ''}`,
                    receiverId: rId,
                    content: receivedMessage.messageText,
                    timestamp: receivedMessage.sent_at,
                    isRead: false,
                    status: 'delivered',
                  }
                : msg
            );
          }
          
          // Add new message from patient
          const messageExists = prevMessages.some(msg => msg.id === receivedMessage.id);
          if (messageExists) return prevMessages;
          
          const newMsg: Message = {
            id: receivedMessage.id,
            senderId: sId,
            senderName: sId === me ? `${user?.first_name || ''} ${user?.last_name || ''}` : `${selectedPatient?.first_name || ''} ${selectedPatient?.last_name || ''}`,
            receiverId: rId,
            content: receivedMessage.messageText,
            timestamp: receivedMessage.sent_at,
            isRead: false,
            status: 'delivered',
          };
          
          return [...prevMessages, newMsg];
        });

        // Mark as read if we're the receiver
        if (sId !== me) {
          socket.emit('chat:read', { 
            messageId: receivedMessage.id,
            roomId: roomId
          });
        }
      }
    });

    // Typing indicators
    socket.on('typing:start', (data: any) => {
      if (data.senderId === selectedPatient.id) {
        setIsTyping(true);
      }
    });

    socket.on('typing:stop', (data: any) => {
      if (data.senderId === selectedPatient.id) {
        setIsTyping(false);
      }
    });

    return () => {
      socket.emit('chat:leave', { roomId });
      socket.off('chat:message');
      socket.off('typing:start');
      socket.off('typing:stop');
    };
  }, [socket, selectedPatient, user]);

  // Typing indicator
  useEffect(() => {
    if (typingTimeout) {
      clearTimeout(typingTimeout);
    }

    if (newMessage.trim() && selectedPatient) {
      const roomId = `chat_${Math.min(parseInt(user?.id || '0'), parseInt(selectedPatient.id || '0'))}_${Math.max(parseInt(user?.id || '0'), parseInt(selectedPatient.id || '0'))}`;
      
      socket?.emit('typing:start', { 
        receiverId: selectedPatient.id,
        roomId: roomId
      });

      const timeout = setTimeout(() => {
        socket?.emit('typing:stop', { 
          receiverId: selectedPatient.id,
          roomId: roomId
        });
      }, 1000);

      setTypingTimeout(timeout);
    } else if (selectedPatient) {
      const roomId = `chat_${Math.min(parseInt(user?.id || '0'), parseInt(selectedPatient.id || '0'))}_${Math.max(parseInt(user?.id || '0'), parseInt(selectedPatient.id || '0'))}`;
      
      socket?.emit('typing:stop', { 
        receiverId: selectedPatient.id,
        roomId: roomId
      });
    }

    return () => {
      if (typingTimeout) {
        clearTimeout(typingTimeout);
      }
    };
  }, [newMessage, selectedPatient, socket, user]);

  const sendMessage = useCallback(async () => {
    if (!newMessage.trim() || !selectedPatient || !socket || !user) return;

    // Use standardized room ID format for consistency
    const standardizedRoomId = `chat_${Math.min(parseInt(user.id), parseInt(selectedPatient.id))}_${Math.max(parseInt(user.id), parseInt(selectedPatient.id))}`;

    const messageToSend = {
      roomId: standardizedRoomId,
      receiverId: selectedPatient.id,
      messageText: newMessage.trim(),
    };

    // Create optimistic message
    const optimisticMessage: Message = {
      id: `temp_${Date.now()}`,
      senderId: user.id,
      senderName: `${user.first_name || ''} ${user.last_name || ''}`,
      receiverId: selectedPatient.id,
      content: newMessage.trim(),
      timestamp: new Date().toISOString(),
      isRead: false,
      status: 'sending',
    };

    // Add optimistic message immediately
    setMessages((prev) => [...prev, optimisticMessage]);
    
    // Clear input
    setNewMessage('');
    
    // Send via socket
    socket.emit('chat:message', messageToSend);
    
    // Add timeout for failed messages
    setTimeout(() => {
      setMessages((prev) => prev.map(msg => 
        msg.id === optimisticMessage.id ? { ...msg, status: 'failed' } : msg
      ));
    }, 10000);
  }, [newMessage, selectedPatient, socket, user]);

  const handlePatientSelect = (patient: Patient) => {
    setSelectedPatient(patient);
    setMessages([]);
  };

  const formatTime = (timestamp: string): string => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const formatDate = (timestamp: string): string => {
    const date = new Date(timestamp);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (date.toDateString() === today.toDateString()) {
      return 'Today';
    } else if (date.toDateString() === yesterday.toDateString()) {
      return 'Yesterday';
    } else {
      return date.toLocaleDateString();
    }
  };

  const getInitials = (name: string): string => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase();
  };

  if (!user || user.role !== 'DOCTOR') {
    return (
      <Container>
        <Alert severity="error">Access denied. Only doctors can view this page.</Alert>
      </Container>
    );
  }

  return (
    <Container maxWidth="xl" sx={{ py: 3 }}>
      <Typography variant="h4" gutterBottom>
        Patient Conversations
      </Typography>
      
      <Grid container spacing={3}>
        {/* Patients List */}
        <Grid item xs={12} md={4}>
          <Paper elevation={3} sx={{ p: 2, height: '70vh' }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
              <Typography variant="h6">Patients</Typography>
              <IconButton onClick={() => refetchPatients()} size="small">
                <RefreshIcon />
              </IconButton>
            </Box>
            
            {patientsLoading ? (
              <Box sx={{ display: 'flex', justifyContent: 'center', p: 3 }}>
                <CircularProgress />
              </Box>
            ) : (
              <List sx={{ maxHeight: '60vh', overflow: 'auto' }}>
                {patients?.map((patient) => (
                  <Box
                    key={patient.id}
                    onClick={() => handlePatientSelect(patient)}
                    sx={{
                      p: 2,
                      borderRadius: 1,
                      mb: 1,
                      cursor: 'pointer',
                      bgcolor: selectedPatient?.id === patient.id ? 'primary.light' : 'transparent',
                      '&:hover': { bgcolor: 'action.hover' }
                    }}
                  >
                    <Box sx={{ display: 'flex', alignItems: 'center' }}>
                      <Avatar sx={{ mr: 2, bgcolor: 'primary.main' }}>
                        {getInitials(`${patient.first_name} ${patient.last_name}`)}
                      </Avatar>
                      <Box sx={{ flex: 1 }}>
                        <Typography variant="body1">
                          {patient.first_name} {patient.last_name}
                        </Typography>
                        <Typography variant="body2" color="text.secondary" noWrap>
                          {patient.lastMessage || 'No messages yet'}
                        </Typography>
                        {patient.lastMessageTime && (
                          <Typography variant="caption" color="text.secondary">
                            {formatDate(patient.lastMessageTime)}
                          </Typography>
                        )}
                      </Box>
                      {patient.unreadCount > 0 && (
                        <Badge badgeContent={patient.unreadCount} color="error" />
                      )}
                    </Box>
                  </Box>
                ))}
              </List>
            )}
          </Paper>
        </Grid>

        {/* Chat Area */}
        <Grid item xs={12} md={8}>
          <Paper elevation={3} sx={{ height: '70vh', display: 'flex', flexDirection: 'column' }}>
            {selectedPatient ? (
              <>
                {/* Chat Header */}
                <Box sx={{ p: 2, borderBottom: 1, borderColor: 'divider', bgcolor: 'primary.main', color: 'white' }}>
                  <Box sx={{ display: 'flex', alignItems: 'center' }}>
                    <Avatar sx={{ mr: 2, bgcolor: 'white', color: 'primary.main' }}>
                      {getInitials(`${selectedPatient.first_name} ${selectedPatient.last_name}`)}
                    </Avatar>
                    <Box>
                      <Typography variant="h6">
                        {selectedPatient.first_name} {selectedPatient.last_name}
                      </Typography>
                      <Typography variant="body2" sx={{ opacity: 0.8 }}>
                        {selectedPatient.email}
                      </Typography>
                    </Box>
                  </Box>
                </Box>

                {/* Messages */}
                <Box sx={{ flex: 1, overflow: 'auto', p: 2 }}>
                  {messages.map((message, index) => {
                    const isOwnMessage = message.senderId === user?.id;
                    const showDate = index === 0 || 
                      formatDate(message.timestamp) !== formatDate(messages[index - 1].timestamp);
                    
                    return (
                      <Box key={message.id}>
                        {showDate && (
                          <Box sx={{ textAlign: 'center', my: 2 }}>
                            <Chip label={formatDate(message.timestamp)} size="small" />
                          </Box>
                        )}
                        
                        <Box sx={{
                          display: 'flex',
                          justifyContent: isOwnMessage ? 'flex-end' : 'flex-start',
                          mb: 1,
                        }}>
                          <Box sx={{
                            maxWidth: '70%',
                            bgcolor: isOwnMessage ? 'primary.main' : 'grey.100',
                            color: isOwnMessage ? 'white' : 'text.primary',
                            borderRadius: 2,
                            px: 2,
                            py: 1,
                            position: 'relative',
                          }}>
                            <Typography variant="body1">{message.content}</Typography>
                            <Box sx={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              mt: 0.5,
                            }}>
                              <Typography variant="caption" sx={{ opacity: 0.7 }}>
                                {formatTime(message.timestamp)}
                              </Typography>
                              {isOwnMessage && (
                                <Typography variant="caption" sx={{ opacity: 0.7 }}>
                                  {message.status === 'sending' && '⏳'}
                                  {message.status === 'sent' && '✓'}
                                  {message.status === 'delivered' && '✓✓'}
                                  {message.status === 'read' && '✓✓'}
                                  {message.status === 'failed' && '✗'}
                                </Typography>
                              )}
                            </Box>
                          </Box>
                        </Box>
                      </Box>
                    );
                  })}
                  
                  {/* Typing indicator */}
                  {isTyping && (
                    <Box sx={{ display: 'flex', justifyContent: 'flex-start', mb: 1 }}>
                      <Box sx={{
                        bgcolor: 'grey.100',
                        borderRadius: 2,
                        px: 2,
                        py: 1,
                      }}>
                        <Typography variant="body2" color="text.secondary">
                          {selectedPatient.first_name} is typing...
                        </Typography>
                      </Box>
                    </Box>
                  )}
                  
                  <div ref={messagesEndRef} />
                </Box>

                {/* Message Input */}
                <Box sx={{ p: 2, borderTop: 1, borderColor: 'divider' }}>
                  <Box sx={{ display: 'flex', gap: 1 }}>
                    <TextField
                      fullWidth
                      value={newMessage}
                      onChange={(e) => setNewMessage(e.target.value)}
                      placeholder="Type your message..."
                      variant="outlined"
                      size="small"
                      onKeyPress={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          sendMessage();
                        }
                      }}
                    />
                    <Button
                      variant="contained"
                      onClick={sendMessage}
                      disabled={!newMessage.trim()}
                      endIcon={<SendIcon />}
                    >
                      Send
                    </Button>
                  </Box>
                </Box>
              </>
            ) : (
              <Box sx={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                height: '100%',
                color: 'text.secondary',
              }}>
                <ChatIcon sx={{ fontSize: 64, mb: 2, opacity: 0.5 }} />
                <Typography variant="h6">Select a patient to start chatting</Typography>
                <Typography variant="body2">Choose a patient from the list to view your conversation</Typography>
              </Box>
            )}
          </Paper>
        </Grid>
      </Grid>
    </Container>
  );
};

export default DoctorChatPage;
