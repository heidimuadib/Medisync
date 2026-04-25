import React from 'react';
import { Dialog, DialogTitle, DialogContent, DialogActions, Button, Typography, Box, IconButton } from '@mui/material';
import { X } from 'lucide-react';

export type LegalDocType = 'Privacy Policy' | 'Terms of Service' | 'Cookie Policy' | null;

interface LegalModalProps {
  open: boolean;
  docType: LegalDocType;
  onClose: () => void;
}

export const LegalModal: React.FC<LegalModalProps> = ({ open, docType, onClose }) => {
  const renderContent = () => {
    switch (docType) {
      case 'Privacy Policy':
        return (
          <>
            <Typography variant="h6" sx={{ color: 'white', mb: 1, fontWeight: 700 }}>1. Information We Collect</Typography>
            <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.7)', mb: 3, lineHeight: 1.7 }}>
              We collect information you provide directly to us when you create an account, update your profile, use our interactive features, or communicate with us. This includes basic identification, contact details, and sensitive health information necessary for clinic management.
            </Typography>
            
            <Typography variant="h6" sx={{ color: 'white', mb: 1, fontWeight: 700 }}>2. How We Use Your Information</Typography>
            <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.7)', mb: 3, lineHeight: 1.7 }}>
              Your data is strictly used to facilitate healthcare services, manage clinic queues, process appointments, and ensure secure communication between you and medical professionals. We do not sell your personal data to third parties.
            </Typography>
            
            <Typography variant="h6" sx={{ color: 'white', mb: 1, fontWeight: 700 }}>3. Data Security</Typography>
            <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.7)', mb: 3, lineHeight: 1.7 }}>
              GSY Pharma employs enterprise-grade, end-to-end encryption. Your medical records and private communications are protected using industry-standard protocols, ensuring compliance with global healthcare privacy standards.
            </Typography>
          </>
        );
      case 'Terms of Service':
        return (
          <>
            <Typography variant="h6" sx={{ color: 'white', mb: 1, fontWeight: 700 }}>1. Acceptance of Terms</Typography>
            <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.7)', mb: 3, lineHeight: 1.7 }}>
              By accessing or using GSY Pharma, you agree to be bound by these terms. If you disagree with any part of the terms, you do not have permission to access the service.
            </Typography>
            
            <Typography variant="h6" sx={{ color: 'white', mb: 1, fontWeight: 700 }}>2. User Responsibilities</Typography>
            <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.7)', mb: 3, lineHeight: 1.7 }}>
              You are responsible for safeguarding the password that you use to access the service and for any activities or actions under your password. You must provide accurate and complete information when creating an account.
            </Typography>
            
            <Typography variant="h6" sx={{ color: 'white', mb: 1, fontWeight: 700 }}>3. Limitation of Liability</Typography>
            <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.7)', mb: 3, lineHeight: 1.7 }}>
              GSY Pharma is a technology platform that facilitates clinic management. We do not provide direct medical advice. In no event shall GSY Pharma be liable for any indirect, incidental, special, consequential, or punitive damages resulting from your use of the platform.
            </Typography>
          </>
        );
      case 'Cookie Policy':
        return (
          <>
            <Typography variant="h6" sx={{ color: 'white', mb: 1, fontWeight: 700 }}>1. What Are Cookies</Typography>
            <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.7)', mb: 3, lineHeight: 1.7 }}>
              Cookies are small pieces of text sent to your web browser by a website you visit. They help the website remember information about your visit, which makes it easier to visit the site again and makes the site more useful to you.
            </Typography>
            
            <Typography variant="h6" sx={{ color: 'white', mb: 1, fontWeight: 700 }}>2. How We Use Cookies</Typography>
            <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.7)', mb: 3, lineHeight: 1.7 }}>
              We use essential cookies to authenticate users, prevent fraudulent use of user accounts, and maintain your session while you navigate the platform. We do not use third-party tracking or advertising cookies.
            </Typography>
            
            <Typography variant="h6" sx={{ color: 'white', mb: 1, fontWeight: 700 }}>3. Your Choices</Typography>
            <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.7)', mb: 3, lineHeight: 1.7 }}>
              If you prefer to avoid the use of cookies on the platform, you must disable the use of cookies in your browser. Please note that doing so may prevent you from using essential features of GSY Pharma.
            </Typography>
          </>
        );
      default:
        return null;
    }
  };

  return (
    <Dialog 
      open={open} 
      onClose={onClose} 
      maxWidth="md" 
      fullWidth 
      slotProps={{
        paper: {
          sx: { 
            bgcolor: '#0f172a', 
            color: 'white', 
            borderRadius: 4, 
            backgroundImage: 'none',
            border: '1px solid rgba(255,255,255,0.1)'
          } 
        }
      }}
    >
      <DialogTitle component="div" sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(255,255,255,0.1)', pb: 2, pt: 3, px: 4 }}>
        <Typography variant="h5" fontWeight={800}>{docType}</Typography>
        <IconButton onClick={onClose} sx={{ color: 'rgba(255,255,255,0.5)', '&:hover': { color: 'white' } }}>
          <X size={24} />
        </IconButton>
      </DialogTitle>
      <DialogContent sx={{ mt: 3, px: 4, '&::-webkit-scrollbar': { width: '8px' }, '&::-webkit-scrollbar-thumb': { backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: '4px' } }}>
        <Box sx={{ color: 'rgba(255,255,255,0.8)' }}>
          {renderContent()}
          <Typography variant="body2" sx={{ mt: 5, pt: 3, borderTop: '1px solid rgba(255,255,255,0.1)', color: 'rgba(255,255,255,0.4)' }}>
            Last updated: {new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
          </Typography>
        </Box>
      </DialogContent>
      <DialogActions sx={{ borderTop: '1px solid rgba(255,255,255,0.1)', p: 3, px: 4 }}>
        <Button 
          onClick={onClose} 
          variant="contained" 
          sx={{ 
            bgcolor: '#3b82f6', 
            '&:hover': { bgcolor: '#2563eb' }, 
            borderRadius: 2, 
            textTransform: 'none', 
            px: 4,
            fontWeight: 600
          }}
        >
          I Understand
        </Button>
      </DialogActions>
    </Dialog>
  );
};
