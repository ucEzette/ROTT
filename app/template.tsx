/**
 * ROTT - Template Selection Screen
 * Choose beat template for video composition
 */

import React, { useState } from 'react';
import { View, StyleSheet, FlatList } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
    Text,
    Button,
    TemplateCard,
    SkeletonList,
    colors,
    spacing,
} from '@/components/design-system';
import { useTrendingTemplates, type BeatTemplate } from '@/data/supabase';

export default function TemplateScreen() {
    const insets = useSafeAreaInsets();
    const [selectedTemplate, setSelectedTemplate] = useState<BeatTemplate | null>(null);
    const [playingId, setPlayingId] = useState<string | null>(null);

    const { data: templates, isLoading } = useTrendingTemplates(20);

    const handleTemplatePress = (template: BeatTemplate) => {
        if (playingId === template.id) {
            setPlayingId(null);
        } else {
            setPlayingId(template.id);
        }
        setSelectedTemplate(template);
    };

    const handleNext = () => {
        if (selectedTemplate) {
            // Navigate to preview with selected template
            router.push({
                pathname: '/preview',
                params: { templateId: selectedTemplate.id },
            });
        }
    };

    const handleBack = () => {
        router.back();
    };

    const renderTemplate = ({ item }: { item: BeatTemplate }) => (
        <View style={styles.cardWrapper}>
            <TemplateCard
                template={item}
                isPlaying={playingId === item.id}
                onPress={() => handleTemplatePress(item)}
            />
            {selectedTemplate?.id === item.id && (
                <View style={styles.selectedIndicator} />
            )}
        </View>
    );

    return (
        <View style={[styles.container, { paddingTop: insets.top }]}>
            {/* Header */}
            <View style={styles.header}>
                <Button variant="ghost" size="sm" onPress={handleBack}>
                    ← BACK
                </Button>
                <Text variant="label" uppercase color="textSecondary">
                    CHOOSE BEAT
                </Text>
                <View style={styles.headerSpacer} />
            </View>

            {/* Subtitle */}
            <View style={styles.subtitle}>
                <Text variant="h2" uppercase>
                    Trending
                </Text>
                <Text variant="body" color="textSecondary">
                    Tap to preview, select to continue
                </Text>
            </View>

            {/* Template List */}
            {isLoading ? (
                <SkeletonList count={5} />
            ) : templates && templates.length > 0 ? (
                <FlatList
                    data={templates}
                    renderItem={renderTemplate}
                    keyExtractor={(item) => item.id}
                    contentContainerStyle={styles.list}
                    showsVerticalScrollIndicator={false}
                />
            ) : (
                <View style={styles.empty}>
                    <Text variant="h3" color="textMuted">
                        No templates available
                    </Text>
                    <Text variant="body" color="textMuted">
                        Check your connection or try again later
                    </Text>
                </View>
            )}

            {/* Footer CTA */}
            <View style={[styles.footer, { paddingBottom: insets.bottom + spacing[4] }]}>
                <Button
                    onPress={handleNext}
                    disabled={!selectedTemplate}
                    fullWidth
                >
                    {selectedTemplate ? `USE "${selectedTemplate.name.toUpperCase()}"` : 'SELECT A BEAT'}
                </Button>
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
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: spacing[4],
        paddingVertical: spacing[3],
        borderBottomWidth: 1,
        borderBottomColor: colors.surfaceElevated,
    },
    headerSpacer: {
        width: 80,
    },
    subtitle: {
        paddingHorizontal: spacing[4],
        paddingTop: spacing[6],
        paddingBottom: spacing[4],
    },
    list: {
        padding: spacing[4],
        gap: spacing[3],
    },
    cardWrapper: {
        position: 'relative',
        marginBottom: spacing[3],
    },
    selectedIndicator: {
        position: 'absolute',
        left: -4,
        top: 0,
        bottom: 0,
        width: 4,
        backgroundColor: colors.accent,
        borderRadius: 2,
    },
    empty: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        padding: spacing[8],
    },
    footer: {
        paddingHorizontal: spacing[4],
        paddingTop: spacing[4],
        borderTopWidth: 1,
        borderTopColor: colors.surfaceElevated,
    },
});
