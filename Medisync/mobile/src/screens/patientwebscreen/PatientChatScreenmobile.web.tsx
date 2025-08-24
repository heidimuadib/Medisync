import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useAuth } from '../../context/AuthContext.web';
import io from 'socket.io-client';
import { usePatientWebNav } from '../../navigation/PatientWebNavContext';
import type { Doctor as SharedDoctor } from './shared/PatientMessagesShared';

// Web-specific socket URL (dynamic) - keeping for backward compatibility
const getSocketUrl = (): string => {
  if (typeof window !== 'undefined') {
    const hostname = window.location.hostname;
    return hostname === 'localhost' || hostname === '127.0.0.1'
      ? 'http://localhost:3001'
      : `http://${hostname}:3001`;
  }
  return 'http://localhost:3001';
};

interface Doctor extends SharedDoctor {}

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
  const { selectedDoctor, setSelectedDoctor, setActiveScreen } = usePatientWebNav();
  
  // Enhanced socket state for real-time communication
  const [isConnected, setIsConnected] = useState(false);
  const [isUserTyping, setIsUserTyping] = useState<Map<string, boolean>>(new Map());
  const [onlineUsers, setOnlineUsers] = useState<Set<string>>(new Set());
  
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [doctorsLoading, setDoctorsLoading] = useState(true);
  const [socket, setSocket] = useState<any>(null); // Legacy socket for backward compatibility
  const [isTyping, setIsTyping] = useState(false);
  const [typingTimeout, setTypingTimeout] = useState<NodeJS.Timeout | null>(null);
  const [isMobile, setIsMobile] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    const handleResize = () => setIsMobile(typeof window !== 'undefined' && window.innerWidth < 768);
    handleResize();
    if (typeof window !== 'undefined') {
      window.addEventListener('resize', handleResize);
      return () => window.removeEventListener('resize', handleResize);
    }
  }, []);

  // Check if user is a patient and fetch doctors
  useEffect(() => {
    if (user && user.role !== 'PATIENT') {
      return;
    }
    if (user) {
      fetchDoctors();
    }
  }, [user]);

  // Auto-scroll to bottom when messages change
  useEffect(() => {
    scrollToBottom();
  }, [messages]);



  // Fetch doctors with conversations
  const fetchDoctors = useCallback(async () => {
    try {
      setDoctorsLoading(true);
      const token = localStorage.getItem('access_token');
      if (!token) {
        throw new Error('No authentication token');
      }

      const base = typeof window !== 'undefined' ? (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1' ? 'http://localhost:3001' : `http://${window.location.hostname}:3001`) : 'http://localhost:3001';
      const response = await fetch(`${base}/api/users/doctors/conversations`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!response.ok) {
        throw new Error('Failed to fetch doctors');
      }

      const data = await response.json();
      if (data && Array.isArray(data)) {
        setDoctors(data as Doctor[]);
      } else {
        setDoctors([]);
      }
    } catch (error) {
      setDoctors([]);
    } finally {
      setDoctorsLoading(false);
    }
  }, []);

  // Fetch messages for selected doctor
  const fetchMessages = useCallback(async (doctorId: string) => {
    try {
      setLoading(true);
      const token = localStorage.getItem('access_token');
      if (!token) throw new Error('No authentication token');

      const base = typeof window !== 'undefined' ? (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1' ? 'http://localhost:3001' : `http://${window.location.hostname}:3001`) : 'http://localhost:3001';
      const response = await fetch(`${base}/api/chat/messages/${doctorId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!response.ok) throw new Error('Failed to fetch messages');

      const data = await response.json();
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
      setMessages([]);
    } finally {
      setLoading(false);
    }
  }, [user, selectedDoctor]);

  // Legacy Socket.IO setup for backward compatibility
  useEffect(() => {
    if (!user) return;

    const token = localStorage.getItem('access_token');
    if (!token) return;

    const newSocket = io(getSocketUrl(), { auth: { token } });
    setSocket(newSocket);
    return () => {
        newSocket.disconnect();
    };
  }, [user]);

  // Enhanced room management with socket
  useEffect(() => {
    if (!selectedDoctor || !user) return;

    // Fetch messages when a doctor is selected
    fetchMessages(selectedDoctor.id);

    const roomId = `chat_${Math.min(parseInt(user.id), parseInt(selectedDoctor.id))}_${Math.max(parseInt(user.id), parseInt(selectedDoctor.id))}`;
    
    // Join room with socket
    if (socket) {
      socket.emit('chat:join', { roomId });
    }

    return () => {
      // Leave room with socket
      if (socket) {
        socket.emit('chat:leave', { roomId });
      }
    };
  }, [selectedDoctor, user, fetchMessages, socket]);

  // Enhanced message handling with socket
  useEffect(() => {
    if (!socket || !selectedDoctor || !user) return;

    const onMessage = (receivedMessage: any) => {
      if (
        (receivedMessage.senderId === selectedDoctor.id && receivedMessage.receiverId === user.id) ||
        (receivedMessage.senderId === user.id && receivedMessage.receiverId === selectedDoctor.id)
      ) {
        setMessages((prev) => {
          if (receivedMessage.senderId === user.id) {
            return prev.map((msg) =>
              msg.id.startsWith('temp_') && msg.senderId === user.id && msg.content === receivedMessage.messageText
                ? {
                    id: receivedMessage.id,
                    senderId: receivedMessage.senderId,
                    senderName: `${user.first_name || ''} ${user.last_name || ''}`,
                    receiverId: receivedMessage.receiverId,
                    content: receivedMessage.messageText,
                    timestamp: receivedMessage.sent_at,
                    isRead: false,
                    status: 'delivered',
                  }
                : msg
            );
          }
          
          const messageExists = prev.some((msg) => msg.id === receivedMessage.id);
          if (messageExists) return prev;
          
          const newMsg: Message = {
            id: receivedMessage.id,
            senderId: receivedMessage.senderId,
            senderName:
              receivedMessage.senderId === user.id
                ? `${user.first_name || ''} ${user.last_name || ''}`
                : `${selectedDoctor.first_name || ''} ${selectedDoctor.last_name || ''}`,
            receiverId: receivedMessage.receiverId,
            content: receivedMessage.messageText,
            timestamp: receivedMessage.sent_at,
            isRead: false,
            status: 'delivered',
          };
          return [...prev, newMsg];
        });

        if (receivedMessage.senderId !== user.id) {
          // Mark as read with socket
          socket.emit('chat:read', { messageId: receivedMessage.id, roomId: `chat_${Math.min(parseInt(user.id), parseInt(selectedDoctor.id))}_${Math.max(parseInt(user.id), parseInt(selectedDoctor.id))}` });
        }
      }
    };

    socket.on('chat:message', onMessage);
    return () => {
      socket.off('chat:message', onMessage);
    };
  }, [socket, selectedDoctor, user]);

  // Enhanced send message with socket
  const sendMessage = useCallback(async () => {
    if (!newMessage.trim() || !selectedDoctor || !user) return;

    const messageToSend = {
      roomId: `chat_${Math.min(parseInt(user.id), parseInt(selectedDoctor.id))}_${Math.max(parseInt(user.id), parseInt(selectedDoctor.id))}`,
      receiverId: selectedDoctor.id,
      messageText: newMessage.trim(),
    };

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

    setMessages((prev) => [...prev, optimisticMessage]);
    setNewMessage('');
    
    // Send via socket
    if (socket) {
      socket.emit('chat:message', messageToSend);
    }
    
    // Enhanced timeout handling
    setTimeout(() => {
      setMessages((prev) => prev.map((msg) => (msg.id === optimisticMessage.id ? { ...msg, status: 'failed' } : msg)));
    }, 10000);
  }, [newMessage, selectedDoctor, user, socket]);

  // Enhanced typing indicator
  const handleTyping = useCallback((isTyping: boolean) => {
    if (!selectedDoctor || !user) return;
    
    const roomId = `chat_${Math.min(parseInt(user.id), parseInt(selectedDoctor.id))}_${Math.max(parseInt(user.id), parseInt(selectedDoctor.id))}`;
    
    // Send typing indicator via socket
    if (socket) {
      socket.emit('chat:typing', { roomId, isTyping });
    }
  }, [selectedDoctor, user, socket]);

  // Handle input change with typing indicator
  const handleInputChange = useCallback((text: string) => {
    setNewMessage(text);
    
    // Clear existing typing timeout
    if (typingTimeout) {
      clearTimeout(typingTimeout);
    }
    
    // Set typing indicator
    handleTyping(true);
    
    // Clear typing indicator after delay
    const timeout = setTimeout(() => {
      handleTyping(false);
    }, 1000);
    
    setTypingTimeout(timeout);
  }, [typingTimeout, handleTyping]);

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
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  // Enhanced connection status display
  const getConnectionStatus = () => {
    if (socket?.connected) return '🟢 Connected';
    return '🔴 Disconnected';
  };

  if (loading || doctorsLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  if (!user || user.role !== 'PATIENT') {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-800 mb-4">Access Denied</h2>
          <p className="text-gray-600">Only patients can access this screen.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b border-gray-200 px-4 py-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <button
              onClick={() => setActiveScreen('messages')}
              className="text-gray-600 hover:text-gray-800 transition-colors"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            <h1 className="text-xl font-semibold text-gray-800">Chat with Doctors</h1>
          </div>
          
          {/* Connection Status */}
          <div className="text-sm text-gray-600">
            {getConnectionStatus()}
          </div>
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* Doctors List */}
        <div className="w-80 bg-white border-r border-gray-200 overflow-y-auto">
          <div className="p-4">
            <h2 className="text-lg font-semibold text-gray-800 mb-4">Doctors</h2>
            {doctors.length === 0 ? (
              <p className="text-gray-500 text-center py-4">No doctors found</p>
            ) : (
              <div className="space-y-2">
                {doctors.map((doctor) => (
                  <div
                    key={doctor.id}
                    onClick={() => setSelectedDoctor(doctor)}
                    className={`p-3 rounded-lg cursor-pointer transition-colors ${
                      selectedDoctor?.id === doctor.id
                        ? 'bg-blue-50 border border-blue-200'
                        : 'hover:bg-gray-50'
                    }`}
                  >
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                        <span className="text-blue-600 font-semibold">
                          {getInitials(`${doctor.first_name} ${doctor.last_name}`)}
                        </span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-gray-800 truncate">
                          {doctor.first_name} {doctor.last_name}
                        </p>
                        <p className="text-sm text-gray-500 truncate">{doctor.specialization}</p>
                        
                        {/* Online Status */}
                        <div className="flex items-center space-x-1 mt-1">
                          <div className="w-2 h-2 rounded-full bg-gray-400"></div>
                          <span className="text-xs text-gray-500">
                            Offline
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Chat Area */}
        <div className="flex-1 flex flex-col">
          {selectedDoctor ? (
            <>
              {/* Chat Header */}
              <div className="bg-white border-b border-gray-200 px-6 py-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                      <span className="text-blue-600 font-semibold">
                        {getInitials(`${selectedDoctor.first_name} ${selectedDoctor.last_name}`)}
                      </span>
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-800">
                        {selectedDoctor.first_name} {selectedDoctor.last_name}
                      </h3>
                      <p className="text-sm text-gray-500">{selectedDoctor.specialization}</p>
                      
                                             {/* Enhanced Status Display */}
                       <div className="flex items-center space-x-2 mt-1">
                         <div className="w-2 h-2 rounded-full bg-gray-400"></div>
                         <span className="text-xs text-gray-500">
                           Offline
                         </span>
                         
                         {/* Typing Indicator */}
                         {isTyping && (
                           <span className="text-xs text-blue-500">typing...</span>
                         )}
                       </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Messages */}
              <div className="flex-1 overflow-y-auto p-6 space-y-4">
                {messages.map((message) => (
                  <div
                    key={message.id}
                    className={`flex ${message.senderId === user.id ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${
                        message.senderId === user.id
                          ? 'bg-blue-500 text-white'
                          : 'bg-gray-200 text-gray-800'
                      }`}
                    >
                      <p className="text-sm">{message.content}</p>
                      <div className="flex items-center justify-between mt-1">
                        <span className="text-xs opacity-75">
                          {formatTime(message.timestamp)}
                        </span>
                        {message.senderId === user.id && (
                          <span className="text-xs opacity-75">
                            {message.status === 'sending' && '⏳'}
                            {message.status === 'sent' && '✓'}
                            {message.status === 'delivered' && '✓✓'}
                            {message.status === 'read' && '✓✓'}
                            {message.status === 'failed' && '❌'}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
                <div ref={messagesEndRef} />
              </div>

              {/* Input Area */}
              <div className="bg-white border-t border-gray-200 p-4">
                <div className="flex space-x-3">
                  <input
                    type="text"
                    value={newMessage}
                    onChange={(e) => handleInputChange(e.target.value)}
                    placeholder="Type a message..."
                    className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    onKeyPress={(e) => {
                      if (e.key === 'Enter') {
                        sendMessage();
                      }
                    }}
                  />
                  <button
                    onClick={sendMessage}
                    disabled={!newMessage.trim()}
                    className="px-6 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    Send
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center text-gray-500">
                <svg className="w-16 h-16 mx-auto mb-4 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                </svg>
                <p className="text-lg">Select a doctor to start chatting</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
