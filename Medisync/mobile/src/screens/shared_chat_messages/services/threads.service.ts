import axios from 'axios';
import { getApiUrl } from '../../../utils/networkConfig';

export async function fetchThreads() {
  // Replace with real API endpoint
  const res = await axios.get(getApiUrl('/chat/threads'));
  return Array.isArray(res.data) ? res.data : [];
}

export async function createThread(participantIds: string[]) {
  // Replace with real API endpoint
  const res = await axios.post(getApiUrl('/chat/threads'), { participants: participantIds });
  return res.data;
}

export async function updateThread(threadId: string, update: any) {
  // Replace with real API endpoint
  const res = await axios.patch(getApiUrl(`/chat/threads/${threadId}`), update);
  return res.data;
}
