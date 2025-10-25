import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { RadioButton } from 'react-native-paper';

interface RelationSelectionProps {
  value: 'SELF' | 'DEPENDENT' | null;
  onChange: (choice: 'SELF' | 'DEPENDENT') => void;
  disabled?: boolean;
  patientName?: string | null;
  showLabels?: boolean;
}

const RelationSelection: React.FC<RelationSelectionProps> = ({ value, onChange, disabled, patientName, showLabels }) => {
  return (
    <View style={styles.container}>
      {showLabels && <Text style={styles.label}>Who is this for?</Text>}
      <RadioButton.Group value={value || ''} onValueChange={v => onChange(v as 'SELF' | 'DEPENDENT')}> 
        <View style={styles.radioRow}>
          <RadioButton value="SELF" disabled={disabled}/>
          <Text onPress={()=>!disabled && onChange('SELF')} style={styles.radioLabel}>
            {patientName ? `${patientName} (Self)` : 'Self (Primary Account Holder)'}
          </Text>
        </View>
        <View style={styles.radioRow}>
          <RadioButton value="DEPENDENT" disabled={disabled}/>
          <Text onPress={()=>!disabled && onChange('DEPENDENT')} style={styles.radioLabel}>
            Dependent (Son, Daughter, etc.)
          </Text>
        </View>
      </RadioButton.Group>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: 16,
    paddingHorizontal: 6,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 18,
    marginTop: 4,
    textAlign: 'left',
  },
  radioRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  radioLabel: {
    fontSize: 16,
    color: '#374151',
    marginLeft: 6,
  },
});

export default RelationSelection;

