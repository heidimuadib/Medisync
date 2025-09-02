import { useState, useEffect } from 'react';
import { ToastType } from '../../sharedUI/queue/Toast';

interface ToastState {
  message: string;
  type: ToastType;
  visible: boolean;
}

export const useToast = (queueStatus: any) => {
  const [toast, setToast] = useState<ToastState>({
    message: '',
    type: 'info',
    visible: false,
  });

  const showToast = (message: string, type: ToastType = 'info', duration?: number) => {
    setToast({ message, type, visible: true });
  };

  const hideToast = () => {
    setToast(prev => ({ ...prev, visible: false }));
  };

  // Show toasts for different queue scenarios
  useEffect(() => {
    if (!queueStatus) return;

    // Scenario 1: Patient successfully joins queue
    if (queueStatus.joined && queueStatus.queueNumber && queueStatus.peopleAhead !== undefined) {
      if (queueStatus.peopleAhead === 0) {
        // Patient is next
        showToast('🎉 You\'re Next! Please be ready for your consultation.', 'success');
      } else if (queueStatus.peopleAhead > 0) {
        // Patient joined but others are ahead
        showToast(
          `✅ Successfully joined queue! ${queueStatus.peopleAhead} ${queueStatus.peopleAhead === 1 ? 'person' : 'people'} ahead of you.`, 
          'success'
        );
      }
    }

    // Scenario 2: Patient is being called (nowServing matches their queue number)
    if (queueStatus.joined && queueStatus.nowServing && queueStatus.queueNumber) {
      const currentServing = queueStatus.nowServing.replace('MS-', '');
      const patientNumber = queueStatus.queueNumber.replace('MS-', '');
      if (currentServing === patientNumber) {
        showToast('🚨 You are being called! Please proceed to the consultation room.', 'warning');
      }
    }

    // Scenario 3: Patient's turn is approaching
    if (queueStatus.joined && queueStatus.peopleAhead === 1) {
      showToast('⏰ You\'re almost next! Please be ready.', 'info');
    }

    // Scenario 4: Patient leaves queue
    if (!queueStatus.joined && queueStatus.queueNumber) {
      showToast('👋 You have left the queue.', 'info');
    }

    // Scenario 5: Queue position improved
    if (queueStatus.joined && queueStatus.peopleAhead === 0 && queueStatus.queueNumber) {
      showToast('🎯 You\'re at the front of the queue!', 'success');
    }

  }, [queueStatus?.joined, queueStatus?.queueNumber, queueStatus?.peopleAhead, queueStatus?.nowServing]);

  return {
    toast,
    showToast,
    hideToast,
  };
};
