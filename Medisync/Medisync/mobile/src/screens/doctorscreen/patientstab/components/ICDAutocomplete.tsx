import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Platform,
  ScrollView,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { searchICDCodes } from '../../../../services/doctorService';
import { debounce } from 'lodash';

interface ICDCode {
  code: string;
  description: string;
  isCommon?: boolean;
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
  const [loadingMore, setLoadingMore] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [offset, setOffset] = useState(0);

  const INITIAL_LIMIT = 8;
  const MORE_LIMIT = 15;

  // Standalone search executor (no debounce)
  // Shared by both initial search (debounced) and load-more (instant)
  const executeSearch = async (text: string, currentOffset: number = 0) => {
    const trimmedText = text.trim();
    if (trimmedText.length < 4) {
      if (trimmedText.length === 0) {
        setResults([]);
        setHasMore(false);
      }
      setLoading(false);
      setLoadingMore(false);
      return;
    }

    try {
      if (currentOffset === 0) {
        setLoading(true);
      } else {
        setLoadingMore(true);
      }

      const limit = currentOffset === 0 ? INITIAL_LIMIT : MORE_LIMIT;
      console.log(`[MOBILE] Fetching ${trimmedText} at offset ${currentOffset}`);
      const data = await searchICDCodes(trimmedText, limit, currentOffset);
      
      if (currentOffset === 0) {
        setResults(data || []);
        // Check if there are likely more results available from the source
        setHasMore(data && data.length >= INITIAL_LIMIT);
      } else {
        setResults(prev => [...prev, ...(data || [])]);
        setHasMore(data && data.length >= MORE_LIMIT);
      }
    } catch (error) {
      console.error('Error searching ICD codes:', error);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  // Debounced wrapper ONLY for initial typing search
  const debouncedSearch = useCallback(
    debounce((text: string) => executeSearch(text, 0), 300),
    []
  );

  const handleSearch = (text: string) => {
    const trimmedText = text.trim();
    setQuery(text);
    setOffset(0);
    
    if (trimmedText.length >= 4) {
      setShowResults(true);
      debouncedSearch(text);
    } else {
      setResults([]);
      setHasMore(false);
      setShowResults(trimmedText.length > 0);
    }
  };

  const loadMore = () => {
    if (loadingMore || !hasMore || loading) return;
    const newOffset = results.length;
    // Call executeSearch directly for instant response on button click
    executeSearch(query, newOffset);
  };

  const handleSelect = (item: ICDCode) => {
    // Check if already selected
    if (!selectedCodes.find(c => c.code === item.code)) {
      onSelect(item);
    }
    setQuery('');
    setResults([]);
    setShowResults(false);
    setHasMore(false);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.label}>Diagnosis</Text>
      
      <View style={styles.inputWrapper}>
        <MaterialIcons name="search" size={20} color="#64748b" style={styles.searchIcon} />
        <TextInput
          style={styles.input}
          placeholder="Search disease or condition... "
          value={query}
          onChangeText={handleSearch}
          placeholderTextColor="#94a3b8"
          onFocus={() => query.length >= 4 && setShowResults(true)}
        />
        {loading && <ActivityIndicator size="small" color="#3b82f6" style={styles.loader} />}
      </View>

      {/* Results Dropdown / Feedback */}
      {showResults && (
        <View style={styles.resultsContainer}>
          {query.trim().length > 0 && query.trim().length < 4 ? (
            <View style={styles.feedbackContainer}>
               <Text style={styles.feedbackText}>Type at least 4 letters to search...</Text>
            </View>
          ) : loading && results.length === 0 ? (
            <View style={styles.feedbackContainer}>
               <ActivityIndicator size="small" color="#3b82f6" />
               <Text style={[styles.feedbackText, { marginLeft: 8 }]}>Searching...</Text>
            </View>
          ) : results.length > 0 ? (
            <>
              <Text style={styles.suggestionTitle}>Suggestions (Top Results)</Text>
              <ScrollView 
                style={styles.resultsScroll} 
                keyboardShouldPersistTaps="handled"
                nestedScrollEnabled={true}
              >
                {results.map((item) => (
                  <TouchableOpacity
                    key={`${item.code}-${Math.random()}`}
                    style={styles.resultItem}
                    onPress={() => handleSelect(item)}
                  >
                    <View style={styles.resultContent}>
                      <Text style={styles.resultDesc} numberOfLines={2}>
                        {item.description}
                      </Text>
                      <Text style={styles.resultCode}>{item.code}</Text>
                    </View>
                  </TouchableOpacity>
                ))}
                
                {hasMore && (
                  <TouchableOpacity 
                    style={styles.showMoreButton} 
                    onPress={loadMore}
                    disabled={loadingMore}
                  >
                    {loadingMore ? (
                      <ActivityIndicator size="small" color="#3b82f6" />
                    ) : (
                      <View style={styles.showMoreContent}>
                        <Text style={styles.showMoreText}>Show more </Text>
                        <MaterialIcons name="keyboard-arrow-down" size={18} color="#3b82f6" />
                      </View>
                    )}
                  </TouchableOpacity>
                )}
              </ScrollView>
            </>
          ) : !loading && query.trim().length >= 4 && (
            <View style={styles.feedbackContainer}>
               <Text style={styles.feedbackText}>No matches found</Text>
            </View>
          )}
        </View>
      )}

      {/* Selected Codes List */}
      <View style={styles.selectedSection}>
        <Text style={styles.selectedLabel}>Selected Diagnoses</Text>
        {selectedCodes.length > 0 ? (
          <View style={styles.chipsContainer}>
            {selectedCodes.map((item) => (
              <View key={item.code} style={styles.chip}>
                <Text style={styles.chipText} numberOfLines={1}>
                  {item.description} — <Text style={styles.chipCodeText}>{item.code}</Text>
                </Text>
                <TouchableOpacity onPress={() => onRemove(item.code)} style={styles.removeChip}>
                  <MaterialIcons name="close" size={14} color="#64748b" />
                </TouchableOpacity>
              </View>
            ))}
          </View>
        ) : (
          <Text style={styles.noneText}>None selected</Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 16,
    zIndex: 100,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#64748b',
    marginBottom: 10,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  suggestionTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: '#94a3b8',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
    backgroundColor: '#f8fafc',
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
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
  resultsContainer: {
    position: 'absolute',
    top: 80,
    left: 0,
    right: 0,
    backgroundColor: '#ffffff',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    maxHeight: 300,
    zIndex: 1000,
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
  resultsScroll: {
    padding: 0,
  },
  resultItem: {
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  resultContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },
  resultDesc: {
    flex: 1,
    fontSize: 14,
    color: '#334155',
    lineHeight: 20,
    fontWeight: '500',
  },
  resultCode: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748b',
    backgroundColor: '#f1f5f9',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  showMoreButton: {
    padding: 12,
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
  },
  showMoreContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  showMoreText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#3b82f6',
  },
  selectedSection: {
    marginTop: 16,
  },
  selectedLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748b',
    marginBottom: 8,
  },
  noneText: {
    fontSize: 13,
    color: '#94a3b8',
    fontStyle: 'italic',
  },
  chipsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#eff6ff',
    borderWidth: 1,
    borderColor: '#dbeafe',
    borderRadius: 8,
    paddingLeft: 10,
    paddingRight: 6,
    paddingVertical: 6,
    maxWidth: '100%',
  },
  chipText: {
    color: '#1e40af',
    fontSize: 13,
    fontWeight: '500',
    flexShrink: 1,
  },
  chipCodeText: {
    fontWeight: '700',
  },
  removeChip: {
    marginLeft: 6,
    padding: 2,
  },
  noResults: {
    marginTop: 4,
    padding: 12,
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    alignItems: 'center',
  },
  noResultsText: {
    fontSize: 14,
    color: '#64748b',
    fontWeight: '500',
  },
  feedbackContainer: {
    padding: 20,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
  },
  feedbackText: {
    fontSize: 14,
    color: '#64748b',
    fontWeight: '500',
    fontStyle: 'italic',
  },
});
