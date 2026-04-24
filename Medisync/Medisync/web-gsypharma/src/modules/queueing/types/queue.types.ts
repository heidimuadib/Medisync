export interface QueueItem {
  id: string;
  queueNumber: string;
  patientName?: string;
  doctorName?: string;
  roomInfo?: string;
  status?: 'WAITING' | 'ARRIVED' | 'CALLING' | 'SERVING' | 'DONE' | 'SKIPPED';
}
