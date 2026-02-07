import React from 'react';
import { View, Text, StyleSheet, Platform } from 'react-native';

interface Props {
  selectedLanguage: string;
  setSelectedLanguage: (lang: string) => void;
  languageOptions: string[];
}

export default function LanguageSelector({ selectedLanguage, setSelectedLanguage, languageOptions }: Props) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>Language</Text>
      <View style={styles.optionsWrap}>
        {languageOptions.map((lang) => {
          const active = lang === selectedLanguage;
          return (
            <Text
              key={lang}
              onPress={() => setSelectedLanguage(lang)}
              style={[styles.chip, active ? styles.chipActive : null]}
              role={Platform.OS === 'web' ? 'button' : undefined}
            >
              {lang}
            </Text>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 12,
  },
  optionsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8 as any,
  },
  chip: {
    backgroundColor: '#ffffff',
    borderColor: '#dfe6eb',
    borderWidth: 1,
    color: '#2c3e50',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginRight: 8,
    marginBottom: 8,
  },
  chipActive: {
    backgroundColor: '#e8f5e8',
    borderColor: '#27ae60',
  },
});


