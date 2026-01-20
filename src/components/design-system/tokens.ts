/**
 * ROTT - Design Tokens
 * Brutalist design system foundation
 */

/**
 * Color palette - Dark mode with stark contrasts
 */
export const colors = {
    // Core
    background: '#000000',
    surface: '#0A0A0A',
    surfaceElevated: '#141414',

    // Text
    textPrimary: '#FFFFFF',
    textSecondary: '#9CA3AF',
    textMuted: '#4B5563',

    // Accent - Electric/Neon
    accent: '#00FF88',
    accentDim: '#00CC6A',
    accentMuted: '#00994F',

    // Danger/Warning
    error: '#FF4444',
    warning: '#FFAA00',
    success: '#00FF88',

    // Glitch/Effect colors
    glitchRed: '#FF0040',
    glitchCyan: '#00FFFF',
    glitchMagenta: '#FF00FF',

    // Overlay
    overlay: 'rgba(0, 0, 0, 0.8)',
    overlayLight: 'rgba(255, 255, 255, 0.05)',
} as const;

/**
 * Typography - Brutalist, bold, uppercase-heavy
 */
export const typography = {
    // Font families (use system fonts, can swap for custom later)
    fontFamily: {
        display: 'System', // Replace with 'Outfit' or 'Space Grotesk' via expo-font
        body: 'System',
        mono: 'Courier',
    },

    // Font sizes
    fontSize: {
        xs: 10,
        sm: 12,
        base: 14,
        md: 16,
        lg: 20,
        xl: 24,
        '2xl': 32,
        '3xl': 40,
        '4xl': 48,
        display: 64,
    },

    // Font weights
    fontWeight: {
        normal: '400' as const,
        medium: '500' as const,
        semibold: '600' as const,
        bold: '700' as const,
        black: '900' as const,
    },

    // Letter spacing (brutalist = wide)
    letterSpacing: {
        tight: -0.5,
        normal: 0,
        wide: 1,
        wider: 2,
        widest: 4,
        display: 8,
    },

    // Line heights
    lineHeight: {
        tight: 1.1,
        normal: 1.4,
        relaxed: 1.6,
    },
} as const;

/**
 * Spacing - 4px base grid
 */
export const spacing = {
    0: 0,
    1: 4,
    2: 8,
    3: 12,
    4: 16,
    5: 20,
    6: 24,
    8: 32,
    10: 40,
    12: 48,
    16: 64,
    20: 80,
    24: 96,
} as const;

/**
 * Border radius - Minimal for brutalism
 */
export const borderRadius = {
    none: 0,
    sm: 2,
    md: 4,
    lg: 8,
    xl: 12,
    full: 9999,
} as const;

/**
 * Shadows - Stark, hard shadows
 */
export const shadows = {
    none: {
        shadowColor: 'transparent',
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0,
        shadowRadius: 0,
        elevation: 0,
    },
    hard: {
        shadowColor: colors.accent,
        shadowOffset: { width: 4, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 0,
        elevation: 4,
    },
    glow: {
        shadowColor: colors.accent,
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: 0.5,
        shadowRadius: 16,
        elevation: 8,
    },
} as const;

/**
 * Animation timings
 */
export const animation = {
    duration: {
        instant: 100,
        fast: 200,
        normal: 300,
        slow: 500,
    },
    spring: {
        default: {
            damping: 15,
            stiffness: 150,
        },
        bouncy: {
            damping: 10,
            stiffness: 200,
        },
        stiff: {
            damping: 20,
            stiffness: 300,
        },
    },
} as const;

/**
 * Z-index layers
 */
export const zIndex = {
    base: 0,
    above: 10,
    modal: 100,
    overlay: 200,
    toast: 300,
} as const;

/**
 * Screen breakpoints
 */
export const breakpoints = {
    sm: 375,
    md: 428,
    lg: 768,
} as const;

/**
 * Combined theme export
 */
export const theme = {
    colors,
    typography,
    spacing,
    borderRadius,
    shadows,
    animation,
    zIndex,
    breakpoints,
} as const;

export type Theme = typeof theme;
export type Colors = typeof colors;
export type Typography = typeof typography;
