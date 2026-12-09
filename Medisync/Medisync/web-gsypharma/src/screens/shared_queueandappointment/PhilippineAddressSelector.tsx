import React, { useEffect, useState } from 'react';
import { 
  Box, 
  FormControl, 
  InputLabel, 
  Select, 
  MenuItem, 
  CircularProgress,
  Typography,
  Stack
} from '@mui/material';
import axios from 'axios';

const PSGC_API = 'https://psgc.gitlab.io/api';

interface Location {
  code: string;
  name: string;
}

interface AddressData {
  province: string;
  provinceName: string;
  city: string;
  cityName: string;
  barangay: string;
  barangayName: string;
}

interface PhilippineAddressSelectorProps {
  onAddressChange: (address: AddressData) => void;
  initialAddressNames?: {
    provinceName?: string;
    cityName?: string;
    barangayName?: string;
  };
}

const PhilippineAddressSelector: React.FC<PhilippineAddressSelectorProps> = ({ 
  onAddressChange,
  initialAddressNames 
}) => {
  const [provinces, setProvinces] = useState<Location[]>([]);
  const [cities, setCities] = useState<Location[]>([]);
  const [barangays, setBarangays] = useState<Location[]>([]);

  const [selectedProvince, setSelectedProvince] = useState('');
  const [selectedCity, setSelectedCity] = useState('');
  const [selectedBarangay, setSelectedBarangay] = useState('');

  const [loading, setLoading] = useState({
    provinces: false,
    cities: false,
    barangays: false
  });

  // Load Provinces
  useEffect(() => {
    const fetchProvinces = async () => {
      setLoading(prev => ({ ...prev, provinces: true }));
      try {
        const response = await axios.get(`${PSGC_API}/provinces/`);
        const sorted = [...response.data].sort((a, b) => a.name.localeCompare(b.name));
        setProvinces(sorted);
        
        // Handle pre-fill by name if necessary
        if (initialAddressNames?.provinceName) {
           const match = sorted.find(p => p.name.toLowerCase() === initialAddressNames.provinceName?.toLowerCase());
           if (match) setSelectedProvince(match.code);
        }
      } catch (err) {
        console.error('Failed to fetch provinces', err);
      } finally {
        setLoading(prev => ({ ...prev, provinces: false }));
      }
    };
    fetchProvinces();
  }, []);

  // Load Cities
  useEffect(() => {
    if (!selectedProvince) {
      setCities([]);
      setSelectedCity('');
      return;
    }
    const fetchCities = async () => {
      setLoading(prev => ({ ...prev, cities: true }));
      try {
        const response = await axios.get(`${PSGC_API}/provinces/${selectedProvince}/cities-municipalities/`);
        const sorted = [...response.data].sort((a, b) => a.name.localeCompare(b.name));
        setCities(sorted);

        if (initialAddressNames?.cityName) {
            const match = sorted.find(c => c.name.toLowerCase() === initialAddressNames.cityName?.toLowerCase());
            if (match) setSelectedCity(match.code);
        }
      } catch (err) {
        console.error('Failed to fetch cities', err);
      } finally {
        setLoading(prev => ({ ...prev, cities: false }));
      }
    };
    fetchCities();
  }, [selectedProvince]);

  // Load Barangays
  useEffect(() => {
    if (!selectedCity) {
      setBarangays([]);
      setSelectedBarangay('');
      return;
    }
    const fetchBarangays = async () => {
      setLoading(prev => ({ ...prev, barangays: true }));
      try {
        const response = await axios.get(`${PSGC_API}/cities-municipalities/${selectedCity}/barangays/`);
        const sorted = [...response.data].sort((a, b) => a.name.localeCompare(b.name));
        setBarangays(sorted);

        if (initialAddressNames?.barangayName) {
            const match = sorted.find(b => b.name.toLowerCase() === initialAddressNames.barangayName?.toLowerCase());
            if (match) setSelectedBarangay(match.code);
        }
      } catch (err) {
        console.error('Failed to fetch barangays', err);
      } finally {
        setLoading(prev => ({ ...prev, barangays: false }));
      }
    };
    fetchBarangays();
  }, [selectedCity]);

  // Notify parent
  useEffect(() => {
    if (selectedProvince && selectedCity && selectedBarangay) {
      onAddressChange({
        province: selectedProvince,
        provinceName: provinces.find(p => p.code === selectedProvince)?.name || '',
        city: selectedCity,
        cityName: cities.find(c => c.code === selectedCity)?.name || '',
        barangay: selectedBarangay,
        barangayName: barangays.find(b => b.code === selectedBarangay)?.name || ''
      });
    }
  }, [selectedProvince, selectedCity, selectedBarangay]);

  return (
    <Stack spacing={2}>
      <FormControl fullWidth size="small">
        <InputLabel id="province-label">Province *</InputLabel>
        <Select
          labelId="province-label"
          value={selectedProvince}
          label="Province *"
          onChange={(e) => {
            setSelectedProvince(e.target.value);
            setSelectedCity('');
            setSelectedBarangay('');
          }}
          disabled={loading.provinces}
        >
          {provinces.map(p => <MenuItem key={p.code} value={p.code}>{p.name}</MenuItem>)}
        </Select>
      </FormControl>

      <FormControl fullWidth size="small" disabled={!selectedProvince || loading.cities}>
        <InputLabel id="city-label">City / Municipality *</InputLabel>
        <Select
          labelId="city-label"
          value={selectedCity}
          label="City / Municipality *"
          onChange={(e) => {
            setSelectedCity(e.target.value);
            setSelectedBarangay('');
          }}
        >
          {cities.map(c => <MenuItem key={c.code} value={c.code}>{c.name}</MenuItem>)}
        </Select>
      </FormControl>

      <FormControl fullWidth size="small" disabled={!selectedCity || loading.barangays}>
        <InputLabel id="barangay-label">Barangay *</InputLabel>
        <Select
          labelId="barangay-label"
          value={selectedBarangay}
          label="Barangay *"
          onChange={(e) => setSelectedBarangay(e.target.value)}
        >
          {barangays.map(b => <MenuItem key={b.code} value={b.code}>{b.name}</MenuItem>)}
        </Select>
      </FormControl>

      {loading.provinces || loading.cities || loading.barangays ? (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <CircularProgress size={16} />
          <Typography variant="caption" sx={{ color: 'text.secondary' }}>Loading options...</Typography>
        </Box>
      ) : null}
    </Stack>
  );
};

export default PhilippineAddressSelector;
