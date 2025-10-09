import { useState, useCallback } from 'react';
import { QueueFilters } from '../types/queue.types';

export const useQueueFilters = (initialFilters: QueueFilters = {}) => {
  const [filters, setFilters] = useState<QueueFilters>(initialFilters);

  const updateFilters = useCallback((newFilters: Partial<QueueFilters>) => {
    setFilters(prev => ({ ...prev, ...newFilters }));
  }, []);

  const resetFilters = useCallback(() => {
    setFilters(initialFilters);
  }, [initialFilters]);

  const setSearchQuery = useCallback((query: string) => {
    setFilters(prev => ({ ...prev, searchQuery: query }));
  }, []);

  const setStatus = useCallback((status: string) => {
    setFilters(prev => ({ ...prev, status: status as any }));
  }, []);

  const setType = useCallback((type: string) => {
    setFilters(prev => ({ ...prev, type: type as any }));
  }, []);

  const setDateRange = useCallback((dateFrom?: string, dateTo?: string) => {
    setFilters(prev => ({ ...prev, dateFrom, dateTo }));
  }, []);

  return {
    filters,
    setFilters: updateFilters,
    resetFilters,
    setSearchQuery,
    setStatus,
    setType,
    setDateRange,
  };
};
