/**
 * ROTT - Home Screen
 * Main landing with CTA to create video
 */

import React from 'react';
import { View, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text, Button, colors, spacing } from '@/components/design-system';

export default function HomeScreen() {
    const insets = useSafeAreaInsets();

    const handleCreate = () => {
        router.push('/create');
    };

    return (
        <View style={[styles.container, { paddingTop: insets.top }]}>
            {/* Header */}
            <View style={styles.header}>
                <Text variant="display" uppercase>
                    ROTT
                </Text>
                <Text variant="caption" color="textMuted" uppercase>
                    Return On Time & Trash
                </Text>
            </View>

            {/* Hero */}
            <View style={styles.hero}>
                <Text variant="h1" uppercase style={styles.heroText}>
                    Turn Your
                </Text>
                <Text variant="h1" color="accent" uppercase style={styles.heroText}>
                    Camera Roll
                </Text>
                <Text variant="h1" uppercase style={styles.heroText}>
                    Into Art
                </Text>
            </View>

            {/* Description */}
            <View style={styles.description}>
                <Text variant="body" color="textSecondary" style={styles.descriptionText}>
                    Beat-synced video montages created on your device.
                    Your memories never leave your phone.
                </Text>
            </View>

            {/* CTA */}
            <View style={[styles.cta, { paddingBottom: insets.bottom + spacing[6] }]}>
                <Button
                    onPress={handleCreate}
                    size="lg"
                    fullWidth
                >
                    CREATE NOW
                </Button>

                <Text variant="caption" color="textMuted" style={styles.privacy}>
                    🔒 100% on-device processing • Zero uploads
                </Text>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.background,
    },
    header: {
        alignItems: 'center',
        paddingTop: spacing[8],
        paddingBottom: spacing[4],
    },
    hero: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: spacing[6],
    },
    heroText: {
        textAlign: 'center',
        lineHeight: 48,
    },
    description: {
        paddingHorizontal: spacing[8],
        paddingBottom: spacing[8],
    },
    descriptionText: {
        textAlign: 'center',
    },
    cta: {
        paddingHorizontal: spacing[6],
    },
    privacy: {
        textAlign: 'center',
        marginTop: spacing[4],
    },
});
