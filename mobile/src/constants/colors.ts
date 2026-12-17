export const colors = {
  // Crisp Enterprise Cafeteria Design System
  primary: {
    DEFAULT: '#0F766E',      // Deep Teal-700
    light: '#0D9488',        // Teal-600
    dark: '#115E59',         // Teal-800
    foreground: '#FFFFFF',   // Text on primary
  },
  primaryLight: '#F0FDFA',   // Teal-50 soft tint
  primaryBorder: '#99F6E4',  // Teal-200 border

  accent: {
    DEFAULT: '#EA580C',      // Warm Orange-600 for live prep/urgency
    light: '#FB923C',
    bg: '#FFF7ED',
    border: '#FED7AA',
    foreground: '#FFFFFF',
  },

  secondary: {
    DEFAULT: '#334155',      // Slate-700
    light: '#64748B',        // Slate-500
    dark: '#0F172A',         // Slate-900
    foreground: '#FFFFFF',
  },

  success: {
    DEFAULT: '#16A34A',      // Green-600
    light: '#22C55E',        // Green-500
    dark: '#15803D',         // Green-700
    foreground: '#FFFFFF',
    bg: '#F0FDF4',           // Green-50
    bgMedium: '#DCFCE7',     // Green-100
    border: '#86EFAC',       // Green-300
  },

  warning: {
    DEFAULT: '#D97706',      // Amber-600
    light: '#F59E0B',        // Amber-500
    dark: '#B45309',         // Amber-700
    foreground: '#FFFFFF',
    bg: '#FFFBEB',           // Amber-50
    bgMedium: '#FEF3C7',     // Amber-100
    border: '#FDE68A',       // Amber-200
  },

  error: {
    DEFAULT: '#DC2626',      // Red-600
    light: '#EF4444',        // Red-500
    dark: '#B91C1C',         // Red-700
    foreground: '#FFFFFF',
    bg: '#FEF2F2',           // Red-50
    bgMedium: '#FEE2E2',     // Red-100
    border: '#FECACA',       // Red-200
  },

  info: {
    DEFAULT: '#0284C7',      // Sky-600
    light: '#0EA5E9',        // Sky-500
    dark: '#0369A1',         // Sky-700
    foreground: '#FFFFFF',
    bg: '#F0F9FF',           // Sky-50
    bgMedium: '#E0F2FE',     // Sky-100
    border: '#BAE6FD',       // Sky-200
  },

  // Light color aliases for backward compatibility
  successLight: '#22C55E',
  infoLight: '#0EA5E9',
  warningLight: '#F59E0B',
  errorLight: '#EF4444',

  text: {
    primary: '#0F172A',      // Slate-900
    secondary: '#475569',    // Slate-600
    tertiary: '#64748B',     // Slate-500
    muted: '#94A3B8',        // Slate-400
    disabled: '#CBD5E1',     // Slate-300
    inverse: '#FFFFFF',
    link: '#0F766E',
    onPrimary: '#FFFFFF',
  },

  background: {
    primary: '#F8FAFC',      // Slate-50 canvas
    secondary: '#F1F5F9',    // Slate-100
    tertiary: '#E2E8F0',     // Slate-200
    inverse: '#0F172A',      // Slate-900
  },

  border: {
    subtle: '#E2E8F0',       // Slate-200
    default: '#E2E8F0',      // Slate-200
    strong: '#CBD5E1',       // Slate-300
    focus: '#0F766E',        // Teal-700
  },

  surface: {
    DEFAULT: '#FFFFFF',
    elevated: '#FFFFFF',
    sunken: '#F1F5F9',
    overlay: 'rgba(15, 23, 42, 0.52)',
    overlayDark: 'rgba(15, 23, 42, 0.72)',
  },
  surfaceVariant: '#F1F5F9',

  diet: {
    veg: '#16A34A',
    nonveg: '#DC2626',
    vegan: '#0284C7',
    gf: '#D97706',
  },

  status: {
    pending: '#D97706',
    confirmed: '#0284C7',
    preparing: '#7C3AED',
    ready: '#16A34A',
    completed: '#475569',
    cancelled: '#DC2626',
  },

  role: {
    superadmin: {
      bg: '#F3E8FF',
      border: '#C084FC',
      text: '#7E22CE',
    },
  },

  gray: {
    50: '#F8FAFC',
    100: '#F1F5F9',
    200: '#E2E8F0',
    300: '#CBD5E1',
    400: '#94A3B8',
    500: '#64748B',
    600: '#475569',
    700: '#334155',
    800: '#1E293B',
    900: '#0F172A',
    950: '#020617',
  },

  shadow: {
    color: '#0F172A',
    offset: { width: 0, height: 2 },
    opacity: 0.06,
    radius: 8,
    elevation: 2,
  },
} as const;

export type ColorKey = keyof typeof colors;

export const gradients = {
  primary: ['#0F766E', '#115E59'] as const,
  subtle: ['#FFFFFF', '#F8FAFC'] as const,
  hero: ['#0F766E', '#0D9488'] as const,
};

export const shadows = {
  xs: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 2,
    elevation: 1,
  },
  sm: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  md: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.07,
    shadowRadius: 10,
    elevation: 3,
  },
  lg: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.1,
    shadowRadius: 16,
    elevation: 6,
  },
  xl: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.12,
    shadowRadius: 24,
    elevation: 10,
  },
  focus: {
    shadowColor: '#0F766E',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
};

export const radius = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 14,
  xl: 16,
  '2xl': 20,
  full: 9999,
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 20,
  xl: 24,
  '2xl': 32,
  '3xl': 48,
};

export const typography = {
  sans: 'PlusJakartaSans_400Regular',
  mono: 'monospace',

  sansRegular: 'PlusJakartaSans_400Regular',
  sansMedium: 'PlusJakartaSans_500Medium',
  sansSemiBold: 'PlusJakartaSans_600SemiBold',
  sansBold: 'PlusJakartaSans_700Bold',

  regular: '400' as const,
  medium: '500' as const,
  semibold: '600' as const,
  bold: '700' as const,

  xs: 12,
  sm: 14,
  md: 16,
  lg: 18,
  xl: 20,
  '2xl': 24,
  '3xl': 28,
  '4xl': 34,

  tight: 1.25,
  normal: 1.5,
  relaxed: 1.75,

  tightTracking: -0.3,
  normalTracking: 0,
  wideTracking: 0.3,
};
