import React from 'react';
import { Grid, TextField, Typography, FormControl, InputLabel, Select, MenuItem } from '@mui/material';
import { useAdminDoctors } from '../../adminsharedqueueingandappointment/hooks/useAdminDoctors';

interface Props {
  formData: any;
  onChange: (field: string) => (e: any) => void;
  setFormData: React.Dispatch<React.SetStateAction<any>>;
}

const StaffProfessionalStep: React.FC<Props> = ({ formData, onChange, setFormData }) => {
  const { doctors } = useAdminDoctors();
  return (
    <>
      <Typography variant="subtitle1" sx={{ 
        fontWeight: 700, 
        color: '#0f172a',
        mb: 0.5,
        fontSize: '1rem'
      }}>
        Staff Information
      </Typography>
      <Typography variant="body2" sx={{ color: '#94a3b8', mb: 2, fontSize: '0.8rem' }}>
        All fields are optional
      </Typography>
      <Grid container spacing={2}>
        <Grid item xs={12} md={6}>
          <TextField
            label="Employee ID (Optional)"
            value={formData.employee_id}
            onChange={onChange('employee_id')}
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
            label="Hire Date (Optional)"
            type="date"
            value={formData.hire_date}
            onChange={onChange('hire_date')}
            fullWidth
            InputLabelProps={{ shrink: true }}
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
            label="Department (Optional)"
            value={formData.department}
            onChange={onChange('department')}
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
            label="Job Title (Optional)"
            value={formData.job_title}
            onChange={onChange('job_title')}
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
        {formData.role === 'STAFF' && (
          <Grid item xs={12} md={6}>
            <FormControl fullWidth sx={{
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
            }}>
              <InputLabel sx={{ fontWeight: 600 }}>Assigned Doctor (Optional)</InputLabel>
              <Select
                value={formData.assigned_doctor_id || ''}
                label="Assigned Doctor (Optional)"
                onChange={onChange('assigned_doctor_id')}
              >
                <MenuItem value="">None / Not assigned</MenuItem>
                {doctors.map((doc) => (
                  <MenuItem key={doc.id} value={doc.id}>
                    {doc.first_name} {doc.last_name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
        )}
        <Grid item xs={12} md={6}>
          <TextField
            label="Salary (Optional)"
            type="number"
            value={formData.salary}
            onChange={onChange('salary')}
            fullWidth
            inputProps={{ min: 0, step: 0.01 }}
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
      </Grid>
    </>
  );
};

export default StaffProfessionalStep;

