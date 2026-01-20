/**
 * ROTT - Text Component
 * Brutalist typography with uppercase emphasis
 */

import React from 'react';
import { Text as RNText, TextStyle, StyleSheet } from 'react-native';
import { colors, typography } from './tokens';

interface TextProps {
    children: React.ReactNode;
    variant?: 'display' | 'h1' | 'h2' | 'h3' | 'body' | 'caption' | 'label';
    color?: keyof typeof colors | string;
    uppercase?: boolean;
    mono?: boolean;
    style?: TextStyle;
    numberOfLines?: number;
}

const variantStyles: Record<NonNullable<TextProps['variant']>, TextStyle> = {
    display: {
        fontSize: typography.fontSize.display,
        fontWeight: typography.fontWeight.black,
        letterSpacing: typography.letterSpacing.display,
        lineHeight: typography.fontSize.display * typography.lineHeight.tight,
    },
    h1: {
        fontSize: typography.fontSize['3xl'],
        fontWeight: typography.fontWeight.bold,
        letterSpacing: typography.letterSpacing.wider,
        lineHeight: typography.fontSize['3xl'] * typography.lineHeight.tight,
    },
    h2: {
        fontSize: typography.fontSize['2xl'],
        fontWeight: typography.fontWeight.bold,
        letterSpacing: typography.letterSpacing.wide,
        lineHeight: typography.fontSize['2xl'] * typography.lineHeight.tight,
    },
    h3: {
        fontSize: typography.fontSize.xl,
        fontWeight: typography.fontWeight.semibold,
        letterSpacing: typography.letterSpacing.wide,
        lineHeight: typography.fontSize.xl * typography.lineHeight.normal,
    },
    body: {
        fontSize: typography.fontSize.base,
        fontWeight: typography.fontWeight.normal,
        letterSpacing: typography.letterSpacing.normal,
        lineHeight: typography.fontSize.base * typography.lineHeight.relaxed,
    },
    caption: {
        fontSize: typography.fontSize.sm,
        fontWeight: typography.fontWeight.normal,
        letterSpacing: typography.letterSpacing.wide,
        lineHeight: typography.fontSize.sm * typography.lineHeight.normal,
    },
    label: {
        fontSize: typography.fontSize.xs,
        fontWeight: typography.fontWeight.bold,
        letterSpacing: typography.letterSpacing.widest,
        lineHeight: typography.fontSize.xs * typography.lineHeight.normal,
    },
};

export function Text({
    children,
    variant = 'body',
    color = 'textPrimary',
    uppercase = false,
    mono = false,
    style,
    numberOfLines,
}: TextProps) {
    const textColor = color in colors
        ? colors[color as keyof typeof colors]
        : color;

    const composedStyle: TextStyle = {
        ...variantStyles[variant],
        color: textColor,
        fontFamily: mono ? typography.fontFamily.mono : typography.fontFamily.body,
        textTransform: uppercase ? 'uppercase' : 'none',
        ...style,
    };

    return (
        <RNText style={composedStyle} numberOfLines={numberOfLines}>
            {children}
        </RNText>
    );
}

/**
 * Glitch text effect (static version)
 */
export function GlitchText({
    children,
    variant = 'h1',
    ...props
}: TextProps) {
    return (
        <Text variant={variant} uppercase {...props}>
            {children}
        </Text>
    );
}

export default Text;
