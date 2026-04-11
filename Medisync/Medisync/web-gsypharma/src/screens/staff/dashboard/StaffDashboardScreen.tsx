import React from 'react';
import StaffDashboardDirector from './director/StaffDashboardDirector';

/**
 * StaffDashboardScreen
 * 
 * Entry point for the MediSync Clinic Operations Dashboard.
 * Standardizes architecture using the Director pattern for clean state/UI separation.
 */
export const StaffDashboardScreen: React.FC = () => {
  return <StaffDashboardDirector />;
};

export default StaffDashboardScreen;
