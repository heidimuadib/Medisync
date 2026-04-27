import React, { createContext, useContext, useState, ReactNode, useCallback } from 'react';
import { Toast } from '../screens/shared_appointments/ui/shared/Toast';

interface ToastContextProps {
  showToast: (message: string, type?: 'success'|'error'|'info') => void;
}

const ToastContext = createContext<ToastContextProps | undefined>(undefined);

export const ToastProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [visible, setVisible] = useState(false);
  const [message, setMessage] = useState('');
  const [type, setType] = useState<'success'|'error'|'info'>('success');
  const [timer, setTimer] = useState<ReturnType<typeof setTimeout>|null>(null);

  const showToast = useCallback((message: string, toastType: 'success'|'error'|'info' = 'success') => {
    setMessage(message);
    setType(toastType);
    setVisible(true);
    if (timer) clearTimeout(timer);
    const t = setTimeout(() => setVisible(false), 3500);
    setTimer(t);
  }, [timer]);

  const handleHide = useCallback(() => {
    setVisible(false);
    if (timer) clearTimeout(timer);
  }, [timer]);

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <Toast visible={visible} message={message} type={type} onHide={handleHide} />
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within a ToastProvider');
  return ctx;
};
