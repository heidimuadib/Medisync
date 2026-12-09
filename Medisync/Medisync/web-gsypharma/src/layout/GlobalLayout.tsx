import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Box, Container, Typography, Link, Stack } from '@mui/material';
import { Navbar } from '../components/Navbar';
import { LegalModal, type LegalDocType } from '../components/LegalModal';

interface GlobalLayoutProps {
  children: React.ReactNode;
  onLoginClick?: () => void;
  onRegisterClick?: () => void;
}

export const GlobalLayout: React.FC<GlobalLayoutProps> = ({ children, onLoginClick, onRegisterClick }) => {
  const navigate = useNavigate();
  const [legalModalOpen, setLegalModalOpen] = useState(false);
  const [activeLegalDoc, setActiveLegalDoc] = useState<LegalDocType>(null);

  const openLegalModal = (docType: LegalDocType) => {
    setActiveLegalDoc(docType);
    setLegalModalOpen(true);
  };

  // The app has one sign-in page (/login); the role a user lands on is
  // decided after sign-in. The footer therefore sends each portal to its
  // own login entry: patient uses the patient login, doctor and staff go
  // to /login with the portal named, so the three links are distinct and
  // the auth screens (Phase 3) can use the portal parameter.
  const portalLinks = [
    { label: 'Patient Login', action: () => { if (onLoginClick) onLoginClick(); else navigate('/login'); } },
    { label: 'Doctor Portal', action: () => navigate('/login?portal=doctor') },
    { label: 'Staff Dashboard', action: () => navigate('/login?portal=staff') },
  ];

  return (
    <Box sx={{
      minHeight: '100vh',
      display: 'flex',
      flexDirection: 'column',
      bgcolor: '#ffffff'
    }}>
      <Navbar onLoginClick={onLoginClick} onRegisterClick={onRegisterClick} />

      <Box component="main" sx={{ flex: 1, pt: 0 }}>
        {children}
      </Box>

      <Box component="footer" sx={{
        mt: 10,
        pt: 8,
        pb: 5,
        bgcolor: '#ffffff',
        borderTop: '1px solid #e2e8f0',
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
                  sx={{ width: 40, height: 40, borderRadius: 1.5, objectFit: 'contain' }}
                />
                <Box>
                  <Typography variant="h6" sx={{
                    color: '#0f172a',
                    fontWeight: 700,
                  }}>
                    GSY Pharma
                  </Typography>
                </Box>
              </Stack>
              <Typography variant="body2" sx={{ color: '#475569', lineHeight: 1.6 }}>
                GSY Pharma is the clinic&apos;s patient portal: check the live queue, book a visit, find your doctor, and message the clinic.
              </Typography>
            </Box>

            {/* Footer Links */}
            <Box>
              <Typography variant="subtitle1" sx={{ color: '#0f172a', fontWeight: 600, mb: 2.5 }}>
                Portals
              </Typography>
              <Stack spacing={1.5}>
                {portalLinks.map((item) => (
                  <Link
                    key={item.label}
                    component="button"
                    variant="body2"
                    onClick={() => item.action()}
                    sx={{
                      color: '#475569',
                      textAlign: 'left',
                      textDecoration: 'none',
                      transition: 'color 0.2s',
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
              <Typography variant="subtitle1" sx={{ color: '#0f172a', fontWeight: 600, mb: 2.5 }}>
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
                      color: '#475569',
                      textAlign: 'left',
                      textDecoration: 'none',
                      transition: 'color 0.2s',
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
          <Box sx={{ mt: 8, pt: 3, borderTop: '1px solid #e2e8f0', textAlign: 'center' }}>
            <Typography variant="caption" sx={{ color: '#475569' }}>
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
