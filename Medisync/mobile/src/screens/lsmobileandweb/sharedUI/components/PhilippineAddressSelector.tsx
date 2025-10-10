import React, { useEffect, useState } from 'react';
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
}

interface PhilippineAddressSelectorProps {
  onAddressChange: (address: AddressData) => void;
  initialAddress?: AddressData;
}

export default function PhilippineAddressSelector({ 
  onAddressChange, 
  initialAddress 
}: PhilippineAddressSelectorProps) {
  const [regions, setRegions] = useState<Region[]>([]);
  const [provinces, setProvinces] = useState<Province[]>([]);
  const [cities, setCities] = useState<City[]>([]);
  const [barangays, setBarangays] = useState<Barangay[]>([]);

  const [selectedRegion, setSelectedRegion] = useState(initialAddress?.region || '');
  const [selectedProvince, setSelectedProvince] = useState(initialAddress?.province || '');
  const [selectedCity, setSelectedCity] = useState(initialAddress?.city || '');
  const [selectedBarangay, setSelectedBarangay] = useState(initialAddress?.barangay || '');

  const [loading, setLoading] = useState({
    regions: true,
    provinces: false,
    cities: false,
    barangays: false
  });

  const [showModal, setShowModal] = useState(false);
  const [modalType, setModalType] = useState<'region' | 'province' | 'city' | 'barangay'>('region');

  // Load all regions on mount
  useEffect(() => {
    const fetchRegions = async () => {
      try {
        setLoading(prev => ({ ...prev, regions: true }));
        const response = await axios.get(`${PSGC_API}/regions/`);
        setRegions(response.data);
      } catch (error) {
        console.error('Error fetching regions:', error);
      } finally {
        setLoading(prev => ({ ...prev, regions: false }));
      }
    };

    fetchRegions();
  }, []);

  // Load provinces when region is selected
  useEffect(() => {
    if (!selectedRegion) {
      setProvinces([]);
      setCities([]);
      setBarangays([]);
      return;
    }

    const fetchProvinces = async () => {
      try {
        setLoading(prev => ({ ...prev, provinces: true }));
        const response = await axios.get(`${PSGC_API}/regions/${selectedRegion}/provinces/`);
        setProvinces(response.data);
      } catch (error) {
        console.error('Error fetching provinces:', error);
      } finally {
        setLoading(prev => ({ ...prev, provinces: false }));
      }
    };

    fetchProvinces();
  }, [selectedRegion]);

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
        setCities(response.data);
      } catch (error) {
        console.error('Error fetching cities:', error);
      } finally {
        setLoading(prev => ({ ...prev, cities: false }));
      }
    };

    fetchCities();
  }, [selectedProvince]);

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
        setBarangays(response.data);
      } catch (error) {
        console.error('Error fetching barangays:', error);
      } finally {
        setLoading(prev => ({ ...prev, barangays: false }));
      }
    };

    fetchBarangays();
  }, [selectedCity]);

  // Notify parent component when address changes
  useEffect(() => {
    if (selectedRegion && selectedProvince && selectedCity && selectedBarangay) {
      onAddressChange({
        region: selectedRegion,
        province: selectedProvince,
        city: selectedCity,
        barangay: selectedBarangay
      });
    }
  }, [selectedRegion, selectedProvince, selectedCity, selectedBarangay, onAddressChange]);

  const handleRegionSelect = (regionCode: string) => {
    setSelectedRegion(regionCode);
    setSelectedProvince('');
    setSelectedCity('');
    setSelectedBarangay('');
  };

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

  const openModal = (type: 'region' | 'province' | 'city' | 'barangay') => {
    setModalType(type);
    setShowModal(true);
  };

  const getCurrentItems = () => {
    switch (modalType) {
      case 'region': return regions;
      case 'province': return provinces;
      case 'city': return cities;
      case 'barangay': return barangays;
      default: return [];
    }
  };

  const getCurrentValue = () => {
    switch (modalType) {
      case 'region': return selectedRegion;
      case 'province': return selectedProvince;
      case 'city': return selectedCity;
      case 'barangay': return selectedBarangay;
      default: return '';
    }
  };

  const handleModalSelect = (value: string) => {
    switch (modalType) {
      case 'region': handleRegionSelect(value); break;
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
            {isLoading ? 'Loading...' : selectedItem ? selectedItem.name : `Select ${title}`}
          </Typography>
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <View>
      <AddressSelector
        title="Region"
        items={regions}
        selectedValue={selectedRegion}
        loading={loading.regions}
        onPress={() => openModal('region')}
      />

      <AddressSelector
        title="Province"
        items={provinces}
        selectedValue={selectedProvince}
        loading={loading.provinces}
        disabled={!selectedRegion}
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
