/**
 * ROTT - Preview Screen
 * Preview and export final video composition
 */

import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ActivityIndicator } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
    Text,
    Button,
    colors,
    spacing,
} from '@/components/design-system';
import { TrashEffect } from '@/core/shaders';
import { triggerBeatHaptic, beatHapticScheduler } from '@/utils/haptics';
import { useBeatTemplate, templateToBeatMap } from '@/data/supabase';

type ExportState = 'idle' | 'processing' | 'complete' | 'error';

export default function PreviewScreen() {
    const insets = useSafeAreaInsets();
    const { templateId } = useLocalSearchParams<{ templateId: string }>();

    const [exportState, setExportState] = useState<ExportState>('idle');
    const [progress, setProgress] = useState(0);
    const [effectsEnabled, setEffectsEnabled] = useState(true);

    const { data: template, isLoading } = useBeatTemplate(templateId);

    // Start beat haptics when template loads
    useEffect(() => {
        if (template) {
            const beatMap = templateToBeatMap(template);
            beatHapticScheduler.scheduleBeats(beatMap.beatTimestamps);

            return () => {
                beatHapticScheduler.stop();
            };
        }
    }, [template]);

    const handleExport = async () => {
        setExportState('processing');
        setProgress(0);

        // Simulate export progress (replace with actual FFmpeg execution)
        const interval = setInterval(() => {
            setProgress((prev) => {
                if (prev >= 1) {
                    clearInterval(interval);
                    setExportState('complete');
                    triggerBeatHaptic('heavy');
                    return 1;
                }
                return prev + 0.1;
            });
        }, 500);
    };

    const handleShare = () => {
        // TODO: Implement share sheet
    };

    const handleBack = () => {
        beatHapticScheduler.stop();
        router.back();
    };

    const handleDone = () => {
        router.replace('/');
    };

    if (isLoading) {
        return (
            <View style={[styles.container, styles.centered]}>
                <ActivityIndicator color={colors.accent} size="large" />
            </View>
        );
    }

    return (
        <View style={[styles.container, { paddingTop: insets.top }]}>
            {/* Header */}
            <View style={styles.header}>
                <Button variant="ghost" size="sm" onPress={handleBack}>
                    ← BACK
                </Button>
                <Text variant="label" uppercase color="textSecondary">
                    PREVIEW
                </Text>
                <Button
                    variant="ghost"
                    size="sm"
                    onPress={() => setEffectsEnabled(!effectsEnabled)}
                >
                    {effectsEnabled ? 'FX ON' : 'FX OFF'}
                </Button>
            </View>

            {/* Video Preview Area with Trash Effect */}
            <View style={styles.previewArea}>
                <TrashEffect enabled={effectsEnabled} grainIntensity={0.2}>
                    <View style={styles.previewPlaceholder}>
                        <Text variant="h2" color="textMuted">
                            PREVIEW
                        </Text>
                        {template && (
                            <Text variant="caption" color="textSecondary" style={styles.templateName}>
                                ♪ {template.name}
                            </Text>
                        )}
                    </View>
                </TrashEffect>
            </View>

            {/* Export Progress */}
            {exportState === 'processing' && (
                <View style={styles.progressSection}>
                    <View style={styles.progressBar}>
                        <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
                    </View>
                    <Text variant="caption" color="accent">
                        Exporting... {Math.round(progress * 100)}%
                    </Text>
                </View>
            )}

            {/* Footer */}
            <View style={[styles.footer, { paddingBottom: insets.bottom + spacing[4] }]}>
                {exportState === 'complete' ? (
                    <>
                        <Button onPress={handleShare} variant="secondary" fullWidth>
                            SHARE
                        </Button>
                        <View style={styles.footerGap} />
                        <Button onPress={handleDone} fullWidth>
                            DONE
                        </Button>
                    </>
                ) : (
                    <Button
                        onPress={handleExport}
                        disabled={exportState === 'processing'}
                        loading={exportState === 'processing'}
                        fullWidth
                    >
                        EXPORT VIDEO
                    </Button>
                )}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.background,
    },
    centered: {
        justifyContent: 'center',
        alignItems: 'center',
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
    previewArea: {
        flex: 1,
        margin: spacing[4],
        borderRadius: 8,
        overflow: 'hidden',
    },
    previewPlaceholder: {
        flex: 1,
        backgroundColor: colors.surface,
        alignItems: 'center',
        justifyContent: 'center',
    },
    templateName: {
        marginTop: spacing[2],
    },
    progressSection: {
        paddingHorizontal: spacing[4],
        paddingBottom: spacing[4],
        alignItems: 'center',
        gap: spacing[2],
    },
    progressBar: {
        width: '100%',
        height: 4,
        backgroundColor: colors.surfaceElevated,
        borderRadius: 2,
        overflow: 'hidden',
    },
    progressFill: {
        height: '100%',
        backgroundColor: colors.accent,
    },
    footer: {
        paddingHorizontal: spacing[4],
        paddingTop: spacing[4],
        borderTopWidth: 1,
        borderTopColor: colors.surfaceElevated,
    },
    footerGap: {
        height: spacing[3],
    },
});
