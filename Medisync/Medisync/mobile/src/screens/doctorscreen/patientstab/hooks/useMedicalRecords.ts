import { useState, useCallback, useEffect, useLayoutEffect } from 'react';
import { InteractionManager } from 'react-native';
import { fetchPatientMedicalRecords, addPatientMedicalRecord, updatePatientMedicalRecord } from '../../../../services/doctorService';
import type { MedicalRecord } from '../types/patient.types';
import { normalizeMedicalRecord } from '../utils/medicalRecords.utils';
import { useToast } from '../../../../context/ToastContext';

const INITIAL_PREFETCH_SIZE = 3; // Prefetch first 3 for instant display
const INITIAL_PAGE_SIZE = 20; // Full initial page size
const PAGE_SIZE = 20;

export function useMedicalRecords(patientId?: string) {
  const [medicalRecords, setMedicalRecords] = useState<MedicalRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [initialFetchComplete, setInitialFetchComplete] = useState(false);
  const { showToast } = useToast();

  const fetchRecords = useCallback(async (id: string, page: number = 1, reset: boolean = true, limit?: number) => {
    try {
      if (page === 1 && reset) {
        setLoading(true);
      } else {
        setLoadingMore(true);
      }

      const fetchLimit: number = limit || (page === 1 ? INITIAL_PAGE_SIZE : PAGE_SIZE);
      const data = await fetchPatientMedicalRecords(id, page, fetchLimit);
      const recordsList = (data.records || []).map(normalizeMedicalRecord);

      if (reset || page === 1) {
        setMedicalRecords(recordsList);
      } else {
        // When loading more pages, prevent duplicates
        setMedicalRecords(prev => {
          const existingIds = new Set(prev.map((r: MedicalRecord) => r.record_id));
          const newRecords = recordsList.filter((r: MedicalRecord) => !existingIds.has(r.record_id));
          return [...prev, ...newRecords];
        });
      }

      // Check if there's more data
      const totalPages = data.pagination?.totalPages || 0;
      setHasMore(page < totalPages);
      setCurrentPage(page);
      
      // Mark initial fetch as complete if this is the first page
      if (page === 1 && reset) {
        setInitialFetchComplete(true);
      }
    } catch (error: any) {
      console.error('Error fetching medical records:', error);
      const errorMessage = error.response?.data?.message || error.message || 'Failed to fetch medical records';
      if (page === 1 && reset) {
        setInitialFetchComplete(true); // Mark as complete even on error
        showToast(`Failed to fetch medical records: ${errorMessage}`, 'error');
      }
    } finally {
      if (page === 1 && reset) {
        setLoading(false);
      } else {
        setLoadingMore(false);
      }
    }
  }, []);

  // Prefetch first 3 records instantly, then fetch more in background
  const prefetchRecords = useCallback(async (id: string) => {
    try {
      // Reset initial fetch flag
      setInitialFetchComplete(false);
      // Ensure loading is false from the start for instant display
      setLoading(false);
      
      // Step 1: Fetch first 3 records instantly
      const prefetchData = await fetchPatientMedicalRecords(id, 1, INITIAL_PREFETCH_SIZE);
      const prefetchList = (prefetchData.records || []).map(normalizeMedicalRecord);
      setMedicalRecords(prefetchList);
      setInitialFetchComplete(true); // Mark initial fetch as complete
      
      // Step 2: Fetch remaining records in background (if there are more than 3)
      const totalRecords = prefetchData.pagination?.total || 0;
      const totalPages = prefetchData.pagination?.totalPages || 0;
      
      if (totalRecords > INITIAL_PREFETCH_SIZE) {
        // Fetch the full first page in background silently (no loading indicator)
        // Use requestAnimationFrame to ensure it happens after render
        requestAnimationFrame(() => {
          InteractionManager.runAfterInteractions(async () => {
            try {
              // Fetch directly without using fetchRecords (which sets loading states)
              const fullData = await fetchPatientMedicalRecords(id, 1, INITIAL_PAGE_SIZE);
              const fullList = (fullData.records || []).map(normalizeMedicalRecord);
              
              // Merge intelligently to avoid duplicates and preserve any additional pages loaded
              setMedicalRecords(prev => {
                // Create a map of existing records by ID to avoid duplicates
                const existingMap = new Map(prev.map((r: MedicalRecord) => [r.record_id, r]));
                
                // Add new records from full fetch, skipping duplicates
                fullList.forEach((record: MedicalRecord) => {
                  if (!existingMap.has(record.record_id)) {
                    existingMap.set(record.record_id, record);
                  }
                });
                
                // Convert back to array, maintaining order (first page records first)
                const merged = Array.from(existingMap.values());
                
                // Sort by record_id or visit_date to maintain consistent order
                return merged.sort((a, b) => {
                  // Sort by visit_date descending (newest first) or by record_id
                  if (a.visit_date && b.visit_date) {
                    return new Date(b.visit_date).getTime() - new Date(a.visit_date).getTime();
                  }
                  return a.record_id.localeCompare(b.record_id);
                });
              });
              
              setHasMore(totalPages > 1);
              setCurrentPage(1);
            } catch (error) {
              // Silent fail - we already have the first 3 records
              console.error('Error fetching full records:', error);
            }
          });
        });
      } else {
        setHasMore(totalPages > 1);
        setCurrentPage(1);
      }
    } catch (error: any) {
      console.error('Error prefetching medical records:', error);
      setLoading(false);
      setInitialFetchComplete(true); // Mark as complete even on error
      showToast('Failed to fetch medical records', 'error');
    }
  }, []);

  const loadMore = useCallback(() => {
    if (patientId && !loadingMore && hasMore && !loading) {
      fetchRecords(patientId, currentPage + 1, false);
    }
  }, [patientId, currentPage, hasMore, loadingMore, loading, fetchRecords]);

  const onRefresh = useCallback(async (id: string) => {
    setRefreshing(true);
    setCurrentPage(1);
    setHasMore(true);
    setInitialFetchComplete(false);
    await fetchRecords(id, 1, true);
    setInitialFetchComplete(true);
    setRefreshing(false);
  }, [fetchRecords]);

  const saveRecord = useCallback(async (id: string, doctorId: string, recordData: any, files: any[]) => {
    try {
      setSubmitting(true);
      const dataWithDoctor = {
        ...recordData,
        doctor_id: doctorId,
        attachments: files, // Support multiple files
      };

      // Logic for Threading:
      // If parent_record_id is present, it's a CONTINUATION visit -> Always POST (create new record)
      // If NO parent_record_id but record_id exists -> It's an EDIT of an existing record -> PUT (update)
      // Otherwise -> New Case -> POST (create new record)
      
      if (recordData.parent_record_id) {
        // CONTINUATION -> Create new database row linked to parent
        await addPatientMedicalRecord(id, dataWithDoctor);
      } else if (recordData.record_id) {
        // EDIT -> Update the specific existing row
        await updatePatientMedicalRecord(id, recordData.record_id, dataWithDoctor);
      } else {
        // NEW CASE -> Create completely new database row
        await addPatientMedicalRecord(id, dataWithDoctor);
      }

      // Refresh records after operation
      await fetchRecords(id, 1, true);
      showToast(recordData.record_id && !recordData.parent_record_id ? 'Record updated successfully' : 'Medical record saved successfully', 'success');
      return true;
    } catch (error) {
      console.error('Error saving medical record:', error);
      showToast('Failed to save medical record', 'error');
      return false;
    } finally {
      setSubmitting(false);
    }
  }, [fetchRecords]);

  // Instant state clear when patientId changes
  useLayoutEffect(() => {
    // Clear records immediately whenever patientId changes (including to null)
    setMedicalRecords([]);
    setCurrentPage(1);
    setHasMore(true);
    setInitialFetchComplete(false);
  }, [patientId]);

  // Auto-fetch when patientId changes (only when patient is selected)
  useEffect(() => {
    if (patientId) {
      // Use prefetch for instant display - don't set loading to true
      // so we can show records immediately without spinner
      prefetchRecords(patientId);
    }
  }, [patientId, prefetchRecords]);

  return {
    medicalRecords,
    loading,
    loadingMore,
    refreshing,
    submitting,
    hasMore,
    initialFetchComplete,
    fetchRecords,
    loadMore,
    onRefresh,
    saveRecord,
  };
}

