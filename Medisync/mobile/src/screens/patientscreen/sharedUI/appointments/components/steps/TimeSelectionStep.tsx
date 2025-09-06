import React, { useState, useMemo } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Platform, Dimensions, ScrollView } from 'react-native';

type Props = {
  selectedTime: Date;
  onTimeSelect: (time: Date) => void;
};

export default function TimeSelectionStep({ selectedTime, onTimeSelect }: Props) {
  const { width } = Dimensions.get('window');
  const isDesktop = Platform.OS === 'web' && width > 600;

  // Generate time slots (9 AM to 5 PM, 30-minute intervals)
  const timeSlots = useMemo(() => {
    const slots = [];
    const startHour = 9;
    const endHour = 17;
    
    for (let hour = startHour; hour < endHour; hour++) {
      for (let minute = 0; minute < 60; minute += 30) {
        const time = new Date();
        time.setHours(hour, minute, 0, 0);
        
        const timeString = time.toLocaleTimeString('en-US', {
          hour: 'numeric',
          minute: '2-digit',
          hour12: true
        });
        
        slots.push({
          time,
          timeString,
          isSelected: selectedTime.getHours() === hour && selectedTime.getMinutes() === minute,
          isPast: time < new Date()
        });
      }
    }
    
    return slots;
  }, [selectedTime]);

  const formatSelectedTime = (time: Date) => {
    return time.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    });
  };

  return (
    <View style={[styles.container, isDesktop && styles.desktopContainer]}>
      <Text style={[styles.title, isDesktop && styles.desktopTitle]}>
        Select Time
      </Text>
      <Text style={[styles.subtitle, isDesktop && styles.desktopSubtitle]}>
        Choose your preferred appointment time
      </Text>

      {/* Selected Time Display */}
      <View style={[styles.selectedTimeContainer, isDesktop && styles.desktopSelectedTimeContainer]}>
        <Text style={[styles.selectedTimeLabel, isDesktop && styles.desktopSelectedTimeLabel]}>
          Selected Time:
        </Text>
        <Text style={[styles.selectedTimeValue, isDesktop && styles.desktopSelectedTimeValue]}>
          {formatSelectedTime(selectedTime)}
        </Text>
      </View>

      {/* Time Slots Grid */}
      <ScrollView 
        style={[styles.timeSlotsContainer, isDesktop && styles.desktopTimeSlotsContainer]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.timeSlotsGrid, isDesktop && styles.desktopTimeSlotsGrid]}>
          {timeSlots.map((slot, index) => (
            <TouchableOpacity
              key={index}
              style={[
                styles.timeSlot,
                isDesktop && styles.desktopTimeSlot,
                slot.isSelected && styles.selectedTimeSlot,
                slot.isPast && styles.pastTimeSlot,
                isDesktop && slot.isSelected && styles.desktopSelectedTimeSlot,
                isDesktop && slot.isPast && styles.desktopPastTimeSlot,
              ]}
              onPress={() => !slot.isPast && onTimeSelect(slot.time)}
              disabled={slot.isPast}
            >
              <Text style={[
                styles.timeSlotText,
                isDesktop && styles.desktopTimeSlotText,
                slot.isSelected && styles.selectedTimeSlotText,
                slot.isPast && styles.pastTimeSlotText,
                isDesktop && slot.isSelected && styles.desktopSelectedTimeSlotText,
                isDesktop && slot.isPast && styles.desktopPastTimeSlotText,
              ]}>
                {slot.timeString}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>

      {/* Legend */}
      <View style={[styles.legend, isDesktop && styles.desktopLegend]}>
        <View style={[styles.legendItem, isDesktop && styles.desktopLegendItem]}>
          <View style={[styles.legendDot, styles.availableDot]} />
          <Text style={[styles.legendText, isDesktop && styles.desktopLegendText]}>Available</Text>
        </View>
        <View style={[styles.legendItem, isDesktop && styles.desktopLegendItem]}>
          <View style={[styles.legendDot, styles.selectedTimeDot]} />
          <Text style={[styles.legendText, isDesktop && styles.desktopLegendText]}>Selected</Text>
        </View>
        <View style={[styles.legendItem, isDesktop && styles.desktopLegendItem]}>
          <View style={[styles.legendDot, styles.pastTimeDot]} />
          <Text style={[styles.legendText, isDesktop && styles.desktopLegendText]}>Unavailable</Text>
        </View>
      </View>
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
  selectedTimeContainer: {
    backgroundColor: '#e8f4fd',
    padding: 16,
    borderRadius: 12,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#3498db',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  selectedTimeLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2c3e50',
  },
  selectedTimeValue: {
    fontSize: 18,
    fontWeight: '700',
    color: '#3498db',
  },
  timeSlotsContainer: {
    flex: 1,
    marginBottom: 24,
  },
  timeSlotsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  timeSlot: {
    width: '30%',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: '#f8f9fa',
    borderWidth: 1,
    borderColor: '#e1e8ed',
    alignItems: 'center',
    justifyContent: 'center',
  },
  timeSlotText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#2c3e50',
  },
  selectedTimeSlot: {
    backgroundColor: '#3498db',
    borderColor: '#3498db',
  },
  selectedTimeSlotText: {
    color: '#fff',
    fontWeight: '600',
  },
  pastTimeSlot: {
    backgroundColor: '#f5f5f5',
    borderColor: '#e1e8ed',
  },
  pastTimeSlotText: {
    color: '#bdc3c7',
  },
  legend: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 20,
    paddingHorizontal: 20,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  legendDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  availableDot: {
    backgroundColor: '#f8f9fa',
    borderWidth: 1,
    borderColor: '#e1e8ed',
  },
  selectedTimeDot: {
    backgroundColor: '#3498db',
  },
  pastTimeDot: {
    backgroundColor: '#bdc3c7',
  },
  legendText: {
    fontSize: 12,
    color: '#7f8c8d',
    fontWeight: '500',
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
  desktopSelectedTimeContainer: {
    padding: 20,
    borderRadius: 16,
    marginBottom: 32,
  },
  desktopSelectedTimeLabel: {
    fontSize: 18,
  },
  desktopSelectedTimeValue: {
    fontSize: 20,
  },
  desktopTimeSlotsContainer: {
    flex: 1,
    marginBottom: 32,
  },
  desktopTimeSlotsGrid: {
    gap: 16,
  },
  desktopTimeSlot: {
    width: '22%',
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderRadius: 16,
  },
  desktopTimeSlotText: {
    fontSize: 16,
  },
  desktopSelectedTimeSlot: {
    backgroundColor: '#3498db',
    borderColor: '#3498db',
  },
  desktopSelectedTimeSlotText: {
    color: '#fff',
    fontWeight: '700',
  },
  desktopPastTimeSlot: {
    backgroundColor: '#f5f5f5',
    borderColor: '#e1e8ed',
  },
  desktopPastTimeSlotText: {
    color: '#bdc3c7',
  },
  desktopLegend: {
    gap: 24,
  },
  desktopLegendItem: {
    gap: 12,
  },
  desktopLegendDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
  },
  desktopLegendText: {
    fontSize: 14,
  },
});
