/**
 * ROTT - Create Screen
 * Video creation flow - select media, choose template, preview
 */

import React, { useState, useCallback } from 'react';
import { View, StyleSheet, FlatList, Dimensions } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
    Text,
    Button,
    VideoThumbnail,
    SkeletonList,
    colors,
    spacing,
} from '@/components/design-system';
import { mediaCurationService, type ScoredAsset } from '@/core/curation';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const COLUMN_COUNT = 3;
const GAP = spacing[2];
const ITEM_WIDTH = (SCREEN_WIDTH - spacing[4] * 2 - GAP * (COLUMN_COUNT - 1)) / COLUMN_COUNT;

type Step = 'select' | 'template' | 'preview';

export default function CreateScreen() {
    const insets = useSafeAreaInsets();
    const [step, setStep] = useState<Step>('select');
    const [assets, setAssets] = useState<ScoredAsset[]>([]);
    const [selectedAssets, setSelectedAssets] = useState<Set<string>>(new Set());
    const [isLoading, setIsLoading] = useState(true);
    const [progress, setProgress] = useState(0);

    // Load curated assets on mount
    React.useEffect(() => {
        loadAssets();
    }, []);

    const loadAssets = async () => {
        setIsLoading(true);
        try {
            const hasPermission = await mediaCurationService.requestPermissions();
            if (!hasPermission) {
                // TODO: Show permission denied UI
                return;
            }

            const result = await mediaCurationService.curateAssets(50, (p) => {
                setProgress(p.progress);
            });
            setAssets(result.assets);
        } catch (error) {
            console.error('Failed to load assets:', error);
        } finally {
            setIsLoading(false);
        }
    };

    const toggleAssetSelection = useCallback((assetId: string) => {
        setSelectedAssets((prev) => {
            const next = new Set(prev);
            if (next.has(assetId)) {
                next.delete(assetId);
            } else {
                if (next.size < 15) { // Max 15 clips
                    next.add(assetId);
                }
            }
            return next;
        });
    }, []);

    const handleNext = () => {
        if (step === 'select') {
            router.push('/template');
        }
    };

    const handleBack = () => {
        router.back();
    };

    const renderAsset = ({ item }: { item: ScoredAsset }) => (
        <View style={styles.thumbnailWrapper}>
            <VideoThumbnail
                uri={item.asset.uri}
                duration={item.asset.duration}
                score={item.score}
                selected={selectedAssets.has(item.asset.id)}
                onPress={() => toggleAssetSelection(item.asset.id)}
            />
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
                    SELECT CLIPS
                </Text>
                <View style={styles.headerSpacer} />
            </View>

            {/* Counter */}
            <View style={styles.counter}>
                <Text variant="h3">
                    <Text variant="h3" color="accent">{selectedAssets.size}</Text>
                    <Text variant="h3" color="textMuted">/15</Text>
                </Text>
                <Text variant="caption" color="textMuted">
                    clips selected
                </Text>
            </View>

            {/* Asset Grid */}
            {isLoading ? (
                <View style={styles.loading}>
                    <Text variant="body" color="textSecondary">
                        Curating your best clips... {Math.round(progress * 100)}%
                    </Text>
                    <SkeletonList count={3} />
                </View>
            ) : (
                <FlatList
                    data={assets}
                    renderItem={renderAsset}
                    keyExtractor={(item) => item.asset.id}
                    numColumns={COLUMN_COUNT}
                    contentContainerStyle={styles.grid}
                    columnWrapperStyle={styles.row}
                    showsVerticalScrollIndicator={false}
                />
            )}

            {/* Footer CTA */}
            <View style={[styles.footer, { paddingBottom: insets.bottom + spacing[4] }]}>
                <Button
                    onPress={handleNext}
                    disabled={selectedAssets.size === 0}
                    fullWidth
                >
                    {`CHOOSE BEAT (${selectedAssets.size})`}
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
    counter: {
        alignItems: 'center',
        paddingVertical: spacing[4],
    },
    loading: {
        flex: 1,
        alignItems: 'center',
        paddingTop: spacing[8],
    },
    grid: {
        padding: spacing[4],
    },
    row: {
        justifyContent: 'space-between',
        marginBottom: GAP,
    },
    thumbnailWrapper: {
        width: ITEM_WIDTH,
    },
    footer: {
        paddingHorizontal: spacing[4],
        paddingTop: spacing[4],
        borderTopWidth: 1,
        borderTopColor: colors.surfaceElevated,
    },
});
