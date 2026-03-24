import React from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet } from 'react-native';

interface DependentFormValue {
  firstName: string;
  middleName?: string;
  lastName: string;
  relationshipToUser?: string;
  gender?: string;
  dateOfBirth?: string;
  phone?: string;
  address?: string;
}

interface DependentFormProps {
  value: DependentFormValue;
  onChange: (updated: DependentFormValue) => void;
  onShowGenderSelect: () => void;
  onShowAddressSelect: () => void;
  onShowDatePicker: () => void;
  expandedField: string | null;
  onExpand: (field: string | null) => void;
  onShowRelationshipSelect: () => void;
  error?: string | null;
}

const DependentForm: React.FC<DependentFormProps> = ({
  value,
  onChange,
  onShowGenderSelect,
  onShowAddressSelect,
  onShowDatePicker,
  expandedField,
  onExpand,
  onShowRelationshipSelect,
  error,
}) => {
  return (
    <View style={styles.card}>
      <Text style={styles.sectionTitle}>Dependent Patient Information</Text>

      {/* Name */}
      <TouchableOpacity style={styles.row} onPress={() => onExpand(expandedField === 'name' ? null : 'name')}>
        <Text style={styles.label}>Name</Text>
        <Text style={styles.value} numberOfLines={1}>
          {value.firstName && value.lastName ? `${value.firstName} ${value.middleName ? value.middleName + ' ' : ''}${value.lastName}` : 'Enter name'}
        </Text>
      </TouchableOpacity>
      {expandedField === 'name' && (
        <View style={styles.expandedContent}>
          <TextInput
            value={value.firstName}
            onChangeText={t=>onChange({ ...value, firstName: t })}
            placeholder="First Name"
            style={styles.input}
          />
          <TextInput
            value={value.middleName || ''}
            onChangeText={t=>onChange({ ...value, middleName: t })}
            placeholder="Middle Name"
            style={styles.input}
          />
          <TextInput
            value={value.lastName}
            onChangeText={t=>onChange({ ...value, lastName: t })}
            placeholder="Last Name"
            style={styles.input}
          />
        </View>
      )}
      <View style={styles.separator} />

      {/* Relationship */}
      <TouchableOpacity style={styles.row} onPress={onShowRelationshipSelect}>
        <Text style={styles.label}>Relationship</Text>
        <Text style={styles.value} numberOfLines={1}>{value.relationshipToUser || 'Select relationship'}</Text>
      </TouchableOpacity>
      <View style={styles.separator} />

      {/* Contact Number */}
      <TouchableOpacity style={styles.row} onPress={() => onExpand(expandedField === 'contact' ? null : 'contact')}>
        <Text style={styles.label}>Contact Number</Text>
        <Text style={styles.value} numberOfLines={1}>{value.phone || 'Enter contact number'}</Text>
      </TouchableOpacity>
      {expandedField === 'contact' && (
        <View style={styles.expandedContent}>
          <TextInput
            value={value.phone || ''}
            onChangeText={t=>onChange({ ...value, phone: t.replace(/[^0-9]/g, '').slice(0, 11) })}
            placeholder="Phone Number (09XXXXXXXXX)"
            style={styles.input}
            keyboardType="phone-pad"
            maxLength={11}
          />
        </View>
      )}
      <View style={styles.separator} />

      {/* Gender */}
      <TouchableOpacity style={styles.row} onPress={onShowGenderSelect}>
        <Text style={styles.label}>Gender</Text>
        <Text style={styles.value} numberOfLines={1}>{value.gender || 'Select gender'}</Text>
      </TouchableOpacity>
      <View style={styles.separator} />

      {/* Date of Birth */}
      <TouchableOpacity style={styles.row} onPress={onShowDatePicker}>
        <Text style={styles.label}>Date of Birth</Text>
        <Text style={styles.value} numberOfLines={1}>{value.dateOfBirth ? value.dateOfBirth : 'Select Birthdate'}</Text>
      </TouchableOpacity>
      <View style={styles.separator} />

      {/* Address */}
      <TouchableOpacity style={styles.row} onPress={onShowAddressSelect}>
        <Text style={styles.label}>Address</Text>
        <Text style={styles.value} numberOfLines={1}>{value.address || 'Set address'}</Text>
      </TouchableOpacity>

      {error && <Text style={styles.error}>{error}</Text>}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#fff',
    marginBottom: 20,
    borderRadius: 16,
    paddingVertical: 20,
    paddingHorizontal: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07,
    shadowRadius: 8,
    elevation: 1,
    borderWidth: 1,
    borderColor: '#f1f5f9',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1e293b',
    marginBottom: 18,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 56,
    paddingVertical: 8,
    justifyContent: 'space-between',
  },
  expandedContent: {
    paddingTop: 8,
    paddingBottom: 8,
  },
  input: {
    backgroundColor: '#f9fafb',
    borderRadius: 12,
    marginBottom: 10,
    fontSize: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    color: '#374151',
  },
  separator: {
    height: 1,
    backgroundColor: '#f3f4f6',
    marginVertical: 2,
  },
  label: {
    color: '#374151',
    fontSize: 16,
    fontWeight: '600',
    flex: 1,
  },
  value: {
    color: '#6b7280',
    fontSize: 15,
    flex: 1,
    textAlign: 'right',
  },
  error: {
    color: '#dc2626',
    fontSize: 14,
    marginTop: 8,
    textAlign: 'center',
  },
});

export default DependentForm;

