import { useState, useMemo } from 'react';

export interface VitalsRecord {
  id: string;
  patientName: string;
  ticketNumber: string;
  bloodPressure: string;
  pulseRate: number;
  temperature: number;
  oxygenLevel: number;
  timestamp: string;
}

export const useVitalsState = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPatient, setSelectedPatient] = useState<any | null>(null);
  const [vitalsForm, setVitalsForm] = useState({
    bp: '',
    pulse: '',
    temp: '',
    spo2: '',
    weight: '',
    respiratory: '',
  });

  const [history, setHistory] = useState<VitalsRecord[]>([
    { id: '1', patientName: 'Juan Dela Cruz', ticketNumber: 'A-102', bloodPressure: '120/80', pulseRate: 72, temperature: 36.5, oxygenLevel: 98, timestamp: '10m ago' },
    { id: '2', patientName: 'Maria Santos', ticketNumber: 'B-045', bloodPressure: '130/85', pulseRate: 80, temperature: 37.2, oxygenLevel: 96, timestamp: '25m ago' },
  ]);

  const handleInputChange = (field: string, value: string) => {
    setVitalsForm(prev => ({ ...prev, [field]: value }));
  };

  const handleSave = () => {
    console.log('Saving vitals:', vitalsForm);
    // Add to history
    const newRecord: VitalsRecord = {
      id: Date.now().toString(),
      patientName: selectedPatient?.name || 'Unknown Patient',
      ticketNumber: selectedPatient?.ticket || 'N/A',
      bloodPressure: vitalsForm.bp,
      pulseRate: parseInt(vitalsForm.pulse),
      temperature: parseFloat(vitalsForm.temp),
      oxygenLevel: parseInt(vitalsForm.spo2),
      timestamp: 'Just now'
    };
    setHistory([newRecord, ...history]);
    // Reset
    setVitalsForm({ bp: '', pulse: '', temp: '', spo2: '', weight: '', respiratory: '' });
  };

  return {
    searchQuery,
    setSearchQuery,
    selectedPatient,
    setSelectedPatient,
    vitalsForm,
    handleInputChange,
    handleSave,
    history
  };
};
