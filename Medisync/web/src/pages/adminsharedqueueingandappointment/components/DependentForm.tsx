import React from 'react';
import { Box, TextField, MenuItem, Typography, Alert, Paper } from '@mui/material';
import DatePicker from './DatePicker';
import GenderSelect from './GenderSelect';
import PhilippineAddressSelector, { AddressValue } from '../../adminuser/Ui/PhilippineAddressSelector';
import { useDobDateHelpers } from '../hooks/useDateHelpers';

interface DependentFormProps {
  firstName: string;
  lastName: string;
  relationship: string;
  phone: string;
  gender: string;
  dobYear: number;
  dobMonth: number;
  dobDay: number;
  addressParts: AddressValue;
  autoAddress?: string;
  emailExists?: boolean;
  onFirstNameChange: (value: string) => void;
  onLastNameChange: (value: string) => void;
  onRelationshipChange: (value: string) => void;
  onPhoneChange: (value: string) => void;
  onGenderChange: (value: string) => void;
  onDobYearChange: (year: number) => void;
  onDobMonthChange: (month: number) => void;
  onDobDayChange: (day: number) => void;
  onAddressChange: (value: AddressValue) => void;
}

export default function DependentForm({
  firstName,
  lastName,
  relationship,
  phone,
  gender,
  dobYear,
  dobMonth,
  dobDay,
  addressParts,
  autoAddress,
  emailExists,
  onFirstNameChange,
  onLastNameChange,
  onRelationshipChange,
  onPhoneChange,
  onGenderChange,
  onDobYearChange,
  onDobMonthChange,
  onDobDayChange,
  onAddressChange,
}: DependentFormProps) {
  const dobHelpers = useDobDateHelpers(dobYear, dobMonth, dobDay);

  return (
    <>
      <Typography variant="subtitle2" sx={{ mt: 1, fontWeight: 600 }}>Dependent Information</Typography>
      <Box sx={{ display: 'flex', gap: 2 }}>
        <TextField label="First Name *" value={firstName} onChange={(e) => onFirstNameChange(e.target.value)} fullWidth required />
        <TextField label="Last Name *" value={lastName} onChange={(e) => onLastNameChange(e.target.value)} fullWidth required />
      </Box>
      <Box sx={{ display: 'flex', gap: 2 }}>
        <TextField label="Relationship *" select value={relationship} onChange={(e) => onRelationshipChange(e.target.value)} fullWidth required>
          <MenuItem value="">Select</MenuItem>
          <MenuItem value="SON">Son</MenuItem>
          <MenuItem value="DAUGHTER">Daughter</MenuItem>
          <MenuItem value="SPOUSE">Spouse</MenuItem>
          <MenuItem value="PARENT">Parent</MenuItem>
          <MenuItem value="SIBLING">Sibling</MenuItem>
          <MenuItem value="OTHER">Other</MenuItem>
        </TextField>
        <GenderSelect value={gender} onChange={onGenderChange} />
      </Box>
      <TextField label="Phone" value={phone} onChange={(e) => onPhoneChange(e.target.value)} fullWidth />
      <DatePicker
        year={dobYear}
        month={dobMonth}
        day={dobDay}
        onYearChange={(y) => {
          onDobYearChange(y);
          const months = dobHelpers.availableMonths;
          if (dobMonth > months.length) {
            onDobMonthChange(months[months.length - 1]);
          }
        }}
        onMonthChange={(m) => {
          onDobMonthChange(m);
          const days = dobHelpers.availableDays;
          if (dobDay > days.length) {
            onDobDayChange(days[days.length - 1]);
          }
        }}
        onDayChange={onDobDayChange}
        availableYears={dobHelpers.availableYears}
        availableMonths={dobHelpers.availableMonths}
        availableDays={dobHelpers.availableDays}
        label="Date of Birth"
        variant="dob"
      />
      <Box sx={{ mt: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
          <Typography variant="body2" sx={{ fontWeight: 600, color: 'text.primary' }}>
            Address
          </Typography>
        </Box>
        {emailExists && autoAddress && (
          <Alert 
            severity="info" 
            sx={{ 
              mb: 1.5,
              borderRadius: 1.5,
              '& .MuiAlert-message': {
                fontSize: '0.875rem',
              }
            }}
          >
            Using primary address by default: <strong>{autoAddress}</strong>
          </Alert>
        )}
        <Paper 
          elevation={0}
          sx={{ 
            p: 2,
            border: '1px solid',
            borderColor: 'divider',
            borderRadius: 2,
            backgroundColor: 'grey.50',
          }}
        >
          <PhilippineAddressSelector value={addressParts} onChange={onAddressChange} required={false} compact={true} />
        </Paper>
      </Box>
    </>
  );
}

