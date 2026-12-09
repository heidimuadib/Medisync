import React from 'react';
import { Box, Typography, TextField } from '@mui/material';
import EditNoteIcon from '@mui/icons-material/EditNote';
import { type SOAPNotes } from '../brain/recordsTypes';
// Plain white surfaces (spec §3).
const panelSx = {
  background: '#ffffff',
  border: '1px solid #e2e8f0',
  borderRadius: '6px',
  boxShadow: 'none',
  padding: 3,
  position: 'relative',
  overflow: 'hidden',
} as const;

const inputSx = {
  '& .MuiOutlinedInput-root': {
    backgroundColor: '#ffffff',
    borderRadius: '6px',
    transition: 'border-color 0.15s ease',
    '& fieldset': { borderColor: '#e2e8f0' },
    '&:hover fieldset': { borderColor: 'primary.main' },
    '&.Mui-focused fieldset': { borderWidth: '2px' },
  },
  '& .MuiInputLabel-root': { fontFamily: 'Outfit, sans-serif', fontWeight: 600 },
} as const;


interface Props {
  soap: SOAPNotes;
  updateSoap: (field: keyof SOAPNotes, value: string) => void;
  isDark: boolean;
}

export const SOAPNotesPanel: React.FC<Props> = ({ soap, updateSoap }) => {

  const SoapArea = ({ title, field, placeholder, lines = 3 }: { title: string, field: keyof SOAPNotes, placeholder: string, lines?: number }) => (
    <Box sx={{ mb: 3 }}>
      <Typography variant="caption" sx={{ fontWeight: 800, color: 'text.secondary', display: 'block', mb: 1, letterSpacing: 0.5 }}>
        {title.toUpperCase()}
      </Typography>
      <TextField
        fullWidth
        multiline
        rows={lines}
        placeholder={placeholder}
        value={soap[field]}
        onChange={(e) => updateSoap(field, e.target.value)}
        sx={inputSx}
      />
    </Box>
  );

  return (
    <Box sx={{ ...panelSx, height: '100%' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 3 }}>
        <Box sx={{
          p: 1,
          borderRadius: '6px',
          bgcolor: '#f8fafc',
          border: '1px solid #e2e8f0',
          color: 'primary.main',
          display: 'flex'
        }}>
          <EditNoteIcon />
        </Box>
        <Typography variant="h6" sx={{ fontWeight: 800, fontFamily: 'Outfit, sans-serif' }}>
          Clinical SOAP Notes
        </Typography>
      </Box>

      <Box sx={{ pl: 1 }}>
        <SoapArea 
          title="Chief Complaint" 
          field="chiefComplaint" 
          placeholder="What is the primary reason for the visit today?" 
          lines={2} 
        />
        <SoapArea 
          title="S - Subjective" 
          field="subjective" 
          placeholder="Patient's chief complaints, symptoms, and history of present illness..." 
          lines={4} 
        />
        <SoapArea 
          title="O - Objective" 
          field="objective" 
          placeholder="Physical examination findings, lab results, vitals observations..." 
          lines={3} 
        />
        <SoapArea 
          title="A - Assessment" 
          field="assessment" 
          placeholder="Medical diagnosis, differential diagnosis, condition status..." 
          lines={2} 
        />
        <SoapArea 
          title="P - Plan" 
          field="plan" 
          placeholder="Treatment plan, prescribed medications, follow-up schedule, referrals..." 
          lines={5} 
        />
      </Box>
    </Box>
  );
};
