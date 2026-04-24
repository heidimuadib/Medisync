import React, { useEffect, useState, useCallback } from 'react';
import { Box } from '@mui/material';
import api from '../../../api';
import socket from '../../../socket';

// Import Components
import { QueueDisplayHeader } from '../components/QueueDisplayHeader';
import { NowServingPanel } from '../components/NowServingPanel';
import { NextQueuePanel } from '../components/NextQueuePanel';
import { UpcomingQueuePanel } from '../components/UpcomingQueuePanel';

// Import Types
import { type QueueItem } from '../types/queue.types';

const formatQueueNumber = (num: number | string, doctorName: string = '') => {
  const prefix = doctorName.includes('Smith') ? 'A' :
    doctorName.includes('Jones') ? 'B' :
      doctorName.includes('Lee') ? 'C' : 'Q';
  const baseNum = typeof num === 'number' ? num + 100 : num;
  return `${prefix}-${baseNum}`;
};

export const QueueDisplayPage: React.FC = () => {
  const [queueList, setQueueList] = useState<QueueItem[]>([]);
  const [, setLoading] = useState(true);
  const [servingIndex, setServingIndex] = useState(0);
  const [soundEnabled] = useState(true);

  const [error, setError] = useState<string | null>(null);

  const fetchQueue = useCallback(async () => {
    try {
      console.log('Fetching clinic queue...');
      const response = await api.get('/queue/public-clinic-queue');
      console.log('Queue data received:', response.data.length, 'patients');

      const formattedData = response.data.map((item: any) => ({
        ...item,
        queueNumber: formatQueueNumber(item.queueNumber, item.doctorName)
      }));
      setQueueList(formattedData);
      setError(null);
    } catch (error: any) {
      console.error('Failed to fetch queue:', error);
      setError('Connection lost. Retrying...');
    } finally {
      setLoading(false);
    }
  }, []);

  const playChime = useCallback(() => {
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain); gain.connect(audioCtx.destination);
      osc.type = 'sine';
      osc.frequency.setValueAtTime(523.25, audioCtx.currentTime); // C5
      osc.frequency.exponentialRampToValueAtTime(659.25, audioCtx.currentTime + 0.5); // E5
      gain.gain.setValueAtTime(0, audioCtx.currentTime);
      gain.gain.linearRampToValueAtTime(0.2, audioCtx.currentTime + 0.1);
      gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.8);
      osc.start(audioCtx.currentTime); osc.stop(audioCtx.currentTime + 0.8);
    } catch (e) { console.warn(e); }
  }, []);

  const announcePatient = useCallback((data: any) => {
    const entry = data?.queueEntry || data;
    if (!entry || (data?.status !== 'CALLING' && entry.status !== 'CALLING') || !soundEnabled) return;

    const queueNum = entry.queueNumber || entry.queue_number || '';
    const patientName = entry.patientName || entry.patient_name || '';
    const doctor = entry.doctorName || entry.doctor_name || '';
    const readableNum = String(queueNum).replace(/-/g, ' ');
    const message = `Attention please. Patient ${patientName}, ticket number ${readableNum}. Please proceed to ${doctor}.`;

    playChime();
    setTimeout(() => {
      const utterance = new SpeechSynthesisUtterance(message);
      const voices = window.speechSynthesis.getVoices();
      // STRICTEST FILTER: Block all known male names found in modern OSs
      const strictlyFemale = voices.filter(v => {
        const n = v.name.toLowerCase();
        const lang = v.lang.toLowerCase();
        if (!lang.includes('en')) return false;
        
        // Blacklist: expanded to include William, Liam, John, etc.
        const malePatterns = ['male', 'david', 'mark', 'james', 'richard', 'george', 'paul', 'daniel', 'harry', 'guy', 'stefan', 'ravi', 'prakash', 'william', 'liam', 'john', 'chris', 'andrew', 'thomas', 'joseph'];
        if (malePatterns.some(p => n.includes(p))) return false;

        // Whitelist: Must have a DEFINITIVE female name or indicator
        const femalePatterns = ['female', 'zira', 'samantha', 'susan', 'hazel', 'google us english', 'emma', 'olivia', 'catherine', 'mary', 'linda', 'sara'];
        return femalePatterns.some(p => n.includes(p));
      });

      // Selection priority: Zira is the best female voice on Windows
      const selectedVoice = strictlyFemale.find(v => v.name.includes('Zira')) ||
        strictlyFemale.find(v => v.name.includes('Samantha')) ||
        strictlyFemale.find(v => v.name.includes('Google US English')) ||
        strictlyFemale.find(v => v.name.includes('Natural')) ||
        strictlyFemale[0];

      if (selectedVoice) {
        utterance.voice = selectedVoice;
        utterance.rate = 0.85; 
        utterance.pitch = 1.0;
        window.speechSynthesis.speak(utterance);
        console.log('Selected Voice (Strict Female):', selectedVoice.name);
      } else {
        // ULTIMATE FALLBACK: Try Zira directly
        const zira = voices.find(v => v.name.includes('Zira'));
        if (zira) {
          utterance.voice = zira;
          window.speechSynthesis.speak(utterance);
        }
      }
    }, 700);
  }, [soundEnabled, playChime]);

  const announcePrepareNext = useCallback((nextPatient: any) => {
    if (!nextPatient || !soundEnabled) return;
    
    const patientName = nextPatient.patientName || nextPatient.patient_name || '';
    const message = `Next patient, ${patientName}. Please prepare for your turn.`;

    playChime();
    setTimeout(() => {
      const utterance = new SpeechSynthesisUtterance(message);
      const voices = window.speechSynthesis.getVoices();
      const femaleVoices = voices.filter(v => 
        v.lang.includes('en') && 
        (v.name.includes('Female') || v.name.includes('Zira') || v.name.includes('Samantha')) &&
        !v.name.toLowerCase().includes('male')
      );
      const voice = femaleVoices.find(v => v.name.includes('Zira')) || femaleVoices[0];
      if (voice) utterance.voice = voice;
      utterance.rate = 0.9;
      window.speechSynthesis.speak(utterance);
    }, 700);
  }, [soundEnabled, playChime]);

  useEffect(() => {
    fetchQueue();
    if (!socket.connected) socket.connect();
    socket.emit('join', { room: 'staff:all' });

    const handleQueueUpdate = (data?: any) => {
      const entry = data?.queueEntry || data;
      const status = data?.status || entry?.status;

      fetchQueue().then(() => {
        if (status === 'CALLING') {
          announcePatient(data);
        } else if (status === 'DONE') {
          // If a consultation finished, we fetch the LATEST queue 
          // and announce the new first person in the "Prepare" list
          api.get('/queue/public-clinic-queue').then(res => {
            const nextOne = res.data.find((q: any) => 
              q.status === 'WAITING' || q.status === 'ARRIVED' || q.status === 'CALLING'
            );
            if (nextOne) announcePrepareNext(nextOne);
          });
        }
      });
    };

    socket.on('queue:status_update', handleQueueUpdate);
    socket.on('queue:updated', handleQueueUpdate);
    socket.on('queue:global_update', handleQueueUpdate);
    socket.on('queue:doctor_update', handleQueueUpdate);

    return () => {
      socket.off('queue:status_update', handleQueueUpdate);
      socket.off('queue:updated', handleQueueUpdate);
      socket.off('queue:global_update', handleQueueUpdate);
      socket.off('queue:doctor_update', handleQueueUpdate);
    };
  }, [fetchQueue, announcePatient]);

  // Only patients actually being served (in consultation)
  const allServing = queueList.filter(q => q.status === 'SERVING');

  // Cycle through serving patients if there are multiple
  useEffect(() => {
    if (allServing.length <= 1) {
      setServingIndex(0);
      return;
    }

    const interval = setInterval(() => {
      setServingIndex(prev => (prev + 1) % allServing.length);
    }, 5000); // Cycle every 5 seconds

    return () => clearInterval(interval);
  }, [allServing.length]);

  const currentlyServing = allServing.length > 0 ? allServing[servingIndex % allServing.length] : null;

  // Next = next 1 in queue (includes those being CALLED, but not yet serving)
  const nextItems = queueList
    .filter(q => q.status !== 'SERVING' && (q.status === 'WAITING' || q.status === 'ARRIVED' || q.status === 'CALLING' || q.status === 'SKIPPED'))
    .slice(0, 1);

  // Upcoming = remaining in queue
  const upcomingItems = queueList
    .filter(q => q.status !== 'SERVING' && !nextItems.some(n => n.id === q.id) && (q.status === 'WAITING' || q.status === 'ARRIVED' || q.status === 'CALLING' || q.status === 'SKIPPED'));

  return (
    <Box
      sx={{
        width: '100vw',
        height: '100vh',
        bgcolor: '#0a0f1c',
        color: '#ffffff',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        position: 'relative',
        fontFamily: '"Inter", "Roboto", sans-serif',
      }}>

      {error && (
        <Box sx={{
          position: 'absolute',
          bottom: 20,
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 9999,
          bgcolor: 'rgba(239, 68, 68, 0.9)',
          color: 'white',
          px: 3,
          py: 1,
          borderRadius: 2,
          fontWeight: 700,
          display: 'flex',
          alignItems: 'center',
          gap: 1
        }}>
          ⚠️ {error}
        </Box>
      )}

      <QueueDisplayHeader />

      <Box sx={{ flex: 1, p: 4, height: 'calc(100vh - 100px)', overflow: 'hidden', display: 'flex', gap: 4, boxSizing: 'border-box' }}>
        <Box sx={{ width: '60%', height: '100%', flexShrink: 0 }}>
          <NowServingPanel currentlyServing={currentlyServing} />
        </Box>

        <Box sx={{ width: 'calc(40% - 32px)', height: '100%', display: 'flex', flexDirection: 'column', gap: 4 }}>
          <Box sx={{ flex: 1, minHeight: 0, overflow: 'hidden' }}>
            <NextQueuePanel nextItems={nextItems} />
          </Box>
          <Box sx={{ flex: 1, minHeight: 0, overflow: 'hidden' }}>
            <UpcomingQueuePanel upcomingItems={upcomingItems} />
          </Box>
        </Box>
      </Box>
    </Box>
  );
};
