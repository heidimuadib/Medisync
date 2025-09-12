import React, { useEffect } from 'react';
import { View, Text, TouchableOpacity, ActivityIndicator, ScrollView } from 'react-native';
import { useSelectDateTime, useCalendarPicker, MONTH_LABELS } from '../../../sharedlogic/appointments/steps';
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

  useEffect(() => {
    if (doctor && hookDate) {
      const docId = (doctor as any)?.id || (doctor as any)?.userId || (doctor as any)?._id;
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
            const disabled = isPast(d);
            const active = (hookDate || '') === iso;
            return (
              <TouchableOpacity
                key={iso}
                disabled={disabled}
                onPress={() => { setDate(iso); onSelectDate(iso); }}
                style={{ width: `${100/7}%`, height: 44, alignItems: 'center', justifyContent: 'center' }}
              >
                <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: active ? '#3b82f6' : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
                  <Text style={{ color: disabled ? '#cbd5e1' : (active ? 'white' : '#111827'), fontWeight: '600' }}>{d.getDate()}</Text>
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

      {loading && (
        <View style={{ paddingVertical: 16 }}>
          <ActivityIndicator />
        </View>
      )}

      {/* Visible time selection card */}
      <View style={{ backgroundColor: 'white', borderRadius: 12, borderWidth: 1, borderColor: '#e5e7eb', padding: 12 }}>
        <Text style={{ fontWeight: '700', color: '#111827', marginBottom: 8 }}>Available Times</Text>
        {!loading && (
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


