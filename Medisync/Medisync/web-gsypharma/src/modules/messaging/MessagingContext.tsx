import React, { createContext, useContext, type ReactNode } from 'react';
import { useMessaging as useMessagingHook } from './useMessaging';
import type { UserRole } from './types';

const MessagingContext = createContext<ReturnType<typeof useMessagingHook> | null>(null);

export const MessagingProvider: React.FC<{ userRole: UserRole; children: ReactNode }> = ({ userRole, children }) => {
  const messaging = useMessagingHook({ userRole, isOpen: true });
  return (
    <MessagingContext.Provider value={messaging}>
      {children}
    </MessagingContext.Provider>
  );
};

export const useMessaging = () => {
  const context = useContext(MessagingContext);
  if (!context) {
    throw new Error('useMessaging must be used within a MessagingProvider');
  }
  return context;
};
