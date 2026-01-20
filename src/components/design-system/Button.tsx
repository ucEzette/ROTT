/**
 * ROTT - Button Component
 * Brutalist buttons with hard shadows and stark styling
 */

import React from 'react';
import {
    Pressable,
    StyleSheet,
    ViewStyle,
    ActivityIndicator,
} from 'react-native';
import Animated, {
    useSharedValue,
    useAnimatedStyle,
    withSpring,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';

import { Text } from './Text';
import { colors, spacing, borderRadius, animation } from './tokens';

interface ButtonProps {
    children: string;
    onPress: () => void;
    variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
    size?: 'sm' | 'md' | 'lg';
    disabled?: boolean;
    loading?: boolean;
    fullWidth?: boolean;
    style?: ViewStyle;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function Button({
    children,
    onPress,
    variant = 'primary',
    size = 'md',
    disabled = false,
    loading = false,
    fullWidth = false,
    style,
}: ButtonProps) {
    const scale = useSharedValue(1);
    const offsetX = useSharedValue(0);
    const offsetY = useSharedValue(0);

    const animatedStyle = useAnimatedStyle(() => ({
        transform: [
            { scale: scale.value },
            { translateX: offsetX.value },
            { translateY: offsetY.value },
        ],
    }));

    const handlePressIn = () => {
        scale.value = withSpring(0.98, animation.spring.stiff);
        offsetX.value = withSpring(2, animation.spring.stiff);
        offsetY.value = withSpring(2, animation.spring.stiff);
    };

    const handlePressOut = () => {
        scale.value = withSpring(1, animation.spring.default);
        offsetX.value = withSpring(0, animation.spring.default);
        offsetY.value = withSpring(0, animation.spring.default);
    };

    const handlePress = () => {
        if (!disabled && !loading) {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            onPress();
        }
    };

    const sizeStyles = getSizeStyles(size);
    const variantStyles = getVariantStyles(variant, disabled);

    return (
        <AnimatedPressable
            onPress={handlePress}
            onPressIn={handlePressIn}
            onPressOut={handlePressOut}
            disabled={disabled || loading}
            style={[
                styles.base,
                sizeStyles,
                variantStyles.container,
                fullWidth && styles.fullWidth,
                animatedStyle,
                style,
            ]}
        >
            {loading ? (
                <ActivityIndicator color={variantStyles.textColor} size="small" />
            ) : (
                <Text
                    variant="label"
                    uppercase
                    color={variantStyles.textColor}
                >
                    {children}
                </Text>
            )}
        </AnimatedPressable>
    );
}

function getSizeStyles(size: ButtonProps['size']): ViewStyle {
    switch (size) {
        case 'sm':
            return {
                paddingVertical: spacing[2],
                paddingHorizontal: spacing[4],
                minHeight: 36,
            };
        case 'lg':
            return {
                paddingVertical: spacing[4],
                paddingHorizontal: spacing[8],
                minHeight: 56,
            };
        case 'md':
        default:
            return {
                paddingVertical: spacing[3],
                paddingHorizontal: spacing[6],
                minHeight: 48,
            };
    }
}

function getVariantStyles(
    variant: ButtonProps['variant'],
    disabled: boolean
): { container: ViewStyle; textColor: string } {
    if (disabled) {
        return {
            container: {
                backgroundColor: colors.surfaceElevated,
                borderColor: colors.textMuted,
            },
            textColor: colors.textMuted,
        };
    }

    switch (variant) {
        case 'secondary':
            return {
                container: {
                    backgroundColor: 'transparent',
                    borderColor: colors.accent,
                    borderWidth: 2,
                },
                textColor: colors.accent,
            };
        case 'ghost':
            return {
                container: {
                    backgroundColor: 'transparent',
                    borderColor: 'transparent',
                },
                textColor: colors.textSecondary,
            };
        case 'danger':
            return {
                container: {
                    backgroundColor: colors.error,
                    borderColor: colors.error,
                },
                textColor: colors.background,
            };
        case 'primary':
        default:
            return {
                container: {
                    backgroundColor: colors.accent,
                    borderColor: colors.accent,
                },
                textColor: colors.background,
            };
    }
}

const styles = StyleSheet.create({
    base: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: borderRadius.sm,
        borderWidth: 2,
    },
    fullWidth: {
        width: '100%',
    },
});

export default Button;
