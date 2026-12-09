import React, { useCallback, useEffect, useState } from 'react';
import api from '../../api';
import type { QueueItem } from '../../modules/queueing/types/queue.types';
import { QueueTicketView } from '../../modules/queueing/QueueTicketView';

/**
 * The live queue ticket (spec §5). Paper ticket, perforated edge, navy
 * queue numbers in tabular figures, blue only for the Now Serving number.
 *
 * Data comes only from GET /queue/public-clinic-queue. Queue numbers are
 * shown exactly as the endpoint returns them — no prefixes, no +100.
 * Presentation lives in QueueTicketView (shared with the doctor queue);
 * this component only fetches.
 */

export const QueueTicket: React.FC = () => {
  const [items, setItems] = useState<QueueItem[]>([]);
  const [fetchState, setFetchState] = useState<'loading' | 'ready' | 'error'>('loading');

  // The initial state is already 'loading', so the first fetch does not
  // set it again. The first fetch runs through promise callbacks (state
  // changes on an external event), and retries go through refetch below.
  const applyQueue = useCallback((data: unknown) => {
    setItems(Array.isArray(data) ? (data as QueueItem[]) : []);
    setFetchState('ready');
  }, []);

  const loadQueue = useCallback(async () => {
    try {
      const response = await api.get('/queue/public-clinic-queue');
      applyQueue(response.data);
    } catch {
      setFetchState('error');
    }
  }, [applyQueue]);

  const refetch = useCallback(() => {
    setFetchState('loading');
    loadQueue();
  }, [loadQueue]);

  useEffect(() => {
    api.get('/queue/public-clinic-queue').then(
      (response) => applyQueue(response.data),
      () => setFetchState('error'),
    );
  }, [applyQueue]);

  return <QueueTicketView items={items} fetchState={fetchState} onRetry={refetch} />;
};
