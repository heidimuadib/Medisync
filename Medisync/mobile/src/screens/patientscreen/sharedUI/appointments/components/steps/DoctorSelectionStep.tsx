import React from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Platform, Dimensions } from 'react-native';

type Doctor = { id: string; name: string; specialization: string };

type Props = {
  doctors: Doctor[];
  onSelectDoctor: (doctor: Doctor) => void;
};

export default function DoctorSelectionStep({ doctors, onSelectDoctor }: Props) {
  const { width } = Dimensions.get('window');
  const isDesktop = Platform.OS === 'web' && width > 600;

  return (
    <View style={[styles.container, isDesktop && styles.desktopContainer]}>
      <Text style={[styles.title, isDesktop && styles.desktopTitle]}>
        Choose Your Doctor
      </Text>
      <Text style={[styles.subtitle, isDesktop && styles.desktopSubtitle]}>
        Select a healthcare provider based on your needs
      </Text>
      
      <ScrollView 
        style={[styles.doctorsList, isDesktop && styles.desktopDoctorsList]} 
        showsVerticalScrollIndicator={false}
      >
        {doctors.map(doctor => (
          <TouchableOpacity 
            key={doctor.id} 
            style={[styles.doctorCard, isDesktop && styles.desktopDoctorCard]} 
            onPress={() => onSelectDoctor(doctor)}
          >
            <View style={[styles.doctorCardHeader, isDesktop && styles.desktopDoctorCardHeader]}>
              <View style={[styles.doctorAvatar, isDesktop && styles.desktopDoctorAvatar]}>
                <Text style={[styles.doctorInitials, isDesktop && styles.desktopDoctorInitials]}>
                  {doctor.name.split(' ').map(n => n[0]).join('').toUpperCase()}
                </Text>
              </View>
              <View style={styles.doctorInfo}>
                <Text style={[styles.doctorCardName, isDesktop && styles.desktopDoctorCardName]}>
                  {doctor.name}
                </Text>
                <Text style={[styles.doctorSpecialty, isDesktop && styles.desktopDoctorSpecialty]}>
                  {doctor.specialization}
                </Text>
              </View>
            </View>
            <View style={[styles.doctorCardFooter, isDesktop && styles.desktopDoctorCardFooter]}>
              <Text style={[styles.selectText, isDesktop && styles.desktopSelectText]}>
                {isDesktop ? 'Click to select this doctor' : 'Tap to select'}
              </Text>
            </View>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  // Mobile styles
  container: {
    flex: 1,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#2c3e50',
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: '#7f8c8d',
    marginBottom: 32,
    textAlign: 'center',
    lineHeight: 22,
  },
  doctorsList: {
    gap: 16,
  },
  doctorCard: {
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#e1e8ed',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  doctorCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  doctorAvatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#3498db',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 20,
  },
  doctorInitials: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
  },
  doctorInfo: {
    flex: 1,
  },
  doctorCardName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 4,
  },
  doctorSpecialty: {
    fontSize: 14,
    color: '#7f8c8d',
    fontWeight: '500',
  },
  doctorCardFooter: {
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
    paddingTop: 16,
    alignItems: 'center',
  },
  selectText: {
    fontSize: 13,
    color: '#3498db',
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },

  // Desktop styles
  desktopContainer: {
    padding: 0,
  },
  desktopTitle: {
    fontSize: 28,
    textAlign: 'left',
  },
  desktopSubtitle: {
    fontSize: 18,
    textAlign: 'left',
    marginBottom: 40,
  },
  desktopDoctorsList: {
    maxHeight: 400,
  },
  desktopDoctorCard: {
    padding: 24,
    borderRadius: 16,
    marginBottom: 20,
    borderWidth: 2,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  desktopDoctorCardHeader: {
    marginBottom: 20,
  },
  desktopDoctorAvatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    marginRight: 24,
  },
  desktopDoctorInitials: {
    fontSize: 20,
  },
  desktopDoctorCardName: {
    fontSize: 20,
  },
  desktopDoctorSpecialty: {
    fontSize: 16,
  },
  desktopDoctorCardFooter: {
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
    paddingTop: 20,
    alignItems: 'center',
  },
  desktopSelectText: {
    fontSize: 14,
    letterSpacing: 0.5,
  },
});
