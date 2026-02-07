import { useState, useCallback } from 'react';
import type { Message } from '../types/chat.types';

export function useMessages(initialMessages: Message[] = []) {
  const [messages, setMessages] = useState<Message[]>(initialMessages);

  const addMessage = useCallback((msg: Message) => {
    setMessages(prev => [...prev, msg]);
  }, []);

  const updateMessage = useCallback((id: string, update: Partial<Message>) => {
    setMessages(prev => prev.map(m => m.id === id ? { ...m, ...update } : m));
  }, []);

  const markAsRead = useCallback((id: string) => {
    setMessages(prev => prev.map(m => m.id === id ? { ...m, isRead: true, status: 'read' } : m));
  }, []);

  return {
    messages,
    setMessages,
    addMessage,
    updateMessage,
    markAsRead,
  };
}
