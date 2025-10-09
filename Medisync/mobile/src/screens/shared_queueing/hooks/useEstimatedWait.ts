import { useState, useEffect, useCallback } from 'react';
import { QueueStatus } from '../types/queue.types';

interface UseEstimatedWaitProps {
  status: QueueStatus;
  etaMinutes?: number;
  peopleAhead?: number;
  averageConsultationTime?: number;
  isRealTime?: boolean;
}

interface EstimatedWaitReturn {
  estimatedWaitMinutes: number | null;
  formattedWaitTime: string;
  waitTimeColor: string;
  waitTimeMessage: string;
  isUpdating: boolean;
  lastUpdated: Date;
}

export const useEstimatedWait = ({
  status,
  etaMinutes,
  peopleAhead,
  averageConsultationTime = 15,
  isRealTime = true,
}: UseEstimatedWaitProps): EstimatedWaitReturn => {
  const [lastUpdated, setLastUpdated] = useState(new Date());
  const [isUpdating, setIsUpdating] = useState(false);

  const calculateEstimatedWait = useCallback(() => {
    const isInQueue = status === QueueStatus.WAITING || status === QueueStatus.CALLED || status === QueueStatus.IN_CONSULTATION;
    
    if (!isInQueue) return null;
    
    // Use provided ETA if available
    if (etaMinutes !== undefined && etaMinutes > 0) {
      return etaMinutes;
    }
    
    // Calculate based on people ahead and average consultation time
    if (peopleAhead !== undefined && peopleAhead > 0) {
      return peopleAhead * averageConsultationTime;
    }
    
    return null;
  }, [status, etaMinutes, peopleAhead, averageConsultationTime]);

  const formatTime = useCallback((minutes: number) => {
    if (minutes < 60) {
      return `${Math.round(minutes)} min`;
    }
    
    const hours = Math.floor(minutes / 60);
    const remainingMinutes = Math.round(minutes % 60);
    
    if (remainingMinutes === 0) {
      return `${hours}h`;
    }
    
    return `${hours}h ${remainingMinutes}m`;
  }, []);

  const getWaitTimeColor = useCallback((minutes: number) => {
    if (minutes <= 15) return '#10b981'; // Green - short wait
    if (minutes <= 30) return '#f59e0b'; // Orange - medium wait
    return '#ef4444'; // Red - long wait
  }, []);

  const getWaitTimeMessage = useCallback((minutes: number) => {
    if (minutes <= 5) return 'Almost your turn!';
    if (minutes <= 15) return 'Short wait ahead';
    if (minutes <= 30) return 'Moderate wait time';
    if (minutes <= 60) return 'Longer wait expected';
    return 'Extended wait time';
  }, []);

  const estimatedWaitMinutes = calculateEstimatedWait();
  const formattedWaitTime = estimatedWaitMinutes ? formatTime(estimatedWaitMinutes) : '';
  const waitTimeColor = estimatedWaitMinutes ? getWaitTimeColor(estimatedWaitMinutes) : '#64748b';
  const waitTimeMessage = estimatedWaitMinutes ? getWaitTimeMessage(estimatedWaitMinutes) : '';

  // Real-time updates
  useEffect(() => {
    if (!isRealTime || !estimatedWaitMinutes) return;

    const updateWaitTime = () => {
      setIsUpdating(true);
      
      // Simulate real-time calculation
      // In a real app, this would make API calls or use socket updates
      setTimeout(() => {
        setLastUpdated(new Date());
        setIsUpdating(false);
      }, 1000);
    };

    // Update every minute for real-time feel
    const interval = setInterval(updateWaitTime, 60000);
    
    // Initial update
    updateWaitTime();

    return () => clearInterval(interval);
  }, [isRealTime, estimatedWaitMinutes]);

  return {
    estimatedWaitMinutes,
    formattedWaitTime,
    waitTimeColor,
    waitTimeMessage,
    isUpdating,
    lastUpdated,
  };
};
