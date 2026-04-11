import React, { createContext, useState, useMemo } from 'react';
import { ThemeProvider, createTheme, CssBaseline } from '@mui/material';
import type { PaletteMode } from '@mui/material';

export const ColorModeContext = createContext({ toggleColorMode: () => {} });

export const CustomThemeProvider = ({ children }: { children: React.ReactNode }) => {
  const [mode, setMode] = useState<PaletteMode>('dark');
  
  const colorMode = useMemo(
    () => ({
      toggleColorMode: () => {
        setMode((prevMode) => {
          const newMode = prevMode === 'light' ? 'dark' : 'light';
          if (newMode === 'light') {
            document.body.classList.add('light-mode');
          } else {
            document.body.classList.remove('light-mode');
          }
          return newMode;
        });
      },
    }),
    [],
  );

  const theme = useMemo(
    () =>
      createTheme({
        palette: {
          mode,
          primary: {
            main: '#3b82f6',
          },
          secondary: {
            main: '#8b5cf6',
          },
          background: {
            default: mode === 'dark' ? '#040914' : '#f8fafc',
            paper: mode === 'dark' ? 'rgba(12, 19, 45, 0.5)' : 'rgba(255, 255, 255, 0.8)',
          },
          text: {
            primary: mode === 'dark' ? '#ffffff' : '#0f172a',
            secondary: mode === 'dark' ? '#94a3b8' : '#475569',
          }
        },
        typography: {
          fontFamily: '"Inter", sans-serif',
          h1: { fontFamily: '"Outfit", sans-serif', fontWeight: 700 },
          h2: { fontFamily: '"Outfit", sans-serif', fontWeight: 700 },
          h3: { fontFamily: '"Outfit", sans-serif', fontWeight: 600 },
          h4: { fontFamily: '"Outfit", sans-serif', fontWeight: 600 },
          h5: { fontFamily: '"Outfit", sans-serif', fontWeight: 600 },
          h6: { fontFamily: '"Outfit", sans-serif', fontWeight: 600 },
          button: { fontFamily: '"Outfit", sans-serif', fontWeight: 500 },
        },
        components: {
          MuiPaper: {
            styleOverrides: {
              root: {
                backgroundImage: 'none',
                backdropFilter: 'blur(16px)',
                border: mode === 'dark' ? '1px solid rgba(255, 255, 255, 0.08)' : '1px solid rgba(0, 0, 0, 0.08)',
                boxShadow: mode === 'dark' ? '0 8px 32px 0 rgba(0, 0, 0, 0.37)' : '0 8px 32px 0 rgba(148, 163, 184, 0.15)',
                borderRadius: 16,
              }
            }
          },
          MuiButton: {
            styleOverrides: {
              root: {
                borderRadius: 8,
                textTransform: 'none',
                padding: '10px 24px',
              }
            }
          }
        }
      }),
    [mode],
  );

  return (
    <ColorModeContext.Provider value={colorMode}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        {children}
      </ThemeProvider>
    </ColorModeContext.Provider>
  );
};
