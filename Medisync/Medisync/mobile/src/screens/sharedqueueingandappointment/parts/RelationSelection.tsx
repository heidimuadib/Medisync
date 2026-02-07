import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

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
      <View style={styles.optionsContainer}>
        <TouchableOpacity
          style={[styles.optionCard, value === 'SELF' && styles.optionCardSelected]}
          onPress={() => !disabled && onChange('SELF')}
          disabled={disabled}
          activeOpacity={0.7}
        >
          <View style={styles.optionContent}>
            <View style={[styles.iconContainer, value === 'SELF' && styles.iconContainerSelected]}>
              <MaterialIcons 
                name="person" 
                size={20} 
                color={value === 'SELF' ? '#FFFFFF' : '#3B82F6'} 
              />
            </View>
            <View style={styles.textContainer}>
              <Text style={[styles.optionTitle, value === 'SELF' && styles.optionTitleSelected]}>
                {patientName ? `${patientName} (Self)` : 'Self'}
              </Text>
              <Text style={[styles.optionSubtitle, value === 'SELF' && styles.optionSubtitleSelected]}>
                Primary Account Holder
              </Text>
            </View>
          </View>
          {value === 'SELF' && (
            <View style={styles.checkContainer}>
              <MaterialIcons name="check-circle" size={24} color="#3B82F6" />
            </View>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.optionCard, value === 'DEPENDENT' && styles.optionCardSelected]}
          onPress={() => !disabled && onChange('DEPENDENT')}
          disabled={disabled}
          activeOpacity={0.7}
        >
          <View style={styles.optionContent}>
            <View style={[styles.iconContainer, value === 'DEPENDENT' && styles.iconContainerSelected, styles.iconContainerDependent]}>
              <MaterialIcons 
                name="family-restroom" 
                size={20} 
                color={value === 'DEPENDENT' ? '#FFFFFF' : '#8B5CF6'} 
              />
            </View>
            <View style={styles.textContainer}>
              <Text style={[styles.optionTitle, value === 'DEPENDENT' && styles.optionTitleSelected]}>
                Dependent
              </Text>
              <Text style={[styles.optionSubtitle, value === 'DEPENDENT' && styles.optionSubtitleSelected]}>
                Son, Daughter, etc.
              </Text>
            </View>
          </View>
          {value === 'DEPENDENT' && (
            <View style={styles.checkContainer}>
              <MaterialIcons name="check-circle" size={24} color="#8B5CF6" />
            </View>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: 8,
    paddingHorizontal: 0,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 12,
    textAlign: 'left',
  },
  optionsContainer: {
    gap: 8,
  },
  optionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F9FAFB',
    borderWidth: 2,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    padding: 12,
    minHeight: 64,
  },
  optionCardSelected: {
    backgroundColor: '#EFF6FF',
    borderColor: '#3B82F6',
  },
  optionContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  iconContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#DBEAFE',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  iconContainerSelected: {
    backgroundColor: '#3B82F6',
  },
  iconContainerDependent: {
    backgroundColor: '#F3E8FF',
  },
  textContainer: {
    flex: 1,
  },
  optionTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 1,
  },
  optionTitleSelected: {
    color: '#1E40AF',
  },
  optionSubtitle: {
    fontSize: 12,
    color: '#6B7280',
  },
  optionSubtitleSelected: {
    color: '#3B82F6',
  },
  checkContainer: {
    marginLeft: 8,
  },
});

export default RelationSelection;

