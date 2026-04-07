import React, { useEffect, useMemo, useState } from 'react';
import { Box, FormControl, InputLabel, MenuItem, Select, SxProps, Theme } from '@mui/material';
import axios from 'axios';

const PSGC_API = 'https://psgc.gitlab.io/api';

type Province = { code: string; name: string };
type City = { code: string; name: string };
type Barangay = { code: string; name: string };

export type AddressValue = {
  province?: string; // province code
  city?: string;     // city/municipality code
  barangay?: string; // barangay code
  addressString?: string; // composed human-readable address
};

interface Props {
  value: AddressValue;
  onChange: (val: AddressValue) => void;
  required?: boolean;
  compact?: boolean; // When true, Province and City are on same row
  sx?: SxProps<Theme>;
}

export default function PhilippineAddressSelector({ value, onChange, required, compact = false, sx }: Props) {
  const [provinces, setProvinces] = useState<Province[]>([]);
  const [cities, setCities] = useState<City[]>([]);
  const [barangays, setBarangays] = useState<Barangay[]>([]);

  const selectedProvince = value.province || '';
  const selectedCity = value.city || '';
  const selectedBarangay = value.barangay || '';

  const provinceName = useMemo(() => provinces.find(p => p.code === selectedProvince)?.name || '', [provinces, selectedProvince]);
  const cityName = useMemo(() => cities.find(c => c.code === selectedCity)?.name || '', [cities, selectedCity]);
  const barangayName = useMemo(() => barangays.find(b => b.code === selectedBarangay)?.name || '', [barangays, selectedBarangay]);

  useEffect(() => {
    const fetchProvinces = async () => {
      try {
        const { data } = await axios.get(`${PSGC_API}/provinces/`);
        const sorted = [...data].sort((a: any, b: any) => a.name.localeCompare(b.name));
        setProvinces(sorted);
      } catch (e) {
        console.error('Error fetching provinces', e);
      }
    };
    fetchProvinces();
  }, []);

  useEffect(() => {
    if (!selectedProvince) {
      setCities([]);
      setBarangays([]);
      return;
    }
    const fetchCities = async () => {
      try {
        const { data } = await axios.get(`${PSGC_API}/provinces/${selectedProvince}/cities-municipalities/`);
        const sorted = [...data].sort((a: any, b: any) => a.name.localeCompare(b.name));
        setCities(sorted);
      } catch (e) {
        console.error('Error fetching cities', e);
        setCities([]);
      }
    };
    fetchCities();
  }, [selectedProvince]);

  useEffect(() => {
    if (!selectedCity) {
      setBarangays([]);
      return;
    }
    const fetchBarangays = async () => {
      try {
        const { data } = await axios.get(`${PSGC_API}/cities-municipalities/${selectedCity}/barangays/`);
        const sorted = [...data].sort((a: any, b: any) => a.name.localeCompare(b.name));
        setBarangays(sorted);
      } catch (e) {
        console.error('Error fetching barangays', e);
        setBarangays([]);
      }
    };
    fetchBarangays();
  }, [selectedCity]);

  // Compose address string when complete
  useEffect(() => {
    if (selectedProvince && selectedCity && selectedBarangay) {
      const addressString = `${barangayName}, ${cityName}, ${provinceName}`;
      onChange({ province: selectedProvince, city: selectedCity, barangay: selectedBarangay, addressString });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedProvince, selectedCity, selectedBarangay, provinceName, cityName, barangayName]);

  const handleProvince = (provinceCode: string) => {
    onChange({ province: provinceCode, city: '', barangay: '', addressString: '' });
  };
  const handleCity = (cityCode: string) => {
    onChange({ province: selectedProvince, city: cityCode, barangay: '', addressString: '' });
  };
  const handleBarangay = (barangayCode: string) => {
    const addressString = `${barangayName}, ${cityName}, ${provinceName}`;
    onChange({ province: selectedProvince, city: selectedCity, barangay: barangayCode, addressString });
  };

  if (compact) {
    return (
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        <Box sx={{ display: 'flex', gap: 2 }}>
          <FormControl sx={{ flex: 1, ...sx }} required={required}>
            <InputLabel>Province</InputLabel>
            <Select
              label="Province"
              value={selectedProvince}
              onChange={(e) => handleProvince(e.target.value as string)}
            >
              {provinces.map((prov) => (
                <MenuItem key={prov.code} value={prov.code}>
                  {prov.name}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <FormControl sx={{ flex: 1, ...sx }} required={required}>
            <InputLabel>City / Municipality</InputLabel>
            <Select
              label="City / Municipality"
              value={selectedCity}
              onChange={(e) => handleCity(e.target.value as string)}
              disabled={!selectedProvince}
            >
              {cities.map((city) => (
                <MenuItem key={city.code} value={city.code}>
                  {city.name}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Box>
        <FormControl fullWidth required={required} sx={sx}>
          <InputLabel>Barangay</InputLabel>
          <Select
            label="Barangay"
            value={selectedBarangay}
            onChange={(e) => handleBarangay(e.target.value as string)}
            disabled={!selectedCity}
          >
            {barangays.map((bgy) => (
              <MenuItem key={bgy.code} value={bgy.code}>
                {bgy.name}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
      </Box>
    );
  }

  return (
    <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
      <FormControl sx={{ minWidth: 220, ...sx }} required={required}>
        <InputLabel>Province</InputLabel>
        <Select
          label="Province"
          value={selectedProvince}
          onChange={(e) => handleProvince(e.target.value as string)}
        >
          {provinces.map((prov) => (
            <MenuItem key={prov.code} value={prov.code}>
              {prov.name}
            </MenuItem>
          ))}
        </Select>
      </FormControl>
      <FormControl sx={{ minWidth: 240, ...sx }} required={required}>
        <InputLabel>City / Municipality</InputLabel>
        <Select
          label="City / Municipality"
          value={selectedCity}
          onChange={(e) => handleCity(e.target.value as string)}
          disabled={!selectedProvince}
        >
          {cities.map((city) => (
            <MenuItem key={city.code} value={city.code}>
              {city.name}
            </MenuItem>
          ))}
        </Select>
      </FormControl>
      <FormControl sx={{ minWidth: 240, ...sx }} required={required}>
        <InputLabel>Barangay</InputLabel>
        <Select
          label="Barangay"
          value={selectedBarangay}
          onChange={(e) => handleBarangay(e.target.value as string)}
          disabled={!selectedCity}
        >
          {barangays.map((bgy) => (
            <MenuItem key={bgy.code} value={bgy.code}>
              {bgy.name}
            </MenuItem>
          ))}
        </Select>
      </FormControl>
    </Box>
  );
}


