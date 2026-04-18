import React, { useEffect, useState, useRef } from 'react';
import { View, TouchableOpacity, ScrollView, Modal } from 'react-native';
import axios from 'axios';
import Typography from './Typography';
import Button from './Button';

const PSGC_API = 'https://psgc.gitlab.io/api';

interface Region {
  code: string;
  name: string;
}

interface Province {
  code: string;
  name: string;
}

interface City {
  code: string;
  name: string;
}

interface Barangay {
  code: string;
  name: string;
}

interface AddressData {
  region: string;
  province: string;
  city: string;
  barangay: string;
  // Optional human-readable names for convenience
  provinceName?: string;
  cityName?: string;
  barangayName?: string;
}

interface NameAddressData {
  provinceName?: string;
  cityName?: string;
  barangayName?: string;
}

interface PhilippineAddressSelectorProps {
  onAddressChange: (address: AddressData) => void;
  initialAddress?: AddressData; // codes
  initialAddressNames?: NameAddressData; // names (fallback when codes not available)
}

export default function PhilippineAddressSelector({ 
  onAddressChange, 
  initialAddress,
  initialAddressNames
}: PhilippineAddressSelectorProps) {
  const onAddressChangeRef = useRef(onAddressChange);
  onAddressChangeRef.current = onAddressChange;

  const [regions, setRegions] = useState<Region[]>([]);
  const [provinces, setProvinces] = useState<Province[]>([]);
  const [cities, setCities] = useState<City[]>([]);
  const [barangays, setBarangays] = useState<Barangay[]>([]);

  const [selectedRegion, setSelectedRegion] = useState(initialAddress?.region || '');
  const [selectedProvince, setSelectedProvince] = useState(initialAddress?.province || '');
  const [selectedCity, setSelectedCity] = useState(initialAddress?.city || '');
  const [selectedBarangay, setSelectedBarangay] = useState(initialAddress?.barangay || '');

  // Flags to avoid multiple auto-select attempts by name
  const triedSelectProvinceByName = useRef(false);
  const triedSelectCityByName = useRef(false);
  const triedSelectBarangayByName = useRef(false);

  const [loading, setLoading] = useState({
    regions: true,
    provinces: false,
    cities: false,
    barangays: false
  });

  const [showModal, setShowModal] = useState(false);
  const [modalType, setModalType] = useState<'province' | 'city' | 'barangay'>('province');

  // Load all provinces on mount (skip regions)
  useEffect(() => {
    const fetchProvinces = async () => {
      try {
        setLoading(prev => ({ ...prev, provinces: true }));
        const response = await axios.get(`${PSGC_API}/provinces/`);
        const sorted = [...response.data].sort((a: any, b: any) => a.name.localeCompare(b.name));
        setProvinces(sorted);
        // If no codes but we have names, try to auto-select province by name
        if (!selectedProvince && initialAddressNames?.provinceName && !triedSelectProvinceByName.current) {
          const match = sorted.find(p => p.name.toLowerCase() === initialAddressNames.provinceName!.toLowerCase());
          if (match) {
            setSelectedProvince(match.code);
          }
          triedSelectProvinceByName.current = true;
        }
      } catch (error) {
        console.error('Error fetching provinces:', error);
      } finally {
        setLoading(prev => ({ ...prev, provinces: false }));
      }
    };

    fetchProvinces();
  }, []);

  // If names arrive after provinces are loaded, try selecting province by name
  useEffect(() => {
    if (!selectedProvince && provinces.length > 0 && initialAddressNames?.provinceName && !triedSelectProvinceByName.current) {
      const match = provinces.find(p => p.name.toLowerCase() === initialAddressNames.provinceName!.toLowerCase());
      if (match) {
        setSelectedProvince(match.code);
      }
      triedSelectProvinceByName.current = true;
    }
  }, [provinces, initialAddressNames, selectedProvince]);


  // Load cities when province is selected
  useEffect(() => {
    if (!selectedProvince) {
      setCities([]);
      setBarangays([]);
      return;
    }

    const fetchCities = async () => {
      try {
        setLoading(prev => ({ ...prev, cities: true }));
        const response = await axios.get(`${PSGC_API}/provinces/${selectedProvince}/cities-municipalities/`);
        const sorted = [...response.data].sort((a: any, b: any) => a.name.localeCompare(b.name));
        setCities(sorted);
        // If no city code but name given, try select by name once
        if (!selectedCity && initialAddressNames?.cityName && !triedSelectCityByName.current) {
          const match = sorted.find(c => c.name.toLowerCase() === initialAddressNames.cityName!.toLowerCase());
          if (match) {
            setSelectedCity(match.code);
          }
          triedSelectCityByName.current = true;
        }
      } catch (error) {
        console.error('Error fetching cities:', error);
        setCities([]);
      } finally {
        setLoading(prev => ({ ...prev, cities: false }));
      }
    };

    fetchCities();
  }, [selectedProvince]);

  // If names arrive after cities are loaded, try selecting city by name
  useEffect(() => {
    if (selectedProvince && !selectedCity && cities.length > 0 && initialAddressNames?.cityName && !triedSelectCityByName.current) {
      const match = cities.find(c => c.name.toLowerCase() === initialAddressNames.cityName!.toLowerCase());
      if (match) {
        setSelectedCity(match.code);
      }
      triedSelectCityByName.current = true;
    }
  }, [cities, initialAddressNames, selectedProvince, selectedCity]);

  // Load barangays when city is selected
  useEffect(() => {
    if (!selectedCity) {
      setBarangays([]);
      return;
    }

    const fetchBarangays = async () => {
      try {
        setLoading(prev => ({ ...prev, barangays: true }));
        const response = await axios.get(`${PSGC_API}/cities-municipalities/${selectedCity}/barangays/`);
        const sorted = [...response.data].sort((a: any, b: any) => a.name.localeCompare(b.name));
        setBarangays(sorted);
        // If no barangay code but name given, try select by name once
        if (!selectedBarangay && initialAddressNames?.barangayName && !triedSelectBarangayByName.current) {
          const match = sorted.find(b => b.name.toLowerCase() === initialAddressNames.barangayName!.toLowerCase());
          if (match) {
            setSelectedBarangay(match.code);
          }
          triedSelectBarangayByName.current = true;
        }
      } catch (error) {
        console.error('Error fetching barangays:', error);
        setBarangays([]);
      } finally {
        setLoading(prev => ({ ...prev, barangays: false }));
      }
    };

    fetchBarangays();
  }, [selectedCity]);

  // If names arrive after barangays are loaded, try selecting barangay by name
  useEffect(() => {
    if (selectedCity && !selectedBarangay && barangays.length > 0 && initialAddressNames?.barangayName && !triedSelectBarangayByName.current) {
      const match = barangays.find(b => b.name.toLowerCase() === initialAddressNames.barangayName!.toLowerCase());
      if (match) {
        setSelectedBarangay(match.code);
      }
      triedSelectBarangayByName.current = true;
    }
  }, [barangays, initialAddressNames, selectedCity, selectedBarangay]);

  // Notify parent component when address changes
  useEffect(() => {
    if (selectedProvince && selectedCity && selectedBarangay) {
      onAddressChangeRef.current({
        region: selectedRegion || '',
        province: selectedProvince,
        provinceName: provinces.find(p => p.code === selectedProvince)?.name || '',
        city: selectedCity,
        cityName: cities.find(c => c.code === selectedCity)?.name || '',
        barangay: selectedBarangay,
        barangayName: barangays.find(b => b.code === selectedBarangay)?.name || ''
      });
    }
  }, [selectedProvince, selectedCity, selectedBarangay, provinces, cities, barangays, selectedRegion]);


  const handleProvinceSelect = (provinceCode: string) => {
    setSelectedProvince(provinceCode);
    setSelectedCity('');
    setSelectedBarangay('');
  };

  const handleCitySelect = (cityCode: string) => {
    setSelectedCity(cityCode);
    setSelectedBarangay('');
  };

  const handleBarangaySelect = (barangayCode: string) => {
    setSelectedBarangay(barangayCode);
  };

  const openModal = (type: 'province' | 'city' | 'barangay') => {
    setModalType(type);
    setShowModal(true);
  };

  const getCurrentItems = () => {
    switch (modalType) {
      case 'province': return provinces;
      case 'city': return cities;
      case 'barangay': return barangays;
      default: return [];
    }
  };

  const getCurrentValue = () => {
    switch (modalType) {
      case 'province': return selectedProvince;
      case 'city': return selectedCity;
      case 'barangay': return selectedBarangay;
      default: return '';
    }
  };

  const handleModalSelect = (value: string) => {
    switch (modalType) {
      case 'province': handleProvinceSelect(value); break;
      case 'city': handleCitySelect(value); break;
      case 'barangay': handleBarangaySelect(value); break;
    }
    setShowModal(false);
  };

  const AddressSelector = ({ 
    title, 
    items, 
    selectedValue, 
    loading: isLoading, 
    disabled,
    onPress
  }: {
    title: string;
    items: any[];
    selectedValue: string;
    loading: boolean;
    disabled?: boolean;
    onPress: () => void;
  }) => {
    const selectedItem = items.find(item => item.code === selectedValue);
    
    return (
      <View style={{ marginBottom: 12 }}>
        <Typography variant="caption" color="primary" style={{ marginBottom: 6 }}>
          {title} *
        </Typography>
        <TouchableOpacity
          style={{
            borderWidth: 1,
            borderColor: disabled ? '#e0e0e0' : '#e0e0e0',
            borderRadius: 8,
            padding: 12,
            backgroundColor: disabled ? '#f5f5f5' : '#ffffff',
            minHeight: 48,
            justifyContent: 'center',
            opacity: disabled ? 0.6 : 1,
          }}
          onPress={onPress}
          disabled={disabled || isLoading}
        >
          <Typography variant="body" color={selectedItem ? 'primary' : 'secondary'}>
            {isLoading ? 'Loading…' : selectedItem ? selectedItem.name : `Select ${title}`}
          </Typography>
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <View>
      <AddressSelector
        title="Province"
        items={provinces}
        selectedValue={selectedProvince}
        loading={loading.provinces}
        disabled={false}
        onPress={() => openModal('province')}
      />

      <AddressSelector
        title="City / Municipality"
        items={cities}
        selectedValue={selectedCity}
        loading={loading.cities}
        disabled={!selectedProvince}
        onPress={() => openModal('city')}
      />

      <AddressSelector
        title="Barangay"
        items={barangays}
        selectedValue={selectedBarangay}
        loading={loading.barangays}
        disabled={!selectedCity}
        onPress={() => openModal('barangay')}
      />

      {/* Selection Modal */}
      <Modal
        visible={showModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowModal(false)}
      >
        <View style={{
          flex: 1,
          justifyContent: 'center',
          alignItems: 'center',
          backgroundColor: 'rgba(0, 0, 0, 0.5)',
          padding: 16,
        }}>
          <View style={{
            backgroundColor: '#ffffff',
            borderRadius: 12,
            padding: 20,
            width: '100%',
            maxWidth: 400,
            maxHeight: '80%',
          }}>
            <Typography variant="h3" color="primary" align="center" style={{ marginBottom: 20 }}>
              Select {modalType.charAt(0).toUpperCase() + modalType.slice(1)}
            </Typography>
            
            <ScrollView style={{ maxHeight: 300 }}>
              {getCurrentItems().map((item) => (
                <TouchableOpacity
                  key={item.code}
                  style={{
                    padding: 16,
                    borderBottomWidth: 1,
                    borderBottomColor: '#f0f0f0',
                    backgroundColor: getCurrentValue() === item.code ? '#eff6ff' : '#ffffff',
                  }}
                  onPress={() => handleModalSelect(item.code)}
                >
                  <Typography 
                    variant="body" 
                    color={getCurrentValue() === item.code ? 'primary' : 'secondary'}
                  >
                    {item.name}
                  </Typography>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <View style={{ marginTop: 20 }}>
              <Button
                title="Cancel"
                variant="secondary"
                onPress={() => setShowModal(false)}
              />
            </View>
          </View>
        </View>
      </Modal>

      {/* Display selected address */}
      {selectedRegion && selectedProvince && selectedCity && selectedBarangay && (
        <View style={{
          marginTop: 16,
          padding: 12,
          backgroundColor: '#f8f9fa',
          borderRadius: 8,
          borderWidth: 1,
          borderColor: '#e0e0e0',
        }}>
          <Typography variant="caption" color="primary" style={{ marginBottom: 4 }}>
            Selected Address:
          </Typography>
          <Typography variant="caption" color="secondary">
            {barangays.find(b => b.code === selectedBarangay)?.name}, {cities.find(c => c.code === selectedCity)?.name}, {provinces.find(p => p.code === selectedProvince)?.name}, {regions.find(r => r.code === selectedRegion)?.name}
          </Typography>
        </View>
      )}
    </View>
  );
}
