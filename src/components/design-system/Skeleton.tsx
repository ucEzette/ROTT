/**
 * ROTT - Skeleton Loader
 * Glitch-style shimmer effect instead of boring spinners
 */

import React, { useEffect } from 'react';
import { View, StyleSheet, ViewStyle, DimensionValue } from 'react-native';
import Animated, {
    useSharedValue,
    useAnimatedStyle,
    withRepeat,
    withTiming,
    withSequence,
    Easing,
} from 'react-native-reanimated';

import { colors, borderRadius } from './tokens';

interface SkeletonProps {
    width?: DimensionValue;
    height?: number;
    borderRadius?: keyof typeof borderRadius;
    style?: ViewStyle;
}

export function Skeleton({
    width = '100%',
    height = 20,
    borderRadius: br = 'sm',
    style,
}: SkeletonProps) {
    const glitchOffset = useSharedValue(0);
    const opacity = useSharedValue(0.3);

    useEffect(() => {
        // Glitch offset animation
        glitchOffset.value = withRepeat(
            withSequence(
                withTiming(3, { duration: 50, easing: Easing.linear }),
                withTiming(-2, { duration: 50, easing: Easing.linear }),
                withTiming(0, { duration: 100, easing: Easing.linear }),
                withTiming(0, { duration: 800, easing: Easing.linear }),
            ),
            -1,
            false
        );

        // Shimmer opacity
        opacity.value = withRepeat(
            withSequence(
                withTiming(0.5, { duration: 500, easing: Easing.inOut(Easing.ease) }),
                withTiming(0.2, { duration: 500, easing: Easing.inOut(Easing.ease) }),
            ),
            -1,
            true
        );
    }, [glitchOffset, opacity]);

    const animatedStyle = useAnimatedStyle(() => ({
        opacity: opacity.value,
        transform: [{ translateX: glitchOffset.value }],
    }));

    const glitchLayerStyle = useAnimatedStyle(() => ({
        transform: [{ translateX: -glitchOffset.value * 2 }],
    }));

    return (
        <View style={[styles.container, { width, height, borderRadius: borderRadius[br] }, style]}>
            <Animated.View style={[styles.base, animatedStyle]} />
            <Animated.View style={[styles.glitchLayer, styles.glitchRed, glitchLayerStyle]} />
            <Animated.View style={[styles.glitchLayer, styles.glitchCyan, animatedStyle]} />
        </View>
    );
}

/**
 * Skeleton card for video thumbnails
 */
export function SkeletonCard({ style }: { style?: ViewStyle }) {
    return (
        <View style={[styles.card, style]}>
            <Skeleton height={200} borderRadius="md" />
            <View style={styles.cardContent}>
                <Skeleton height={16} width="70%" style={styles.cardTitle} />
                <Skeleton height={12} width="40%" />
            </View>
        </View>
    );
}

/**
 * Skeleton list for loading states
 */
export function SkeletonList({ count = 3 }: { count?: number }) {
    return (
        <View style={styles.list}>
            {Array.from({ length: count }).map((_, i) => (
                <SkeletonCard key={i} style={i > 0 ? styles.listItem : undefined} />
            ))}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        overflow: 'hidden',
        position: 'relative',
    },
    base: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: colors.surfaceElevated,
    },
    glitchLayer: {
        ...StyleSheet.absoluteFillObject,
        opacity: 0.3,
    },
    glitchRed: {
        backgroundColor: colors.glitchRed,
        left: 2,
    },
    glitchCyan: {
        backgroundColor: colors.glitchCyan,
        left: -2,
    },
    card: {
        backgroundColor: colors.surface,
        borderRadius: borderRadius.md,
        overflow: 'hidden',
    },
    cardContent: {
        padding: 12,
    },
    cardTitle: {
        marginBottom: 8,
    },
    list: {
        padding: 16,
    },
    listItem: {
        marginTop: 16,
    },
});

export default Skeleton;
