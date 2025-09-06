import React, { useState } from 'react';
import { Platform, View, Button, Dimensions } from 'react-native';

let DateTimePicker: any = null;
if (Platform.OS !== 'web') {
  try {
    DateTimePicker = require('@react-native-community/datetimepicker').default;
  } catch (e) {
    DateTimePicker = null;
  }
}

type TimePickerProps = {
  value: Date;
  onChange: (date: Date) => void;
  error?: string;
  helperText?: string;
};

const TimePicker: React.FC<TimePickerProps> = ({ value, onChange, error, helperText }) => {
  const [show, setShow] = useState(false);
  const { width } = Dimensions.get('window');
  const isDesktop = Platform.OS === 'web' && width > 600;

  if (Platform.OS === 'web') {
    return (
      <View>
        <input
          type="time"
          value={value.toISOString().slice(11, 16)}
          onChange={e => {
            const [hours, minutes] = e.target.value.split(':');
            const newDate = new Date(value);
            newDate.setHours(Number(hours));
            newDate.setMinutes(Number(minutes));
            onChange(newDate);
          }}
          style={{
            padding: isDesktop ? 12 : 10,
            borderRadius: 8,
            border: error ? '1px solid #ef4444' : '1px solid #ccc',
            fontSize: isDesktop ? 16 : 14,
            width: '100%',
            backgroundColor: '#fff'
          }}
        />
        {helperText && (
          <div style={{ fontSize: 13, color: '#64748b', marginTop: 4 }}>
            {helperText}
          </div>
        )}
        {error && (
          <div style={{ fontSize: 13, color: '#ef4444', marginTop: 4 }}>
            {error}
          </div>
        )}
      </View>
    );
  }

  return (
    <View>
      <Button 
        title={value ? value.toTimeString().slice(0, 5) : 'Select Time'} 
        onPress={() => setShow(true)}
        color={error ? '#ef4444' : '#3498db'}
      />
      {show && DateTimePicker && (
        <DateTimePicker
          value={value}
          mode="time"
          display="default"
          onChange={(_event: any, selectedDate?: Date) => {
            setShow(false);
            if (selectedDate) onChange(selectedDate);
          }}
        />
      )}
      {helperText && (
        <View style={{ marginTop: 4 }}>
          <Button title={helperText} color="#64748b" />
        </View>
      )}
      {error && (
        <View style={{ marginTop: 4 }}>
          <Button title={error} color="#ef4444" />
        </View>
      )}
    </View>
  );
};

export default TimePicker;
