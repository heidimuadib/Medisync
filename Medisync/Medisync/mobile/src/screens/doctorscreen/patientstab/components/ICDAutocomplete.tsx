import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { searchICDCodes } from '../../../../services/doctorService';
import { debounce } from 'lodash';

interface ICDCode {
  code: string;
  description: string;
}

interface ICDAutocompleteProps {
  onSelect: (code: ICDCode) => void;
  selectedCodes: ICDCode[];
  onRemove: (code: string) => void;
}

export default function ICDAutocomplete({ onSelect, selectedCodes, onRemove }: ICDAutocompleteProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<ICDCode[]>([]);
  const [loading, setLoading] = useState(false);
  const [showResults, setShowResults] = useState(false);

  // Debounced search function
  const debouncedSearch = useCallback(
    debounce(async (text: string) => {
      if (text.length < 2) {
        setResults([]);
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        const data = await searchICDCodes(text);
        setResults(data || []);
      } catch (error) {
        console.error('Error searching ICD codes:', error);
      } finally {
        setLoading(false);
      }
    }, 500),
    []
  );

  const handleSearch = (text: string) => {
    setQuery(text);
    if (text.length >= 2) {
      setShowResults(true);
      debouncedSearch(text);
    } else {
      setResults([]);
      setShowResults(false);
    }
  };

  const handleSelect = (item: ICDCode) => {
    // Check if already selected
    if (!selectedCodes.find(c => c.code === item.code)) {
      onSelect(item);
    }
    setQuery('');
    setResults([]);
    setShowResults(false);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.label}>Diagnosis (ICD-11 Search)</Text>
      
      {/* Selected Codes Chips */}
      {selectedCodes.length > 0 && (
        <View style={styles.chipsContainer}>
          {selectedCodes.map((item) => (
            <View key={item.code} style={styles.chip}>
              <Text style={styles.chipText}>
                <Text style={styles.chipCode}>{item.code}:</Text> {item.description}
              </Text>
              <TouchableOpacity onPress={() => onRemove(item.code)} style={styles.removeChip}>
                <MaterialIcons name="close" size={16} color="#ffffff" />
              </TouchableOpacity>
            </View>
          ))}
        </View>
      )}

      <View style={styles.inputWrapper}>
        <MaterialIcons name="search" size={20} color="#94a3b8" style={styles.searchIcon} />
        <TextInput
          style={styles.input}
          placeholder="Search for ICD-11 codes (e.g. Hypertension)"
          value={query}
          onChangeText={handleSearch}
          placeholderTextColor="#94a3b8"
          onFocus={() => query.length >= 2 && setShowResults(true)}
        />
        {loading && <ActivityIndicator size="small" color="#3b82f6" style={styles.loader} />}
      </View>

      {/* Results Dropdown */}
      {showResults && results.length > 0 && (
        <View style={styles.resultsContainer}>
          <FlatList
            data={results}
            keyExtractor={(item) => item.code}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={styles.resultItem}
                onPress={() => handleSelect(item)}
              >
                <Text style={styles.resultCode}>{item.code}</Text>
                <Text style={styles.resultDesc} numberOfLines={2}>
                  {item.description}
                </Text>
              </TouchableOpacity>
            )}
            style={styles.resultsList}
            keyboardShouldPersistTaps="handled"
            nestedScrollEnabled={true}
          />
        </View>
      )}

      {showResults && !loading && query.length >= 2 && results.length === 0 && (
        <View style={styles.noResults}>
          <Text style={styles.noResultsText}>No codes found matching "{query}"</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 24,
    zIndex: 100,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 8,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    borderWidth: 1.5,
    borderColor: '#e2e8f0',
    borderRadius: 12,
    paddingHorizontal: 12,
  },
  searchIcon: {
    marginRight: 8,
  },
  input: {
    flex: 1,
    height: 48,
    fontSize: 15,
    color: '#0f172a',
  },
  loader: {
    marginLeft: 8,
  },
  chipsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#3b82f6',
    borderRadius: 8,
    paddingLeft: 10,
    paddingRight: 6,
    paddingVertical: 6,
    maxWidth: '100%',
  },
  chipText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '500',
    flexShrink: 1,
  },
  chipCode: {
    fontWeight: '700',
  },
  removeChip: {
    marginLeft: 6,
    padding: 2,
  },
  resultsContainer: {
    marginTop: 4,
    backgroundColor: '#ffffff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    maxHeight: 250,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 10,
      },
      android: {
        elevation: 6,
      },
      web: {
        boxShadow: '0 4px 20px rgba(0,0,0,0.1)',
      },
    }),
  },
  resultsList: {
    padding: 4,
  },
  resultItem: {
    flexDirection: 'row',
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
    gap: 12,
  },
  resultCode: {
    fontSize: 14,
    fontWeight: '700',
    color: '#3b82f6',
    backgroundColor: '#eff6ff',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    alignSelf: 'flex-start',
  },
  resultDesc: {
    flex: 1,
    fontSize: 14,
    color: '#475569',
    lineHeight: 20,
  },
  noResults: {
    marginTop: 4,
    padding: 12,
    backgroundColor: '#f8fafc',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  noResultsText: {
    fontSize: 14,
    color: '#64748b',
    textAlign: 'center',
  },
});
