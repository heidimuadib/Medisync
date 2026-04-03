import React from 'react';
import { Grid, TextField, Typography, FormControl, InputLabel, Select, MenuItem, Box } from '@mui/material';
import PhilippineAddressSelector, { AddressValue } from './PhilippineAddressSelector';
import { useAdminDoctors } from '../../adminsharedqueueingandappointment/hooks/useAdminDoctors';

interface Props {
  formData: any;
  onChange: (field: string) => (e: any) => void;
  setDobModalOpen: (open: boolean) => void;
  setFormData: React.Dispatch<React.SetStateAction<any>>;
  isEditing: boolean;
}

const UserBasicInfoStep: React.FC<Props> = ({ formData, onChange, setDobModalOpen, setFormData, isEditing }) => {
  const { doctors } = useAdminDoctors();
  const formatDobForDisplay = (dateStr: string) => {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  };

  return (
    <>
      <Box sx={{ 
        mb: 3, 
        p: 2.5, 
        bgcolor: '#f8fafc', 
        borderRadius: 2, 
        border: '1px solid #e5e7eb' 
      }}>
        <Typography variant="subtitle1" sx={{ 
          fontWeight: 700, 
          color: '#0f172a',
          mb: 2.5,
          fontSize: '1rem'
        }}>
          Basic Information
        </Typography>
        <Grid container spacing={2}>
        <Grid item xs={12} md={6}>
          <TextField
            label="Email"
            type="email"
            value={formData.email}
            onChange={onChange('email')}
            required
            autoComplete="off"
            fullWidth
            sx={{
              '& .MuiOutlinedInput-root': {
                bgcolor: 'white',
                borderRadius: 2,
                '&:hover': {
                  '& .MuiOutlinedInput-notchedOutline': {
                    borderColor: '#0ea5e9'
                  }
                },
                '&.Mui-focused': {
                  '& .MuiOutlinedInput-notchedOutline': {
                    borderColor: '#0ea5e9',
                    borderWidth: '2px'
                  }
                }
              }
            }}
          />
        </Grid>
        <Grid item xs={12} md={6}>
          {!isEditing && (
            <TextField
              label="Password"
              type="password"
              value={formData.password}
              onChange={onChange('password')}
              required
              autoComplete="new-password"
              fullWidth
              sx={{
                '& .MuiOutlinedInput-root': {
                  bgcolor: 'white',
                  borderRadius: 2,
                  '&:hover': {
                    '& .MuiOutlinedInput-notchedOutline': {
                      borderColor: '#0ea5e9'
                    }
                  },
                  '&.Mui-focused': {
                    '& .MuiOutlinedInput-notchedOutline': {
                      borderColor: '#0ea5e9',
                      borderWidth: '2px'
                    }
                  }
                }
              }}
            />
          )}
        </Grid>
        <Grid item xs={12} md={4}>
          <TextField
            label="First Name"
            value={formData.first_name}
            onChange={onChange('first_name')}
            required
            fullWidth
            sx={{
              '& .MuiOutlinedInput-root': {
                bgcolor: 'white',
                borderRadius: 2,
                '&:hover': {
                  '& .MuiOutlinedInput-notchedOutline': {
                    borderColor: '#0ea5e9'
                  }
                },
                '&.Mui-focused': {
                  '& .MuiOutlinedInput-notchedOutline': {
                    borderColor: '#0ea5e9',
                    borderWidth: '2px'
                  }
                }
              }
            }}
          />
        </Grid>
        <Grid item xs={12} md={4}>
          <TextField
            label={['DOCTOR', 'STAFF', 'ADMIN', 'POS_ADMIN', 'INVENTORY_ADMIN'].includes(formData.role) ? 'Middle Name (optional)' : 'Middle Name'}
            value={formData.middle_name}
            onChange={onChange('middle_name')}
            fullWidth
            sx={{
              '& .MuiOutlinedInput-root': {
                bgcolor: 'white',
                borderRadius: 2,
                '&:hover': {
                  '& .MuiOutlinedInput-notchedOutline': {
                    borderColor: '#0ea5e9'
                  }
                },
                '&.Mui-focused': {
                  '& .MuiOutlinedInput-notchedOutline': {
                    borderColor: '#0ea5e9',
                    borderWidth: '2px'
                  }
                }
              }
            }}
          />
        </Grid>
        <Grid item xs={12} md={4}>
          <TextField
            label="Last Name"
            value={formData.last_name}
            onChange={onChange('last_name')}
            required
            fullWidth
            sx={{
              '& .MuiOutlinedInput-root': {
                bgcolor: 'white',
                borderRadius: 2,
                '&:hover': {
                  '& .MuiOutlinedInput-notchedOutline': {
                    borderColor: '#0ea5e9'
                  }
                },
                '&.Mui-focused': {
                  '& .MuiOutlinedInput-notchedOutline': {
                    borderColor: '#0ea5e9',
                    borderWidth: '2px'
                  }
                }
              }
            }}
          />
        </Grid>
        <Grid item xs={12} md={6}>
          <TextField
            label={['DOCTOR', 'STAFF', 'ADMIN', 'POS_ADMIN', 'INVENTORY_ADMIN'].includes(formData.role) ? 'Phone (optional)' : 'Phone'}
            value={formData.phone}
            onChange={onChange('phone')}
            type="tel"
            inputProps={{ maxLength: 11, inputMode: 'numeric' }}
            fullWidth
            sx={{
              '& .MuiOutlinedInput-root': {
                bgcolor: 'white',
                borderRadius: 2,
                '&:hover': {
                  '& .MuiOutlinedInput-notchedOutline': {
                    borderColor: '#0ea5e9'
                  }
                },
                '&.Mui-focused': {
                  '& .MuiOutlinedInput-notchedOutline': {
                    borderColor: '#0ea5e9',
                    borderWidth: '2px'
                  }
                }
              }
            }}
          />
        </Grid>
        <Grid item xs={12} md={6}>
          <FormControl 
            fullWidth
            sx={{
              '& .MuiOutlinedInput-root': {
                bgcolor: 'white',
                borderRadius: 2,
                '&:hover': {
                  '& .MuiOutlinedInput-notchedOutline': {
                    borderColor: '#0ea5e9'
                  }
                },
                '&.Mui-focused': {
                  '& .MuiOutlinedInput-notchedOutline': {
                    borderColor: '#0ea5e9',
                    borderWidth: '2px'
                  }
                }
              }
            }}
          >
            <InputLabel sx={{ fontWeight: 600 }}>
              {['DOCTOR', 'STAFF', 'ADMIN', 'POS_ADMIN', 'INVENTORY_ADMIN'].includes(formData.role) ? 'Gender (optional)' : 'Gender'}
            </InputLabel>
            <Select
              value={formData.gender}
              label={['DOCTOR', 'STAFF', 'ADMIN', 'POS_ADMIN', 'INVENTORY_ADMIN'].includes(formData.role) ? 'Gender (optional)' : 'Gender'}
              onChange={onChange('gender')}
            >
              <MenuItem value="MALE">Male</MenuItem>
              <MenuItem value="FEMALE">Female</MenuItem>
              <MenuItem value="OTHER">Other</MenuItem>
            </Select>
          </FormControl>
        </Grid>
        <Grid item xs={12} sx={{ 
          display: 'flex', 
          justifyContent: 'center'
        }}>
          <TextField
            label={['DOCTOR', 'STAFF', 'ADMIN', 'POS_ADMIN', 'INVENTORY_ADMIN'].includes(formData.role) ? 'Birth Date (optional)' : 'Birth Date'}
            value={formatDobForDisplay(formData.date_of_birth)}
            onClick={() => setDobModalOpen(true)}
            InputLabelProps={{ shrink: true }}
            placeholder="Select Birth Date"
            inputProps={{ readOnly: true }}
            sx={{
              width: '100%',
              maxWidth: '400px',
              '& .MuiOutlinedInput-root': {
                bgcolor: 'white',
                borderRadius: 2,
                cursor: 'pointer',
                '&:hover': {
                  '& .MuiOutlinedInput-notchedOutline': {
                    borderColor: '#0ea5e9'
                  }
                },
                '&.Mui-focused': {
                  '& .MuiOutlinedInput-notchedOutline': {
                    borderColor: '#0ea5e9',
                    borderWidth: '2px'
                  }
                }
              }
            }}
          />
        </Grid>
        <Grid item xs={12}>
          <Typography variant="subtitle2" sx={{ 
            mb: 1.5,
            fontWeight: 600,
            color: '#475569'
          }}>
            Address {formData.role === 'DOCTOR' ? '(required)' : formData.role === 'PATIENT' ? '(required)' : '(optional)'}
          </Typography>
          <PhilippineAddressSelector
            value={formData.addressParts as AddressValue}
            onChange={(val) => setFormData((prev: any) => ({ ...prev, addressParts: val }))}
            required={formData.role === 'PATIENT' || formData.role === 'DOCTOR'}
          />
        </Grid>
      </Grid>
      </Box>
      <Box sx={{ 
        mt: 3, 
        p: 2.5, 
        bgcolor: '#f8fafc', 
        borderRadius: 2, 
        border: '1px solid #e5e7eb' 
      }}>
        <Typography variant="subtitle1" sx={{ 
          fontWeight: 700, 
          color: '#0f172a',
          mb: 2,
          fontSize: '1rem'
        }}>
          Account Details
        </Typography>
        <Grid container spacing={2}>
          <Grid item xs={12} md={6}>
            <FormControl fullWidth>
              <InputLabel sx={{ fontWeight: 600 }}>Role *</InputLabel>
              <Select
                value={formData.role}
                onChange={onChange('role')}
                label="Role *"
                sx={{
                  bgcolor: 'white',
                  borderRadius: 2,
                  '&:hover': {
                    '& .MuiOutlinedInput-notchedOutline': {
                      borderColor: '#0ea5e9'
                    }
                  },
                  '&.Mui-focused': {
                    '& .MuiOutlinedInput-notchedOutline': {
                      borderColor: '#0ea5e9',
                      borderWidth: '2px'
                    }
                  }
                }}
              >
                <MenuItem value="INVENTORY_ADMIN">Inventory Admin</MenuItem>
                <MenuItem value="POS_ADMIN">POS Admin</MenuItem>
                <MenuItem value="DOCTOR">Doctor</MenuItem>
                <MenuItem value="PATIENT">Patient</MenuItem>
                <MenuItem value="STAFF">Staff</MenuItem>
              </Select>
            </FormControl>
          </Grid>
          {formData.role === 'STAFF' && (
            <Grid item xs={12} md={6}>
              <FormControl 
                fullWidth
                sx={{
                  '& .MuiOutlinedInput-root': {
                    bgcolor: 'white',
                    borderRadius: 2,
                    '&:hover': {
                      '& .MuiOutlinedInput-notchedOutline': {
                        borderColor: '#0ea5e9'
                      }
                    },
                    '&.Mui-focused': {
                      '& .MuiOutlinedInput-notchedOutline': {
                        borderColor: '#0ea5e9',
                        borderWidth: '2px'
                      }
                    }
                  }
                }}
              >
                <InputLabel sx={{ fontWeight: 600 }}>Assigned Doctor</InputLabel>
                <Select
                  value={formData.assigned_doctor_id || ''}
                  label="Assigned Doctor"
                  onChange={onChange('assigned_doctor_id')}
                >
                  <MenuItem value="">None / Not assigned</MenuItem>
                  {doctors.map((doc: any) => (
                    <MenuItem key={doc.id} value={doc.id}>
                      {doc.first_name} {doc.last_name}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
          )}
        </Grid>
      </Box>
    </>
  );
};

export default UserBasicInfoStep;

