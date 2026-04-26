import { createTheme } from '@mui/material/styles'

const shape = { borderRadius: 12 }

export const darkTheme = createTheme({
  palette: {
    mode: 'dark',
    primary: { main: '#2dd4bf', dark: '#14b8a6', light: '#5eead4' },
    secondary: { main: '#a78bfa', dark: '#8b5cf6', light: '#c4b5fd' },
    background: {
      default: '#0c1017',
      paper: '#151b24',
    },
    divider: 'rgba(255,255,255,0.08)',
  },
  shape,
  typography: {
    fontFamily: 'inherit',
    h5: { fontWeight: 700, letterSpacing: '-0.02em' },
    subtitle2: { fontWeight: 600 },
  },
  components: {
    MuiPaper: {
      styleOverrides: {
        root: {
          backgroundImage: 'none',
        },
      },
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
    },
  },
})

export const lightTheme = createTheme({
  palette: {
    mode: 'light',
    primary: { main: '#0f766e', dark: '#0d9488', light: '#14b8a6' },
    secondary: { main: '#6d28d9', dark: '#5b21b6', light: '#7c3aed' },
    background: {
      default: '#f1f5f9',
      paper: '#ffffff',
    },
    divider: 'rgba(15, 23, 42, 0.08)',
  },
  shape,
  typography: {
    fontFamily: 'inherit',
    h5: { fontWeight: 700, letterSpacing: '-0.02em' },
    subtitle2: { fontWeight: 600 },
  },
  components: {
    MuiPaper: {
      styleOverrides: {
        root: {
          backgroundImage: 'none',
        },
      },
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
    },
  },
})
