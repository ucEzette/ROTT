/**
 * ROTT - Template Card Component
 * Beat template selection card with audio preview indicator
 */

import React from 'react';
import { View, Image, StyleSheet, Pressable } from 'react-native';
import Animated, {
    useSharedValue,
    useAnimatedStyle,
    withSpring,
    withRepeat,
    withSequence,
    withTiming,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';

import { Text } from './Text';
import { colors, borderRadius, spacing, animation } from './tokens';
import type { BeatTemplate } from '@/data/supabase/types';

interface TemplateCardProps {
    template: BeatTemplate;
    isPlaying?: boolean;
    onPress?: () => void;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export function TemplateCard({
    template,
    isPlaying = false,
    onPress,
}: TemplateCardProps) {
    const scale = useSharedValue(1);
    const pulseScale = useSharedValue(1);

    // Pulse animation when playing
    React.useEffect(() => {
        if (isPlaying) {
            pulseScale.value = withRepeat(
                withSequence(
                    withTiming(1.02, { duration: 300 }),
                    withTiming(1, { duration: 300 })
                ),
                -1,
                true
            );
        } else {
            pulseScale.value = withSpring(1);
        }
    }, [isPlaying, pulseScale]);

    const animatedStyle = useAnimatedStyle(() => ({
        transform: [
            { scale: scale.value * pulseScale.value },
        ],
    }));

    const handlePressIn = () => {
        scale.value = withSpring(0.97, animation.spring.stiff);
    };

    const handlePressOut = () => {
        scale.value = withSpring(1, animation.spring.default);
    };

    const handlePress = () => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        onPress?.();
    };

    const formatDuration = (seconds: number): string => {
        const mins = Math.floor(seconds / 60);
        const secs = Math.floor(seconds % 60);
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    };

    return (
        <AnimatedPressable
            onPress={handlePress}
            onPressIn={handlePressIn}
            onPressOut={handlePressOut}
            style={[
                styles.container,
                isPlaying && styles.containerPlaying,
                animatedStyle,
            ]}
        >
            {/* Thumbnail */}
            {template.thumbnail_url ? (
                <Image
                    source={{ uri: template.thumbnail_url }}
                    style={styles.thumbnail}
                    resizeMode="cover"
                />
            ) : (
                <View style={[styles.thumbnail, styles.placeholderThumbnail]}>
                    <Text variant="h2" color="textMuted">♪</Text>
                </View>
            )}

            {/* Content */}
            <View style={styles.content}>
                <View style={styles.header}>
                    <Text variant="h3" numberOfLines={1} style={styles.title}>
                        {template.name}
                    </Text>
                    {template.is_premium && (
                        <View style={styles.premiumBadge}>
                            <Text variant="label" color="background">PRO</Text>
                        </View>
                    )}
                </View>

                <View style={styles.meta}>
                    <Text variant="caption" color="textSecondary">
                        {formatDuration(template.total_duration)}
                    </Text>
                    <Text variant="caption" color="textMuted"> • </Text>
                    <Text variant="caption" color="textSecondary">
                        {template.beat_timestamps.length} beats
                    </Text>
                </View>

                {/* Beat visualization dots */}
                <View style={styles.beatDots}>
                    {template.beat_timestamps.slice(0, 8).map((_, i) => (
                        <View
                            key={i}
                            style={[
                                styles.beatDot,
                                isPlaying && i % 2 === 0 && styles.beatDotActive,
                            ]}
                        />
                    ))}
                    {template.beat_timestamps.length > 8 && (
                        <Text variant="caption" color="textMuted">
                            +{template.beat_timestamps.length - 8}
                        </Text>
                    )}
                </View>
            </View>

            {/* Playing indicator */}
            {isPlaying && (
                <View style={styles.playingIndicator}>
                    <BarsAnimation />
                </View>
            )}
        </AnimatedPressable>
    );
}

/**
 * Animated audio bars
 */
function BarsAnimation() {
    const bar1Height = useSharedValue(8);
    const bar2Height = useSharedValue(12);
    const bar3Height = useSharedValue(6);

    React.useEffect(() => {
        bar1Height.value = withRepeat(
            withSequence(
                withTiming(16, { duration: 200 }),
                withTiming(6, { duration: 200 })
            ),
            -1,
            true
        );
        bar2Height.value = withRepeat(
            withSequence(
                withTiming(8, { duration: 150 }),
                withTiming(18, { duration: 150 })
            ),
            -1,
            true
        );
        bar3Height.value = withRepeat(
            withSequence(
                withTiming(14, { duration: 180 }),
                withTiming(4, { duration: 180 })
            ),
            -1,
            true
        );
    }, [bar1Height, bar2Height, bar3Height]);

    const bar1Style = useAnimatedStyle(() => ({ height: bar1Height.value }));
    const bar2Style = useAnimatedStyle(() => ({ height: bar2Height.value }));
    const bar3Style = useAnimatedStyle(() => ({ height: bar3Height.value }));

    return (
        <View style={styles.bars}>
            <Animated.View style={[styles.bar, bar1Style]} />
            <Animated.View style={[styles.bar, bar2Style]} />
            <Animated.View style={[styles.bar, bar3Style]} />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        backgroundColor: colors.surface,
        borderRadius: borderRadius.md,
        overflow: 'hidden',
        borderWidth: 1,
        borderColor: 'transparent',
    },
    containerPlaying: {
        borderColor: colors.accent,
    },
    thumbnail: {
        width: 80,
        height: 80,
    },
    placeholderThumbnail: {
        backgroundColor: colors.surfaceElevated,
        alignItems: 'center',
        justifyContent: 'center',
    },
    content: {
        flex: 1,
        padding: spacing[3],
        justifyContent: 'center',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing[2],
    },
    title: {
        flex: 1,
    },
    premiumBadge: {
        backgroundColor: colors.accent,
        paddingHorizontal: spacing[2],
        paddingVertical: spacing[1],
        borderRadius: borderRadius.sm,
    },
    meta: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: spacing[1],
    },
    beatDots: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        marginTop: spacing[2],
    },
    beatDot: {
        width: 6,
        height: 6,
        borderRadius: 3,
        backgroundColor: colors.textMuted,
    },
    beatDotActive: {
        backgroundColor: colors.accent,
    },
    playingIndicator: {
        width: 40,
        alignItems: 'center',
        justifyContent: 'center',
    },
    bars: {
        flexDirection: 'row',
        alignItems: 'flex-end',
        gap: 3,
        height: 20,
    },
    bar: {
        width: 4,
        backgroundColor: colors.accent,
        borderRadius: 2,
    },
});

export default TemplateCard;
