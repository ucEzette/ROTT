/**
 * ROTT - FFmpeg Composition Service
 * Main service class for video composition with beat synchronization
 */

import { FFmpegKit, FFmpegKitConfig, ReturnCode } from 'ffmpeg-kit-react-native';
import * as FileSystem from 'expo-file-system';

import type {
    BeatMap,
    VideoAsset,
    CompositionConfig,
    FFmpegResult,
    FFmpegError,
} from './types';
import {
    DEFAULT_PREVIEW_CONFIG,
    DEFAULT_EXPORT_CONFIG,
    FFmpegErrorCode,
} from './types';
import {
    FFmpegExecutionError,
    FFmpegCancelledError,
    OutputWriteError,
} from './errors';
import { validateCompositionInputs } from './validators';
import {
    generateFFmpegCommand,
    generatePreviewCommand,
    generateExportCommand,
    calculateTrimPoints,
} from './commandBuilder';

/**
 * FFmpeg Composition Service
 * Handles beat-synced video composition entirely on-device.
 */
export class FFmpegCompositionService {
    private currentSessionId: number | null = null;
    private readonly cacheDir: string;

    constructor() {
        this.cacheDir = `${FileSystem.cacheDirectory}rott-ffmpeg/`;
    }

    /**
     * Initialize the service and ensure cache directory exists.
     */
    async initialize(): Promise<void> {
        try {
            const dirInfo = await FileSystem.getInfoAsync(this.cacheDir);
            if (!dirInfo.exists) {
                await FileSystem.makeDirectoryAsync(this.cacheDir, { intermediates: true });
            }
        } catch (error) {
            throw new OutputWriteError(
                'Failed to create FFmpeg cache directory',
                this.cacheDir,
                error
            );
        }
    }

    /**
     * Generate and execute a preview composition (fast, lower quality).
     */
    async generatePreview(
        assets: VideoAsset[],
        beatMap: BeatMap,
        onProgress?: (progress: number) => void
    ): Promise<FFmpegResult> {
        const outputPath = `${this.cacheDir}preview_${Date.now()}.mp4`;

        return this.executeComposition(
            assets,
            beatMap,
            DEFAULT_PREVIEW_CONFIG,
            outputPath,
            onProgress
        );
    }

    /**
     * Generate and execute a final export (slower, higher quality).
     */
    async generateFinalExport(
        assets: VideoAsset[],
        beatMap: BeatMap,
        config?: Partial<CompositionConfig>,
        onProgress?: (progress: number) => void
    ): Promise<FFmpegResult> {
        const timestamp = Date.now();
        const outputPath = `${FileSystem.documentDirectory}rott_export_${timestamp}.mp4`;

        const finalConfig: CompositionConfig = {
            ...DEFAULT_EXPORT_CONFIG,
            ...config,
        };

        return this.executeComposition(
            assets,
            beatMap,
            finalConfig,
            outputPath,
            onProgress
        );
    }

    /**
     * Core composition execution with full error handling.
     */
    async executeComposition(
        assets: VideoAsset[],
        beatMap: BeatMap,
        config: CompositionConfig,
        outputPath: string,
        onProgress?: (progress: number) => void
    ): Promise<FFmpegResult> {
        const startTime = Date.now();

        try {
            // Validate all inputs
            validateCompositionInputs(assets, beatMap, config);

            // Generate the FFmpeg command
            const command = generateFFmpegCommand(assets, beatMap, config, outputPath);

            // Log command for debugging (in development)
            if (__DEV__) {
                console.log('[FFmpegCompositionService] Executing command:', command);
            }

            // Enable statistics callback for progress
            if (onProgress) {
                const totalDuration = beatMap.totalDuration * 1000; // Convert to milliseconds

                FFmpegKitConfig.enableStatisticsCallback((statistics) => {
                    const timeMs = statistics.getTime();
                    const progress = Math.min(timeMs / totalDuration, 1);
                    onProgress(progress);
                });
            }

            // Execute FFmpeg command
            const session = await FFmpegKit.execute(command);
            this.currentSessionId = session.getSessionId();

            const returnCode = await session.getReturnCode();
            const logs = await session.getAllLogsAsString();

            // Check for cancellation
            if (ReturnCode.isCancel(returnCode)) {
                throw new FFmpegCancelledError();
            }

            // Check for execution failure
            if (!ReturnCode.isSuccess(returnCode)) {
                throw new FFmpegExecutionError(
                    `FFmpeg execution failed with return code: ${returnCode}`,
                    returnCode?.getValue(),
                    logs
                );
            }

            // Verify output file was created
            const outputInfo = await FileSystem.getInfoAsync(outputPath);
            if (!outputInfo.exists) {
                throw new OutputWriteError(
                    'FFmpeg completed but output file was not created',
                    outputPath
                );
            }

            const processingTimeMs = Date.now() - startTime;

            return {
                success: true,
                outputUri: outputPath,
                processingTimeMs,
                returnCode: returnCode?.getValue(),
                logs: __DEV__ ? logs : undefined,
            };

        } catch (error) {
            const processingTimeMs = Date.now() - startTime;

            // Convert known errors to FFmpegError format
            if (error instanceof FFmpegExecutionError) {
                return {
                    success: false,
                    processingTimeMs,
                    error: {
                        code: FFmpegErrorCode.EXECUTION_FAILED,
                        message: error.message,
                        originalError: error,
                    },
                    returnCode: error.returnCode,
                    logs: error.logs,
                };
            }

            if (error instanceof FFmpegCancelledError) {
                return {
                    success: false,
                    processingTimeMs,
                    error: {
                        code: FFmpegErrorCode.CANCELLED,
                        message: error.message,
                    },
                };
            }

            if (error instanceof OutputWriteError) {
                return {
                    success: false,
                    processingTimeMs,
                    error: {
                        code: FFmpegErrorCode.OUTPUT_WRITE_FAILED,
                        message: error.message,
                        originalError: error,
                    },
                };
            }

            // Handle validation errors
            if ('code' in (error as any)) {
                const typedError = error as { code: FFmpegErrorCode; message: string };
                return {
                    success: false,
                    processingTimeMs,
                    error: {
                        code: typedError.code,
                        message: typedError.message,
                        originalError: error,
                    },
                };
            }

            // Unknown error
            return {
                success: false,
                processingTimeMs,
                error: {
                    code: FFmpegErrorCode.UNKNOWN,
                    message: error instanceof Error ? error.message : 'Unknown error occurred',
                    originalError: error,
                },
            };
        } finally {
            this.currentSessionId = null;

            // Disable statistics callback
            if (onProgress) {
                FFmpegKitConfig.enableStatisticsCallback(() => { });
            }
        }
    }

