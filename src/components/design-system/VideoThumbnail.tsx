/**
 * ROTT - Video Thumbnail Component
 * Grid-ready video preview with score indicator
 */

import React from 'react';
import { View, Image, StyleSheet, Pressable } from 'react-native';
import Animated, {
    useSharedValue,
    useAnimatedStyle,
    withSpring,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';

import { Text } from './Text';
import { colors, borderRadius, spacing, animation } from './tokens';

interface VideoThumbnailProps {
    uri: string;
    duration: number;
    score?: number;
    selected?: boolean;
    onPress?: () => void;
    onLongPress?: () => void;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function VideoThumbnail({
    uri,
    duration,
    score,
    selected = false,
    onPress,
    onLongPress,
}: VideoThumbnailProps) {
    const scale = useSharedValue(1);

    const animatedStyle = useAnimatedStyle(() => ({
        transform: [{ scale: scale.value }],
    }));

    const handlePressIn = () => {
        scale.value = withSpring(0.95, animation.spring.stiff);
    };

    const handlePressOut = () => {
        scale.value = withSpring(1, animation.spring.default);
    };

    const handlePress = () => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onPress?.();
    };

    const handleLongPress = () => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
        onLongPress?.();
    };

    const formatDuration = (seconds: number): string => {
        const mins = Math.floor(seconds / 60);
        const secs = Math.floor(seconds % 60);
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    };

    return (
        <AnimatedPressable
            onPress={handlePress}
            onLongPress={handleLongPress}
            onPressIn={handlePressIn}
            onPressOut={handlePressOut}
            style={[styles.container, animatedStyle]}
        >
            <Image
                source={{ uri }}
                style={styles.image}
                resizeMode="cover"
            />

            {/* Overlay gradient */}
            <View style={styles.overlay} />

            {/* Duration badge */}
            <View style={styles.durationBadge}>
                <Text variant="caption" mono>
                    {formatDuration(duration)}
                </Text>
            </View>

            {/* Score indicator */}
            {score !== undefined && (
                <View style={styles.scoreBadge}>
                    <Text variant="label" color="background">
                        {Math.round(score * 100)}
                    </Text>
                </View>
            )}

            {/* Selection indicator */}
            {selected && (
                <View style={styles.selectedOverlay}>
                    <View style={styles.checkmark}>
                        <Text variant="body" color="background">✓</Text>
                    </View>
                </View>
            )}
        </AnimatedPressable>
    );
}

/**
 * Grid layout for video thumbnails
 */
export function VideoThumbnailGrid({
    children,
}: {
    children: React.ReactNode;
}) {
    return <View style={styles.grid}>{children}</View>;
}

const styles = StyleSheet.create({
    container: {
        aspectRatio: 9 / 16,
        borderRadius: borderRadius.md,
        overflow: 'hidden',
        backgroundColor: colors.surface,
    },
    image: {
        ...StyleSheet.absoluteFillObject,
    },
    overlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0,0,0,0.2)',
    },
    durationBadge: {
        position: 'absolute',
        bottom: spacing[2],
        right: spacing[2],
        backgroundColor: colors.overlay,
        paddingHorizontal: spacing[2],
        paddingVertical: spacing[1],
        borderRadius: borderRadius.sm,
    },
    scoreBadge: {
        position: 'absolute',
        top: spacing[2],
        left: spacing[2],
        backgroundColor: colors.accent,
        paddingHorizontal: spacing[2],
        paddingVertical: spacing[1],
        borderRadius: borderRadius.sm,
        minWidth: 32,
        alignItems: 'center',
    },
    selectedOverlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0, 255, 136, 0.3)',
        alignItems: 'center',
        justifyContent: 'center',
    },
    checkmark: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: colors.accent,
        alignItems: 'center',
        justifyContent: 'center',
    },
    grid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: spacing[2],
        padding: spacing[4],
    },
});

export default VideoThumbnail;
