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
        mb: 2.5,
        fontSize: '1rem'
      }}>
        Staff Information
      </Typography>
      <Grid container spacing={2}>
        <Grid item xs={12} md={6}>
          <TextField
            label="Employee ID"
            value={formData.employee_id}
            onChange={onChange('employee_id')}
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
            label="Hire Date"
            type="date"
            value={formData.hire_date}
            onChange={onChange('hire_date')}
            required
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
            label="Department"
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
            label="Job Title"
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
            <InputLabel sx={{ fontWeight: 600 }}>Assigned Doctor</InputLabel>
            <Select
              value={formData.assigned_doctor_id || ''}
              label="Assigned Doctor"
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
        <Grid item xs={12} md={6}>
          <TextField
            label="Salary"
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

