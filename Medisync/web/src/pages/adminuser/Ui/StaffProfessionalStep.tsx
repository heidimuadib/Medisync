import React from 'react';
import { Grid, TextField, Typography } from '@mui/material';

interface Props {
  formData: any;
  onChange: (field: string) => (e: any) => void;
  setFormData: React.Dispatch<React.SetStateAction<any>>;
}

const StaffProfessionalStep: React.FC<Props> = ({ formData, onChange, setFormData }) => {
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

