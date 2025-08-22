import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useAuth } from '../../context/AuthContext.web';
import io from 'socket.io-client';

// Web-specific socket URL
const SOCKET_URL = 'http://localhost:3001';

interface Doctor {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  specialization?: string;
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

export default function PatientChatScreen() {
  const { user } = useAuth();
  
  // Debug logging
  console.log('PatientChatScreen.web - User data:', user);
  
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [selectedDoctor, setSelectedDoctor] = useState<Doctor | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [doctorsLoading, setDoctorsLoading] = useState(true);
  const [socket, setSocket] = useState<any>(null);
  const [isTyping, setIsTyping] = useState(false);
  const [typingTimeout, setTypingTimeout] = useState<NodeJS.Timeout | null>(null);

  // Check if user is a patient
  useEffect(() => {
    if (user && user.role !== 'PATIENT') {
      // Use console.error instead of alert for web
      console.error('Access Denied: Only patients can access this screen');
      return;
    }
  }, [user]);

  // Fetch doctors with conversations
  const fetchDoctors = async () => {
    try {
      setDoctorsLoading(true);
      const token = localStorage.getItem('access_token');
      
      console.log('Fetching doctors with token:', token ? 'Token exists' : 'No token');
      
      if (!token) {
        throw new Error('No authentication token');
      }

      console.log('Making request to /api/users/doctors/conversations');
      const response = await fetch('/api/users/doctors/conversations', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      console.log('Response status:', response.status);
      console.log('Response headers:', response.headers);

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Response error text:', errorText);
        throw new Error(`Failed to fetch doctors: ${response.status} ${errorText}`);
      }

      const data = await response.json();
      console.log('Doctors response:', data);
      
      if (data && Array.isArray(data)) {
        setDoctors(data);
      } else {
        setDoctors([]);
      }
    } catch (error) {
      console.error('Error fetching doctors:', error);
      setDoctors([]);
    } finally {
      setDoctorsLoading(false);
    }
  };

  // Fetch messages for selected doctor
  const fetchMessages = async (doctorId: string) => {
    try {
      setLoading(true);
      const token = localStorage.getItem('access_token');
      
      if (!token) {
        throw new Error('No authentication token');
      }

      const response = await fetch(`/api/chat/messages/${doctorId}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error('Failed to fetch messages');
      }

      const data = await response.json();
      console.log('Messages response:', data);
      
      if (data && Array.isArray(data)) {
        const apiMessages: Message[] = data.map((msg: any) => ({
          id: msg.id,
          senderId: msg.sender_id,
          senderName: msg.sender_id === user?.id ? `${user?.first_name || ''} ${user?.last_name || ''}` : `${selectedDoctor?.first_name || ''} ${selectedDoctor?.last_name || ''}`,
          receiverId: msg.receiver_id,
          content: msg.content,
          timestamp: msg.created_at,
          isRead: msg.is_read || false,
          status: 'read',
        }));
        
        setMessages(apiMessages);
      } else {
        setMessages([]);
      }
    } catch (error) {
      console.error('Error fetching messages:', error);
      setMessages([]);
    } finally {
      setLoading(false);
    }
  };

  // Socket.IO setup
  useEffect(() => {
    if (!user) return;

    const token = localStorage.getItem('access_token');
    if (!token) {
      console.log('No access token found');
      return;
    }

    console.log('Setting up socket connection to:', SOCKET_URL);
    const newSocket = io(SOCKET_URL, {
      auth: { token },
    });

    newSocket.on('connect', () => {
      console.log('Connected to socket.io from PatientChatScreen.web');
    });

    newSocket.on('connect_error', (error) => {
      console.error('Socket connection error:', error);
    });

    newSocket.on('error', (error) => {
      console.error('Socket error:', error);
    });

    setSocket(newSocket);

    return () => {
      if (newSocket) {
        console.log('Cleaning up socket connection');
        newSocket.disconnect();
      }
    };
  }, [user]);

  // Fetch doctors on mount
  useEffect(() => {
    fetchDoctors();
  }, []);

  // Socket event handlers for selected doctor
  useEffect(() => {
    if (!socket || !selectedDoctor) return;

    const roomId = `chat_${user?.id}_${selectedDoctor.id}`;
    
    // Join chat room
    socket.emit('chat:join', { roomId });

    // Listen for new messages
    socket.on('chat:message', (receivedMessage: any) => {
      console.log('Received message:', receivedMessage);
      
      if ((receivedMessage.senderId === selectedDoctor.id && receivedMessage.receiverId === user?.id) ||
          (receivedMessage.senderId === user?.id && receivedMessage.receiverId === selectedDoctor.id)) {
        
        setMessages((prevMessages) => {
          // Replace optimistic message if it's our own
          if (receivedMessage.senderId === user?.id) {
            return prevMessages.map(msg => 
              msg.id.startsWith('temp_') && msg.senderId === user?.id && msg.content === receivedMessage.messageText
                ? {
                    id: receivedMessage.id,
                    senderId: receivedMessage.senderId,
                    senderName: `${user?.first_name || ''} ${user?.last_name || ''}`,
                    receiverId: receivedMessage.receiverId,
                    content: receivedMessage.messageText,
                    timestamp: receivedMessage.sent_at,
                    isRead: false,
                    status: 'delivered',
                  }
                : msg
            );
          }
          
          // Add new message from doctor
          const messageExists = prevMessages.some(msg => msg.id === receivedMessage.id);
          if (messageExists) return prevMessages;
          
          const newMsg: Message = {
            id: receivedMessage.id,
            senderId: receivedMessage.senderId,
            senderName: receivedMessage.senderId === user?.id ? `${user?.first_name || ''} ${user?.last_name || ''}` : `${selectedDoctor?.first_name || ''} ${selectedDoctor?.last_name || ''}`,
            receiverId: receivedMessage.receiverId,
            content: receivedMessage.messageText,
            timestamp: receivedMessage.sent_at,
            isRead: false,
            status: 'delivered',
          };
          
          return [...prevMessages, newMsg];
        });

        // Mark as read if we're the receiver
        if (receivedMessage.senderId !== user?.id) {
          socket.emit('chat:read', { 
            messageId: receivedMessage.id,
            roomId: `chat_${user?.id}_${selectedDoctor.id}`
          });
        }
      }
    });

    // Typing indicators
    socket.on('typing:start', (data: any) => {
      if (data.senderId === selectedDoctor.id) {
        setIsTyping(true);
      }
    });

    socket.on('typing:stop', (data: any) => {
      if (data.senderId === selectedDoctor.id) {
        setIsTyping(false);
      }
    });

    return () => {
      socket.emit('chat:leave', { roomId });
      socket.off('chat:message');
      socket.off('typing:start');
      socket.off('typing:stop');
    };
  }, [socket, selectedDoctor, user]);

  // Typing indicator
  useEffect(() => {
    if (typingTimeout) {
      clearTimeout(typingTimeout);
    }

    if (newMessage.trim() && selectedDoctor) {
      socket?.emit('typing:start', { 
        receiverId: selectedDoctor.id,
        roomId: `chat_${user?.id}_${selectedDoctor.id}`
      });

      const timeout = setTimeout(() => {
        socket?.emit('typing:stop', { 
          receiverId: selectedDoctor.id,
          roomId: `chat_${user?.id}_${selectedDoctor.id}`
        });
      }, 1000);

      setTypingTimeout(timeout);
    } else if (selectedDoctor) {
      socket?.emit('typing:stop', { 
        receiverId: selectedDoctor.id,
        roomId: `chat_${user?.id}_${selectedDoctor.id}`
      });
    }

    return () => {
      if (typingTimeout) {
        clearTimeout(typingTimeout);
      }
    };
  }, [newMessage, selectedDoctor, socket, user]);

  const sendMessage = useCallback(async () => {
    if (!newMessage.trim() || !selectedDoctor || !socket || !user) return;

    const messageToSend = {
      roomId: `chat_${user.id}_${selectedDoctor.id}`,
      receiverId: selectedDoctor.id,
      messageText: newMessage.trim(),
    };

    // Create optimistic message
    const optimisticMessage: Message = {
      id: `temp_${Date.now()}`,
      senderId: user.id,
      senderName: `${user.first_name || ''} ${user.last_name || ''}`,
      receiverId: selectedDoctor.id,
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
  }, [newMessage, selectedDoctor, socket, user]);

  const handleDoctorSelect = (doctor: Doctor) => {
    setSelectedDoctor(doctor);
    setMessages([]);
    fetchMessages(doctor.id);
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

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'sending':
        return <span className="status-icon">⏳</span>;
      case 'sent':
        return <span className="status-icon">✓</span>;
      case 'delivered':
        return <span className="status-icon">✓✓</span>;
      case 'read':
        return <span className="status-icon status-read">✓✓</span>;
      case 'failed':
        return <span className="status-icon status-failed">✗</span>;
      default:
        return null;
    }
  };

  if (!user || user.role !== 'PATIENT') {
    return (
      <div className="container">
        <div className="error-text">Access denied. Only patients can view this screen.</div>
      </div>
    );
  }

  return (
    <div className="chat-container">
      {/* Header */}
      <div className="chat-header">
        <h1 className="header-title">Doctor Chat</h1>
        <button 
          className="refresh-button"
          onClick={fetchDoctors}
        >
          🔄
        </button>
      </div>

      <div className="chat-content">
        {/* Doctors List */}
        <div className="doctors-section">
          <h2 className="section-title">Doctors</h2>
          {doctorsLoading ? (
            <div className="loading-container">
              <div className="loading-text">Loading doctors...</div>
            </div>
          ) : (
            <div className="doctors-list">
              {doctors.map((doctor) => (
                <div
                  key={doctor.id}
                  className={`doctor-card ${selectedDoctor?.id === doctor.id ? 'selected' : ''}`}
                  onClick={() => handleDoctorSelect(doctor)}
                >
                  <div className="doctor-avatar">
                    <span className="avatar-text">
                      {getInitials(`${doctor.first_name} ${doctor.last_name}`)}
                    </span>
                  </div>
                  <div className="doctor-info">
                    <div className="doctor-name">
                      Dr. {doctor.first_name} {doctor.last_name}
                    </div>
                    <div className="doctor-specialization">
                      {doctor.specialization || 'General Medicine'}
                    </div>
                    {doctor.lastMessage && (
                      <div className="last-message">
                        {doctor.lastMessage}
                      </div>
                    )}
                  </div>
                  {doctor.unreadCount > 0 && (
                    <div className="unread-badge">
                      <span className="unread-count">{doctor.unreadCount}</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Chat Area */}
        {selectedDoctor ? (
          <div className="chat-section">
            {/* Chat Header */}
            <div className="chat-header-info">
              <div className="chat-header-avatar">
                <span className="chat-avatar-text">
                  {getInitials(`${selectedDoctor.first_name} ${selectedDoctor.last_name}`)}
                </span>
              </div>
              <div>
                <div className="chat-header-name">
                  Dr. {selectedDoctor.first_name} {selectedDoctor.last_name}
                </div>
                <div className="chat-header-specialization">
                  {selectedDoctor.specialization || 'General Medicine'}
                </div>
              </div>
            </div>

            {/* Messages */}
            {loading ? (
              <div className="loading-container">
                <div className="loading-text">Loading messages...</div>
              </div>
            ) : (
              <div className="messages-container">
                {messages.map((message, index) => {
                  const isOwnMessage = message.senderId === user?.id;
                  const showDate = index === 0 || 
                    formatDate(message.timestamp) !== formatDate(messages[index - 1].timestamp);
                  
                  return (
                    <div key={message.id}>
                      {showDate && (
                        <div className="date-separator">
                          <span className="date-separator-text">{formatDate(message.timestamp)}</span>
                        </div>
                      )}
                      
                      <div className={`message-container ${isOwnMessage ? 'own-message' : 'other-message'}`}>
                        {!isOwnMessage && (
                          <div className="other-message-avatar">
                            <span className="other-avatar-text">
                              {getInitials(`${selectedDoctor.first_name} ${selectedDoctor.last_name}`)}
                            </span>
                          </div>
                        )}
                        
                        <div className={`message-bubble ${isOwnMessage ? 'own-bubble' : 'other-bubble'}`}>
                          <div className="message-text">
                            {message.content}
                          </div>
                          <div className="message-footer">
                            <span className={`message-time ${isOwnMessage ? 'own-time' : 'other-time'}`}>
                              {formatTime(message.timestamp)}
                            </span>
                            {isOwnMessage && (
                              <div className="message-status">
                                {getStatusIcon(message.status)}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
                
                {/* Typing indicator */}
                {isTyping && (
                  <div className="typing-container">
                    <div className="typing-bubble">
                      <span className="typing-text">
                        Dr. {selectedDoctor.first_name} is typing...
                      </span>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Message Input */}
            <div className="input-container">
              <div className="input-wrapper">
                <textarea
                  className="message-input"
                  placeholder="Type your message..."
                  value={newMessage}
                  onChange={(e) => setNewMessage((e.target as any).value)}
                  maxLength={500}
                  rows={1}
                />
                
                <button 
                  className={`send-button ${newMessage.trim() ? 'active' : 'inactive'}`}
                  onClick={sendMessage}
                  disabled={!newMessage.trim()}
                >
                  📤
                </button>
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

      <style dangerouslySetInnerHTML={{
        __html: `
          .chat-container {
            display: flex;
            flex-direction: column;
            height: 100vh;
            background-color: #f8fafc;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
          }

          .chat-header {
            background-color: #3498db;
            padding: 20px;
            display: flex;
            align-items: center;
            justify-content: space-between;
            color: white;
          }

          .header-title {
            margin: 0;
            font-size: 24px;
            font-weight: 600;
          }

          .refresh-button {
            background: none;
            border: none;
            font-size: 20px;
            color: white;
            cursor: pointer;
            padding: 8px;
            border-radius: 4px;
            transition: background-color 0.2s;
          }

          .refresh-button:hover {
            background-color: rgba(255, 255, 255, 0.1);
          }

          .chat-content {
            display: flex;
            flex: 1;
            overflow: hidden;
          }

          .doctors-section {
            width: 300px;
            border-right: 1px solid #e2e8f0;
            background-color: white;
            padding: 20px;
            overflow-y: auto;
          }

          .section-title {
            font-size: 18px;
            font-weight: 600;
            color: #1e293b;
            margin-bottom: 16px;
            margin-top: 0;
          }

          .doctors-list {
            display: flex;
            flex-direction: column;
            gap: 8px;
          }

          .doctor-card {
            display: flex;
            align-items: center;
            padding: 12px;
            background-color: white;
            border-radius: 8px;
            border: 1px solid #e2e8f0;
            cursor: pointer;
            transition: all 0.2s ease;
          }

          .doctor-card:hover {
            border-color: #3498db;
            background-color: #f8fafc;
          }

          .doctor-card.selected {
            border-color: #3498db;
            background-color: #ebf8ff;
          }

          .doctor-avatar {
            width: 40px;
            height: 40px;
            border-radius: 20px;
            background-color: #3498db;
            display: flex;
            justify-content: center;
            align-items: center;
            margin-right: 12px;
            flex-shrink: 0;
          }

          .avatar-text {
            color: white;
            font-weight: 600;
            font-size: 14px;
          }

          .doctor-info {
            flex: 1;
            min-width: 0;
          }

          .doctor-name {
            font-size: 14px;
            font-weight: 600;
            color: #1e293b;
            margin-bottom: 2px;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
          }

          .doctor-specialization {
            font-size: 12px;
            color: #64748b;
            margin-bottom: 2px;
            font-style: italic;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
          }

          .last-message {
            font-size: 12px;
            color: #94a3b8;
            font-style: italic;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
          }

          .unread-badge {
            background-color: #ef4444;
            border-radius: 10px;
            min-width: 20px;
            height: 20px;
            display: flex;
            justify-content: center;
            align-items: center;
            flex-shrink: 0;
          }

          .unread-count {
            color: white;
            font-size: 10px;
            font-weight: 600;
          }

          .chat-section {
            flex: 1;
            display: flex;
            flex-direction: column;
            background-color: white;
          }

          .chat-header-info {
            background-color: white;
            padding: 16px;
            border-bottom: 1px solid #e2e8f0;
            display: flex;
            align-items: center;
          }

          .chat-header-avatar {
            width: 40px;
            height: 40px;
            border-radius: 20px;
            background-color: #3498db;
            display: flex;
            justify-content: center;
            align-items: center;
            margin-right: 12px;
          }

          .chat-avatar-text {
            color: white;
            font-weight: 600;
            font-size: 14px;
          }

          .chat-header-name {
            font-size: 16px;
            font-weight: 600;
            color: #1e293b;
          }

          .chat-header-specialization {
            font-size: 12px;
            color: #64748b;
            font-style: italic;
          }

          .messages-container {
            flex: 1;
            padding: 20px;
            overflow-y: auto;
            display: flex;
            flex-direction: column;
            gap: 8px;
          }

          .date-separator {
            text-align: center;
            margin: 16px 0;
          }

          .date-separator-text {
            font-size: 12px;
            color: #64748b;
            background-color: #f1f5f9;
            padding: 6px 12px;
            border-radius: 12px;
            font-weight: 500;
          }

          .message-container {
            display: flex;
            align-items: flex-end;
            gap: 8px;
          }

          .message-container.own-message {
            justify-content: flex-end;
          }

          .message-container.other-message {
            justify-content: flex-start;
          }

          .other-message-avatar {
            width: 32px;
            height: 32px;
            border-radius: 16px;
            background-color: #3498db;
            display: flex;
            justify-content: center;
            align-items: center;
            margin-right: 8px;
            flex-shrink: 0;
          }

          .other-avatar-text {
            color: white;
            font-weight: 600;
            font-size: 12px;
          }

          .message-bubble {
            max-width: 70%;
            padding: 12px 16px;
            border-radius: 20px;
            position: relative;
          }

          .own-bubble {
            background-color: #3498db;
            color: white;
            border-bottom-right-radius: 6px;
          }

          .other-bubble {
            background-color: #f1f5f9;
            color: #1e293b;
            border-bottom-left-radius: 6px;
          }

          .message-text {
            font-size: 16px;
            line-height: 22px;
            margin-bottom: 6px;
            word-wrap: break-word;
          }

          .message-footer {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-top: 4px;
          }

          .message-time {
            font-size: 11px;
            font-weight: 500;
          }

          .own-time {
            color: #dbeafe;
            text-align: right;
          }

          .other-time {
            color: #94a3b8;
          }

          .message-status {
            margin-left: 8px;
          }

          .status-icon {
            font-size: 16px;
          }

          .status-read {
            color: #10b981;
          }

          .status-failed {
            color: #ef4444;
          }

          .typing-container {
            padding: 8px 20px;
          }

          .typing-bubble {
            background-color: #f1f5f9;
            border-radius: 20px;
            padding: 12px 16px;
            align-self: flex-start;
            max-width: 200px;
          }

          .typing-text {
            font-size: 14px;
            color: #64748b;
            font-style: italic;
          }

          .input-container {
            background-color: white;
            border-top: 1px solid #e2e8f0;
            padding: 20px;
          }

          .input-wrapper {
            display: flex;
            align-items: flex-end;
            gap: 12px;
          }

          .message-input {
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

          .message-input:focus {
            border-color: #3498db;
          }

          .send-button {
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

          .send-button.active {
            background-color: #3498db;
          }

          .send-button.inactive {
            background-color: #e2e8f0;
            cursor: not-allowed;
          }

          .send-button.active:hover {
            background-color: #2980b9;
          }

          .no-doctor-container {
            flex: 1;
            display: flex;
            flex-direction: column;
            justify-content: center;
            align-items: center;
            padding: 40px;
            text-align: center;
          }

          .no-doctor-icon {
            font-size: 64px;
            margin-bottom: 16px;
            opacity: 0.5;
          }

          .no-doctor-title {
            font-size: 20px;
            font-weight: 600;
            color: #64748b;
            margin-bottom: 8px;
          }

          .no-doctor-subtitle {
            font-size: 16px;
            color: #94a3b8;
            line-height: 24px;
          }

          .loading-container {
            flex: 1;
            display: flex;
            justify-content: center;
            align-items: center;
          }

          .loading-text {
            font-size: 16px;
            color: #64748b;
          }

          .error-text {
            font-size: 16px;
            color: #ef4444;
            text-align: center;
            margin-top: 100px;
          }
        `
      }} />
    </div>
  );
}
