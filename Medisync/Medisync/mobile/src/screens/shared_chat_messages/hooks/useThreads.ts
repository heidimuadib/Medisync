import { useState, useCallback } from 'react';

export function useThreads(initialThreads: any[] = []) {
  const [threads, setThreads] = useState<any[]>(initialThreads);
  const [selectedThread, setSelectedThread] = useState<any | null>(null);

  const addThread = useCallback((thread: any) => {
    setThreads(prev => [...prev, thread]);
  }, []);

  const updateThread = useCallback((id: string, update: Partial<any>) => {
    setThreads(prev => prev.map(t => t.id === id ? { ...t, ...update } : t));
  }, []);

  const selectThread = useCallback((thread: any) => {
    setSelectedThread(thread);
  }, []);

  return {
    threads,
    setThreads,
    selectedThread,
    setSelectedThread,
    addThread,
    updateThread,
    selectThread,
  };
}
