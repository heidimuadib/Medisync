import { useState, useEffect, useCallback } from 'react';
import { InteractionManager } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { fetchAllPatients } from '../../../../services/doctorService';
import { fetchStaffPatients } from '../../../../services/staffService';
import type { Patient } from '../types/patient.types';

const DOCTOR_CACHE_KEY = 'doctor_patients_cache';
const STAFF_CACHE_KEY = 'staff_patients_cache';
const CACHE_EXPIRY = 5 * 60 * 1000; // 5 minutes
const INITIAL_PAGE_SIZE = 20; // Initial load
const PAGE_SIZE = 20; // Load more when scrolling

type UsePatientsMode = 'doctor' | 'staff';

export function usePatients(config?: { mode?: UsePatientsMode }) {
  const mode: UsePatientsMode = config?.mode ?? 'doctor';
  const cacheKey = mode === 'staff' ? STAFF_CACHE_KEY : DOCTOR_CACHE_KEY;
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [isSearching, setIsSearching] = useState(false);

  const normalizePatient = useCallback((patient: any): Patient => {
    // Handle primary patient data - check both flat structure and nested object
    let primaryPatient;
    if (patient.primaryPatient) {
      // Backend already returned nested primaryPatient object
      primaryPatient = (patient.primaryPatient.firstName || patient.primaryPatient.lastName || patient.primaryPatient.email || patient.primaryPatient.phoneNumber) ? {
        firstName: patient.primaryPatient.firstName,
        lastName: patient.primaryPatient.lastName,
        email: patient.primaryPatient.email,
        phoneNumber: patient.primaryPatient.phoneNumber,
        address: patient.primaryPatient.address,
        dateOfBirth: patient.primaryPatient.dateOfBirth,
        gender: patient.primaryPatient.gender,
      } : undefined;
    } else if (patient.primary_first_name || patient.primary_last_name || patient.primary_email || patient.primary_email_direct || patient.primary_phone) {
      // Backend returned flat structure
      primaryPatient = {
        firstName: patient.primary_first_name,
        lastName: patient.primary_last_name,
        email: patient.primary_email || patient.primary_email_direct,
        phoneNumber: patient.primary_phone,
        address: patient.primary_address,
        dateOfBirth: patient.primary_date_of_birth,
        gender: patient.primary_gender,
      };
    }

    const normalized = {
      // Prefer actual patients.id when available (e.g., from /users/patients which returns patient_id)
      id: patient.patient_id || patient.id,
      firstName: patient.first_name || patient.firstName || '',
      lastName: patient.last_name || patient.lastName || '',
      email: patient.email || patient.patient_email || patient.patient_email_direct || '',
      phoneNumber: patient.phone_number || patient.phoneNumber || '',
      dateOfBirth: patient.date_of_birth || patient.dateOfBirth || '',
      gender: patient.gender || '',
      address: patient.address || '',
      profilePictureUrl: patient.profile_picture_url || patient.profilePictureUrl || undefined,
      relationshipToUser: patient.relationship_to_user || patient.relationshipToUser || undefined,
      userId: patient.patient_user_id || patient.user_id || patient.userId || undefined,
      primaryPatient,
      latestDiagnosis: patient.latestDiagnosis || patient.latest_diagnosis || undefined,
      latestIcdCodes: patient.latestIcdCodes || patient.latest_icd_codes || undefined,
    };

    return normalized;
  }, []);

  const fetchPatientsApi = useCallback(async (searchValue: string | undefined, pageValue: number, limitValue: number) => {
    if (mode === 'staff') {
      return fetchStaffPatients(searchValue, pageValue, limitValue);
    }
    return fetchAllPatients(searchValue, pageValue, limitValue);
  }, [mode]);

  const fetchAllPatientsData = useCallback(async (page: number = 1, reset: boolean = true, useCache: boolean = true) => {
    try {
      // Check cache first (only on initial load)
      if (useCache && page === 1 && reset) {
        try {
          const cachedData = await AsyncStorage.getItem(cacheKey);
          if (cachedData) {
            const { data, timestamp } = JSON.parse(cachedData);
            if (Date.now() - timestamp < CACHE_EXPIRY) {
              setPatients(data);
              setHasMore(false); // Assume all data is cached
              // Refresh in background
              InteractionManager.runAfterInteractions(() => {
                fetchAllPatientsData(1, true, false);
              });
              return;
            }
          }
        } catch (e) {
          // Cache read failed, continue
        }
      }

      if (page === 1 && reset) {
        setLoading(true);
      } else {
        setLoadingMore(true);
      }

      const pageSize = page === 1 ? INITIAL_PAGE_SIZE : PAGE_SIZE;
      const data = await fetchPatientsApi(undefined, page, pageSize);
      const patientsList = (data.patients || []).map(normalizePatient);
      
      if (reset || page === 1) {
        setPatients(patientsList);
      } else {
        setPatients(prev => [...prev, ...patientsList]);
      }

      // Check if there's more data
      const totalPages = data.pagination?.totalPages || 0;
      setHasMore(page < totalPages);
      setCurrentPage(page);
      
      // Update cache (only for first page)
      if (page === 1) {
        try {
          await AsyncStorage.setItem(cacheKey, JSON.stringify({
            data: patientsList,
            timestamp: Date.now()
          }));
        } catch (e) {
          // Cache write failed, continue
        }
      }

      if (page === 1 && reset) {
        setLoading(false);
      } else {
        setLoadingMore(false);
      }
    } catch (error) {
      console.error('Error fetching patients:', error);
      if (page === 1 && reset) {
        setPatients([]);
        setLoading(false);
      } else {
        setLoadingMore(false);
      }
    }
  }, [cacheKey, fetchPatientsApi, normalizePatient]);

  const loadMore = useCallback(() => {
    if (!loadingMore && hasMore && !loading) {
      fetchAllPatientsData(currentPage + 1, false, false);
    }
  }, [currentPage, hasMore, loadingMore, loading, fetchAllPatientsData]);

  const searchPatients = useCallback(async (query: string) => {
    try {
      setIsSearching(true);
      const searchValue = query.trim() ? query : undefined;
      const data = await fetchPatientsApi(searchValue, 1, INITIAL_PAGE_SIZE);
      const patientsList = (data.patients || []).map(normalizePatient);
      setPatients(patientsList);
      setHasMore(false);
    } catch (error) {
      console.error('Error searching patients:', error);
    } finally {
      setIsSearching(false);
    }
  }, [normalizePatient, fetchPatientsApi]);

  // Filter patients based on search query (client-side)
  const getFilteredPatients = useCallback((searchQuery: string) => {
    if (!searchQuery.trim()) return patients;
    const query = searchQuery.toLowerCase();
    return patients.filter(patient => {
      const icdMatches = patient.latestIcdCodes?.some(icd => 
        (icd.code || '').toLowerCase().includes(query) || 
        (icd.description || '').toLowerCase().includes(query)
      );

      return (
        patient.firstName.toLowerCase().includes(query) ||
        patient.lastName.toLowerCase().includes(query) ||
        `${patient.firstName.toLowerCase()} ${patient.lastName.toLowerCase()}`.includes(query) ||
        patient.email.toLowerCase().includes(query) ||
        patient.phoneNumber.includes(query) ||
        (patient.latestDiagnosis || '').toLowerCase().includes(query) ||
        icdMatches
      );
    });
  }, [patients]);

  useEffect(() => {
    fetchAllPatientsData(1, true, true);
  }, [fetchAllPatientsData]);

  const onRefresh = useCallback(() => {
    setCurrentPage(1);
    setHasMore(true);
    fetchAllPatientsData(1, true, false);
  }, [fetchAllPatientsData]);

  return {
    patients,
    loading,
    loadingMore,
    hasMore,
    isSearching,
    fetchAllPatientsData,
    loadMore,
    onRefresh,
    searchPatients,
    getFilteredPatients,
  };
}

