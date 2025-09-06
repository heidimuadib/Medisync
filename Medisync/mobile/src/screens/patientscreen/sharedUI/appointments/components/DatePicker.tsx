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

type DatePickerProps = {
  value: Date;
  onChange: (date: Date) => void;
  minimumDate?: Date;
  maximumDate?: Date;
  error?: string;
  helperText?: string;
};

const DatePicker: React.FC<DatePickerProps> = ({ value, onChange, minimumDate, maximumDate, error, helperText }) => {
  const [show, setShow] = useState(false);
  const { width } = Dimensions.get('window');
  const isDesktop = Platform.OS === 'web' && width > 600;

  if (Platform.OS === 'web') {
    return (
      <View>
        <input
          type="date"
          value={value.toISOString().slice(0, 10)}
          min={minimumDate ? minimumDate.toISOString().slice(0, 10) : undefined}
          max={maximumDate ? maximumDate.toISOString().slice(0, 10) : undefined}
          onChange={e => {
            const newDate = new Date(e.target.value);
            if (!isNaN(newDate.getTime())) onChange(newDate);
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
        title={value ? value.toDateString() : 'Select Date'} 
        onPress={() => setShow(true)}
        color={error ? '#ef4444' : '#3498db'}
      />
      {show && DateTimePicker && (
        <DateTimePicker
          value={value}
          mode="date"
          display="default"
          minimumDate={minimumDate}
          maximumDate={maximumDate}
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

export default DatePicker;
