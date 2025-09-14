import React, { useEffect } from 'react';
import { View, Text, TouchableOpacity, ActivityIndicator, ScrollView } from 'react-native';
import { useSelectDateTime, useCalendarPicker, MONTH_LABELS } from '../../../sharedlogic/appointments/steps';
import { useDoctorAvailability } from '../../../sharedlogic/appointments/steps/useDoctorAvailability';
import { Doctor } from '../../../sharedlogic/appointments/types';

interface StepDateTimeProps {
  doctor: Doctor | null;
  date: string | null;
  onSelectDate: (date: string) => void;
  onSelectTime: (time: string) => void;
  onContinue?: () => void;
  canContinue?: boolean;
}

// (no longer using the old horizontal date pills helper)

export const StepDateTime: React.FC<StepDateTimeProps> = ({ doctor, date, onSelectDate, onSelectTime, onContinue, canContinue }) => {
  const { date: hookDate, setDate, slots, loading, error, fetchSlots } = useSelectDateTime();
  const { availability, loading: availabilityLoading, fetchAvailability, isDateAvailable, exceptionDates, fetchExceptionDates } = useDoctorAvailability();
  
  // Helper function to check if a date is an exception date
  const isExceptionDate = (date: string) => {
    return Array.isArray(exceptionDates) && exceptionDates.includes(date);
  };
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

  // Default date to today so times are visible immediately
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

  // Fetch doctor availability for the current month
  useEffect(() => {
    if (doctor) {
      const docId = doctor.id; // Use the doctor ID from the doctors table
      if (docId) {
        const startDate = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1);
        const endDate = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0);
        const startDateStr = startDate.toISOString().split('T')[0];
        const endDateStr = endDate.toISOString().split('T')[0];
        fetchAvailability(docId, startDateStr, endDateStr);
      }
    }
  }, [doctor, currentMonth, fetchAvailability]);

  // Fetch doctor exception dates for the current month
  useEffect(() => {
    if (doctor) {
      const docId = doctor.id; // Use the doctor ID from the doctors table
      if (docId) {
        const monthStr = `${currentMonth.getFullYear()}-${String(currentMonth.getMonth() + 1).padStart(2, '0')}`;
        fetchExceptionDates(docId, monthStr);
      }
    }
  }, [doctor, currentMonth, fetchExceptionDates]);

  useEffect(() => {
    if (doctor && hookDate) {
      const docId = doctor.id; // Use the doctor ID from the doctors table
      if (docId) {
        fetchSlots(docId, hookDate);
      }
    }
  }, [doctor, hookDate, fetchSlots]);

  const months = MONTH_LABELS;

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
            const isException = isExceptionDate(iso);
            const isUnavailable = !isDateAvailable(iso) && !isPastDate;
            const active = (hookDate || '') === iso;
            const disabled = isPastDate || isUnavailable || isException;
            
            
            // For exception dates, render as non-clickable View instead of TouchableOpacity
            if (isException) {
              return (
                <View
                  key={iso}
                  style={{ width: `${100/7}%`, height: 44, alignItems: 'center', justifyContent: 'center' }}
                >
                  <View style={{ 
                    width: 36, 
                    height: 36, 
                    borderRadius: 18, 
                    backgroundColor: '#fee2e2', // Light red background
                    alignItems: 'center', 
                    justifyContent: 'center',
                    borderWidth: 1,
                    borderColor: '#fca5a5' // Red border
                  }}>
                    <Text style={{ 
                      color: '#dc2626', // Dark red text
                      fontWeight: '600',
                      textDecorationLine: 'line-through'
                    }}>{d.getDate()}</Text>
                  </View>
                </View>
              );
            }
            
            return (
              <TouchableOpacity
                key={iso}
                disabled={disabled}
                onPress={() => { setDate(iso); onSelectDate(iso); }}
                style={{ width: `${100/7}%`, height: 44, alignItems: 'center', justifyContent: 'center' }}
              >
                <View style={{ 
                  width: 36, 
                  height: 36, 
                  borderRadius: 18, 
                  backgroundColor: active ? '#3b82f6' : (isUnavailable ? '#f3f4f6' : 'transparent'), 
                  alignItems: 'center', 
                  justifyContent: 'center',
                  borderWidth: isUnavailable ? 1 : 0,
                  borderColor: isUnavailable ? '#d1d5db' : 'transparent'
                }}>
                  <Text style={{ 
                    color: disabled ? '#cbd5e1' : (active ? 'white' : (isUnavailable ? '#9ca3af' : '#111827')), 
                    fontWeight: '600',
                    textDecorationLine: isUnavailable ? 'line-through' : 'none'
                  }}>{d.getDate()}</Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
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

      {/* Visible time selection card */}
      <View style={{ backgroundColor: 'white', borderRadius: 12, borderWidth: 1, borderColor: '#e5e7eb', padding: 12 }}>
        <Text style={{ fontWeight: '700', color: '#111827', marginBottom: 8 }}>Available Times</Text>
        {!loading && !availabilityLoading && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={{ flexDirection: 'column' }}>
              <View style={{ flexDirection: 'row' }}>
                {slots.slice(0, Math.ceil(slots.length / 2)).map(slot => (
                  <TouchableOpacity
                    key={slot.time}
                    onPress={() => onSelectTime(slot.time)}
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
                {slots.slice(Math.ceil(slots.length / 2)).map(slot => (
                  <TouchableOpacity
                    key={slot.time}
                    onPress={() => onSelectTime(slot.time)}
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