    /**
     * Cancel the current running composition.
     */
    async cancelCurrentOperation(): Promise<void> {
        if (this.currentSessionId !== null) {
            await FFmpegKit.cancel(this.currentSessionId);
        }
    }

    /**
     * Cancel all running FFmpeg sessions.
     */
    async cancelAll(): Promise<void> {
        await FFmpegKit.cancel();
    }

    /**
     * Get the generated FFmpeg command without executing it.
     * Useful for debugging and previewing the command.
     */
    getCommand(
        assets: VideoAsset[],
        beatMap: BeatMap,
        config: CompositionConfig,
        outputPath: string
    ): string {
        validateCompositionInputs(assets, beatMap, config);
        return generateFFmpegCommand(assets, beatMap, config, outputPath);
    }

    /**
     * Get the preview command without executing it.
     */
    getPreviewCommand(
        assets: VideoAsset[],
        beatMap: BeatMap,
        outputPath: string
    ): string {
        return generatePreviewCommand(assets, beatMap, outputPath);
    }

    /**
     * Get the export command without executing it.
     */
    getExportCommand(
        assets: VideoAsset[],
        beatMap: BeatMap,
        config: Partial<CompositionConfig>,
        outputPath: string
    ): string {
        return generateExportCommand(assets, beatMap, config, outputPath);
    }

    /**
     * Calculate how clips will be segmented for the given inputs.
     * Useful for UI preview before actual processing.
     */
    calculateSegments(assets: VideoAsset[], beatMap: BeatMap) {
        return calculateTrimPoints(assets, beatMap.beatTimestamps);
    }

    /**
     * Clear the FFmpeg cache directory.
     */
    async clearCache(): Promise<void> {
        try {
            const dirInfo = await FileSystem.getInfoAsync(this.cacheDir);
            if (dirInfo.exists) {
                await FileSystem.deleteAsync(this.cacheDir, { idempotent: true });
                await FileSystem.makeDirectoryAsync(this.cacheDir, { intermediates: true });
            }
        } catch (error) {
            console.warn('[FFmpegCompositionService] Failed to clear cache:', error);
        }
    }

    /**
     * Get the size of the cache directory in bytes.
     */
    async getCacheSize(): Promise<number> {
        try {
            const dirInfo = await FileSystem.getInfoAsync(this.cacheDir);
            if (!dirInfo.exists) {
                return 0;
            }

            const files = await FileSystem.readDirectoryAsync(this.cacheDir);
            let totalSize = 0;

            for (const file of files) {
                const fileInfo = await FileSystem.getInfoAsync(`${this.cacheDir}${file}`);
                if (fileInfo.exists && 'size' in fileInfo) {
                    totalSize += fileInfo.size ?? 0;
                }
            }

            return totalSize;
        } catch (error) {
            console.warn('[FFmpegCompositionService] Failed to get cache size:', error);
            return 0;
        }
    }
}

// Export singleton instance for convenience
export const ffmpegService = new FFmpegCompositionService();
