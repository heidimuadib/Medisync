import React, { useState } from 'react';
import { Box, Container, Typography, Link, Stack } from '@mui/material';
import { Navbar } from '../components/Navbar';
import { LegalModal, type LegalDocType } from '../components/LegalModal';

interface GlobalLayoutProps {
  children: React.ReactNode;
  onLoginClick?: () => void;
  onRegisterClick?: () => void;
}

export const GlobalLayout: React.FC<GlobalLayoutProps> = ({ children, onLoginClick, onRegisterClick }) => {
  const [legalModalOpen, setLegalModalOpen] = useState(false);
  const [activeLegalDoc, setActiveLegalDoc] = useState<LegalDocType>(null);

  const openLegalModal = (docType: LegalDocType) => {
    setActiveLegalDoc(docType);
    setLegalModalOpen(true);
  };

  return (
    <Box sx={{ 
      minHeight: '100vh', 
      display: 'flex', 
      flexDirection: 'column',
      bgcolor: '#040914' // Matching --bg-primary
    }}>
      <Navbar onLoginClick={onLoginClick} onRegisterClick={onRegisterClick} />
      
      <Box component="main" sx={{ flex: 1, pt: 0 }}>
        {children}
      </Box>
      
      <Box component="footer" sx={{
        mt: 10,
        pt: 8,
        pb: 5,
        bgcolor: 'rgba(12, 19, 45, 0.5)', // --bg-glass-card
        backdropFilter: 'blur(16px)',
        borderTop: '1px solid rgba(255, 255, 255, 0.08)',
        borderRadius: '32px 32px 0 0',
        boxShadow: '0 8px 32px 0 rgba(0, 0, 0, 0.37)'
      }}>
        <Container maxWidth="xl">
          <Stack 
            direction={{ xs: 'column', md: 'row' }} 
            spacing={5}
            sx={{ 
              justifyContent: 'space-between',
              alignItems: 'flex-start'
            }}
          >
            {/* Footer Brand */}
            <Box sx={{ maxWidth: 300 }}>
              <Stack direction="row" spacing={2} sx={{ alignItems: 'center', mb: 2 }}>
                <Box 
                  component="img" 
                  src="/gsypharma_logo.png" 
                  alt="GSY Pharma Logo" 
                  sx={{ width: 40, height: 40, borderRadius: 2, objectFit: 'contain' }} 
                />
                <Box>
                  <Typography variant="h6" sx={{ 
                    color: 'white', 
                    fontWeight: 700,
                    textShadow: '0 0 20px rgba(59, 130, 246, 0.5)' // glow-text
                  }}>
                    GSY Pharma
                  </Typography>
                </Box>
              </Stack>
              <Typography variant="body2" sx={{ color: '#94a3b8', lineHeight: 1.6 }}>
                Premier healthcare technology provider committed to modernizing clinic management and elevating patient care through secure, innovative digital solutions.
              </Typography>
            </Box>

            {/* Footer Links */}
            <Box>
              <Typography variant="subtitle1" sx={{ color: 'white', fontWeight: 600, mb: 2.5 }}>
                Portals
              </Typography>
              <Stack spacing={1.5}>
                {[
                  { label: 'Patient Login', action: onLoginClick },
                  { label: 'Doctor Portal', action: onLoginClick },
                  { label: 'Staff Dashboard', action: onLoginClick }
                ].map((item) => (
                  <Link
                    key={item.label}
                    component="button"
                    variant="body2"
                    onClick={() => item.action?.()}
                    sx={{ 
                      color: '#94a3b8', 
                      textAlign: 'left',
                      textDecoration: 'none',
                      transition: 'all 0.2s',
                      '&:hover': { color: '#3b82f6' }
                    }}
                  >
                    {item.label}
                  </Link>
                ))}
              </Stack>
            </Box>

            {/* Footer Links - Additional (Optional) */}
            <Box>
              <Typography variant="subtitle1" sx={{ color: 'white', fontWeight: 600, mb: 2.5 }}>
                Legal
              </Typography>
              <Stack spacing={1.5}>
                {['Privacy Policy', 'Terms of Service', 'Cookie Policy'].map((label) => (
                  <Link
                    key={label}
                    component="button"
                    variant="body2"
                    onClick={() => openLegalModal(label as LegalDocType)}
                    sx={{ 
                      color: '#94a3b8', 
                      textAlign: 'left',
                      textDecoration: 'none',
                      transition: 'all 0.2s',
                      '&:hover': { color: '#3b82f6' }
                    }}
                  >
                    {label}
                  </Link>
                ))}
              </Stack>
            </Box>
          </Stack>

          {/* Copyright */}
          <Box sx={{ mt: 8, pt: 3, borderTop: '1px solid rgba(255, 255, 255, 0.05)', textAlign: 'center' }}>
            <Typography variant="caption" sx={{ color: '#64748b' }}>
              © {new Date().getFullYear()} GSY Pharma. All rights reserved.
            </Typography>
          </Box>
        </Container>
      </Box>

      <LegalModal 
        open={legalModalOpen} 
        docType={activeLegalDoc} 
        onClose={() => setLegalModalOpen(false)} 
      />
    </Box>
  );
};
