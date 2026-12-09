import React from 'react';
import { ThemeProvider, createTheme, CssBaseline } from '@mui/material';

/**
 * Light-only theme (spec §3). There is no dark mode and no mode toggle:
 * the site ships light-first, so the theme is a single fixed palette —
 * white #ffffff background, navy #0f172a text, GSY blue #3b82f6 as the
 * only accent. Surfaces are solid white with a 1px #e2e8f0 border, and
 * there is no translucency, colour wash, or shine.
 */
export const CustomThemeProvider = ({ children }: { children: React.ReactNode }) => {
  const theme = createTheme({
    palette: {
      mode: 'light',
      primary: {
        main: '#3b82f6',
      },
      secondary: {
        main: '#0f172a',
      },
      background: {
        default: '#ffffff',
        paper: '#ffffff',
      },
      text: {
        primary: '#0f172a',
        secondary: '#475569',
      },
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
            backgroundColor: '#ffffff',
            border: '1px solid #e2e8f0',
            boxShadow: 'none',
            borderRadius: 6,
          },
        },
      },
      MuiButton: {
        styleOverrides: {
          root: {
            borderRadius: 6,
            textTransform: 'none',
            padding: '10px 24px',
          },
        },
      },
    },
  });

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      {children}
    </ThemeProvider>
  );
};
