import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, ActivityIndicator, ScrollView, ToastAndroid, Platform, Alert, Modal } from 'react-native';
import { useSelectDateTime, useCalendarPicker, MONTH_LABELS } from '../../../sharedlogic/appointments/steps';
import { useDoctorAvailability } from '../../../sharedlogic/appointments/steps/useDoctorAvailability';
import { Doctor } from '../../../sharedlogic/appointments/types';
import { MaterialIcons } from '@expo/vector-icons'; // For clock icon

interface StepDateTimeProps {
  doctor: Doctor | null;
  date: string | null;
  onSelectDate: (date: string) => void;
  onSelectTime: (time: string) => void;
  onContinue?: () => void;
  canContinue?: boolean;
}

function showToast(message: string) {
  if (Platform.OS === 'android' && ToastAndroid) {
    ToastAndroid.show(message, ToastAndroid.LONG);
  } else {
    Alert.alert('Notice', message);
  }
}

export const StepDateTime: React.FC<StepDateTimeProps> = ({ doctor, date, onSelectDate, onSelectTime, onContinue, canContinue }) => {
  const { date: hookDate, setDate, slots, loading, error, fetchSlots } = useSelectDateTime();
  const { availability, loading: availabilityLoading, fetchAvailability, exceptionDates, fetchExceptionDates } = useDoctorAvailability();
  const [isModalVisible, setModalVisible] = useState(false);
  const [selectedDateForModal, setSelectedDateForModal] = useState<string>('');
  const [availableTimeRange, setAvailableTimeRange] = useState<string>('');
  const {
    currentMonth,
    monthLabel,
    monthDays,
    showMonthDropdown,
    showYearDropdown,
    years,
    setMonthIndex,
    setYearValue,
    toggleMonthDropdown,
    toggleYearDropdown,
    isPast,
  } = useCalendarPicker();

  useEffect(() => {
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const dd = String(today.getDate()).padStart(2, '0');
    const isoToday = `${yyyy}-${mm}-${dd}`;
    if (date) {
      setDate(date);
    } else if (!hookDate) {
      setDate(isoToday);
      onSelectDate(isoToday);
    }
  }, [date, hookDate, setDate, onSelectDate]);

  useEffect(() => {
    if (doctor) {
      const docId = doctor.id;
      if (docId) {
        const startDate = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1);
        const endDate = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0);
        const startDateStr = startDate.toISOString().split('T')[0];
        const endDateStr = endDate.toISOString().split('T')[0];
        fetchAvailability(docId, startDateStr, endDateStr);
      }
    }
  }, [doctor, currentMonth, fetchAvailability]);

  useEffect(() => {
    if (doctor) {
      const docId = doctor.id;
      if (docId) {
        const monthStr = `${currentMonth.getFullYear()}-${String(currentMonth.getMonth() + 1).padStart(2, '0')}`;
        fetchExceptionDates(docId, monthStr);
      }
    }
  }, [doctor, currentMonth, fetchExceptionDates]);

  useEffect(() => {
    if (doctor && hookDate) {
      const docId = doctor.id;
      if (docId) {
        fetchSlots(docId, hookDate);
      }
    }
  }, [doctor, hookDate, fetchSlots]);

  useEffect(() => {
    if (!loading && slots.length === 0) {
      showToast('Doctor is not available on this date. Please select a different date.');
    }
  }, [loading, slots]);

  const months = MONTH_LABELS;

  const handleSelectTime = (time: string) => {
    const slot = slots.find(s => s.time === time && s.available);
    if (!slot) {
      showToast("You cannot book outside the doctor's available hours for this date.");
      return;
    }
    onSelectTime(time);
    setModalVisible(false);
  };

  const exceptionDetails = exceptionDates;

  const renderDateSelectors = () => {
    return (
      <View style={{ marginBottom: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginBottom: 8 }}>
          <TouchableOpacity onPress={toggleMonthDropdown} style={{ marginRight: 8, paddingHorizontal: 12, paddingVertical: 10, borderRadius: 8, borderWidth: 1, borderColor: '#e5e7eb', backgroundColor: 'white' }}>
            <Text style={{ color: '#111827', fontWeight: '600' }}>{months[currentMonth.getMonth()]} ▼</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={toggleYearDropdown} style={{ paddingHorizontal: 12, paddingVertical: 10, borderRadius: 8, borderWidth: 1, borderColor: '#e5e7eb', backgroundColor: 'white' }}>
            <Text style={{ color: '#111827', fontWeight: '600' }}>{currentMonth.getFullYear()} ▼</Text>
          </TouchableOpacity>
        </View>
        {showMonthDropdown && (
          <View style={{ position: 'absolute', zIndex: 20, top: 46, left: 16, right: 16, borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 8, backgroundColor: 'white', shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 10, shadowOffset: { width: 0, height: 4 } }}>
            <ScrollView style={{ maxHeight: 220 }}>
              {months.map((m, idx) => (
                <TouchableOpacity key={m} onPress={() => setMonthIndex(idx)} style={{ paddingHorizontal: 12, paddingVertical: 10, backgroundColor: currentMonth.getMonth() === idx ? '#eff6ff' : 'white' }}>
                  <Text style={{ color: '#111827' }}>{m}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}
        {showYearDropdown && (
          <View style={{ position: 'absolute', zIndex: 20, top: 46, left: 160, width: 140, borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 8, backgroundColor: 'white', shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 10, shadowOffset: { width: 0, height: 4 } }}>
            <ScrollView style={{ maxHeight: 180 }}>
              {years.map((y) => (
                <TouchableOpacity key={y} onPress={() => setYearValue(y)} style={{ paddingHorizontal: 12, paddingVertical: 10, backgroundColor: currentMonth.getFullYear() === y ? '#eff6ff' : 'white' }}>
                  <Text style={{ color: '#111827' }}>{y}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
          {['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(w => (
            <Text key={w} style={{ width: `${100/7}%`, textAlign: 'center', color: '#6b7280', fontSize: 12 }}>{w}</Text>
          ))}
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          {monthDays.map((d, idx) => {
            if (!d) return <View key={`sp-${idx}`} style={{ width: `${100/7}%`, height: 44 }} />;
            const yyyy = d.getFullYear();
            const mm = String(d.getMonth() + 1).padStart(2, '0');
            const dd = String(d.getDate()).padStart(2, '0');
            const iso = `${yyyy}-${mm}-${dd}`;
            const isPastDate = isPast(d);
            const exception = exceptionDetails.find(e => e.date === iso);
            const unavailable = exception ? exception.is_available === false : false;
            const customTime = exception ? exception.is_available === true && exception.start_time && exception.end_time : false;
            const active = (hookDate || '') === iso;
            const disabled = isPastDate || unavailable;
            
            const handlePressDate = () => {
              if (disabled) return;
              setDate(iso);
              onSelectDate(iso);
              if (customTime && exception) {
                setSelectedDateForModal(iso);
                setAvailableTimeRange(`${exception.start_time} - ${exception.end_time}`);
                setModalVisible(true);
              }
            };

            return (
              <TouchableOpacity
                key={iso}
                disabled={disabled}
                onPress={handlePressDate}
                style={{ width: `${100/7}%`, height: 44, alignItems: 'center', justifyContent: 'center' }}
              >
                <View style={{ 
                  width: 36, 
                  height: 36, 
                  borderRadius: 18, 
                  backgroundColor: active ? '#3b82f6' : (unavailable ? '#f87171' : customTime ? '#fef9c3' : 'transparent'),
                  alignItems: 'center', 
                  justifyContent: 'center',
                  borderWidth: unavailable ? 1 : 0,
                  borderColor: unavailable ? '#ef4444' : 'transparent',
                  position: 'relative',
                }}>
                  <Text style={{ 
                    color: disabled ? '#cbd5e1' : (active ? 'white' : (unavailable ? '#dc2626' : '#111827')), 
                    fontWeight: '600',
                    textDecorationLine: unavailable ? 'line-through' : 'none'
                  }}>{d.getDate()}</Text>
                  {customTime && !unavailable && (
                    <MaterialIcons name="access-time" size={14} color="#f59e42" style={{ position: 'absolute', right: 2, bottom: 2 }} />
                  )}
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>
    );
  };

  const renderTimeSlots = (inModal: boolean) => {
    const handleTimeSelection = inModal ? handleSelectTime : (time: string) => {
      const slot = slots.find(s => s.time === time && s.available);
      if (!slot) {
        showToast("You cannot book outside the doctor's available hours for this date.");
        return;
      }
      onSelectTime(time);
    };

    // Filter slots based on custom time range if in modal
    const filteredSlots = inModal && availableTimeRange ? 
      slots.filter(slot => {
        const slotTime = slot.time;
        const [startTime, endTime] = availableTimeRange.split(' - ');
        return slotTime >= startTime && slotTime <= endTime;
      }) : slots;
    
    return (
      <View style={{ backgroundColor: 'white', borderRadius: 12, borderWidth: 1, borderColor: '#e5e7eb', padding: 12 }}>
        <Text style={{ fontWeight: '700', color: '#111827', marginBottom: 8 }}>Available Times</Text>
        {inModal && availableTimeRange && (
          <Text style={{ color: '#f59e0b', fontSize: 12, marginBottom: 8, fontWeight: '600' }}>
            ⚠️ Doctor is only available from {availableTimeRange} on this date
          </Text>
        )}
        {!loading && !availabilityLoading && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={{ flexDirection: 'column' }}>
              <View style={{ flexDirection: 'row' }}>
                {filteredSlots.slice(0, Math.ceil(filteredSlots.length / 2)).map(slot => (
                  <TouchableOpacity
                    key={slot.time}
                    onPress={() => handleTimeSelection(slot.time)}
                    activeOpacity={0.8}
                    style={{
                      paddingHorizontal: 14,
                      paddingVertical: 10,
                      marginRight: 8,
                      marginBottom: 8,
                      borderRadius: 9999,
                      borderWidth: 1,
                      borderColor: '#e5e7eb',
                      backgroundColor: 'white',
                    }}
                  >
                    <Text style={{ color: '#1f2937', fontWeight: '600' }}>{slot.time}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              <View style={{ flexDirection: 'row' }}>
                {filteredSlots.slice(Math.ceil(filteredSlots.length / 2)).map(slot => (
                  <TouchableOpacity
                    key={slot.time}
                    onPress={() => handleTimeSelection(slot.time)}
                    activeOpacity={0.8}
                    style={{
                      paddingHorizontal: 14,
                      paddingVertical: 10,
                      marginRight: 8,
                      marginBottom: 8,
                      borderRadius: 9999,
                      borderWidth: 1,
                      borderColor: '#e5e7eb',
                      backgroundColor: 'white',
                    }}
                  >
                    <Text style={{ color: '#1f2937', fontWeight: '600' }}>{slot.time}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </ScrollView>
        )}
      </View>
    );
  };

  return (
    <View style={{ padding: 16 }}>
      {renderDateSelectors()}

      {(loading || availabilityLoading) && (
        <View style={{ paddingVertical: 16 }}>
          <ActivityIndicator />
        </View>
      )}

      {renderTimeSlots(false)}

      <Modal
        transparent={true}
        animationType="slide"
        visible={isModalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <View style={{ width: '90%', backgroundColor: 'white', borderRadius: 12, padding: 16 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
              <MaterialIcons name="access-time" size={24} color="#f59e42" />
              <Text style={{ fontSize: 18, fontWeight: '700', marginLeft: 8, color: '#111827' }}>
                Custom Available Hours
              </Text>
            </View>
            
            <Text style={{ fontSize: 16, color: '#374151', marginBottom: 8 }}>
              Date: {selectedDateForModal}
            </Text>
            
            <Text style={{ fontSize: 14, color: '#6b7280', marginBottom: 20 }}>
              Doctor is available during: {availableTimeRange}
            </Text>
            
            {renderTimeSlots(true)}
            
            <TouchableOpacity onPress={() => setModalVisible(false)} style={{ marginTop: 12, alignItems: 'center' }}>
              <Text style={{ color: '#3b82f6' }}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {onContinue && (
        <View style={{ marginTop: 16 }}>
          <TouchableOpacity
            onPress={onContinue}
            disabled={!canContinue}
            style={{ backgroundColor: !canContinue ? '#93c5fd' : '#3b82f6', paddingVertical: 14, borderRadius: 12, alignItems: 'center' }}
          >
            <Text style={{ color: 'white', fontWeight: '700' }}>Continue</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
};