import React from 'react';
import VitalsDirector from './director/VitalsDirector';

/**
 * StaffVitalsScreen
 * 
 * Entry point for patient clinical vitals recording.
 * Part of the GSY Pharma Clinical Operations suite.
 */
export const StaffVitalsScreen: React.FC = () => {
  return <VitalsDirector />;
};

export default StaffVitalsScreen;
