/**
 * ROTT - Input Validation Utilities
 * Validates video assets, beat maps, and composition configurations
 */

import type { BeatMap, VideoAsset, CompositionConfig } from './types';
import { InvalidAssetError, InvalidBeatMapError, CompositionConfigError } from './errors';

/**
 * Validates an array of video assets.
 * @throws InvalidAssetError if any asset is invalid
 */
export function validateVideoAssets(assets: VideoAsset[]): void {
    if (!assets || assets.length === 0) {
        throw new InvalidAssetError('At least one video asset is required');
    }

    if (assets.length > 50) {
        throw new InvalidAssetError('Maximum of 50 video assets allowed per composition');
    }

    assets.forEach((asset, index) => {
        // Validate URI
        if (!asset.uri || typeof asset.uri !== 'string') {
            throw new InvalidAssetError(
                `Asset at index ${index} has invalid URI`,
                index,
                asset.uri
            );
        }

        // Check URI format (must be file:// or content:// for local assets)
        const validUriPattern = /^(file:\/\/|content:\/\/|ph:\/\/)/i;
        if (!validUriPattern.test(asset.uri)) {
            throw new InvalidAssetError(
                `Asset at index ${index} has unsupported URI scheme. Expected file://, content://, or ph://`,
                index,
                asset.uri
            );
        }

        // Validate duration
        if (typeof asset.duration !== 'number' || asset.duration <= 0) {
            throw new InvalidAssetError(
                `Asset at index ${index} has invalid duration: ${asset.duration}`,
                index,
                asset.uri
            );
        }

        if (asset.duration > 300) {
            throw new InvalidAssetError(
                `Asset at index ${index} exceeds maximum duration of 5 minutes`,
                index,
                asset.uri
            );
        }

        // Validate trim points if provided
        if (asset.trimStart !== undefined) {
            if (typeof asset.trimStart !== 'number' || asset.trimStart < 0) {
                throw new InvalidAssetError(
                    `Asset at index ${index} has invalid trimStart: ${asset.trimStart}`,
                    index,
                    asset.uri
                );
            }
            if (asset.trimStart >= asset.duration) {
                throw new InvalidAssetError(
                    `Asset at index ${index} trimStart (${asset.trimStart}) must be less than duration (${asset.duration})`,
                    index,
                    asset.uri
                );
            }
        }

        if (asset.trimEnd !== undefined) {
            if (typeof asset.trimEnd !== 'number' || asset.trimEnd <= 0) {
                throw new InvalidAssetError(
                    `Asset at index ${index} has invalid trimEnd: ${asset.trimEnd}`,
                    index,
                    asset.uri
                );
            }
            if (asset.trimEnd > asset.duration) {
                throw new InvalidAssetError(
                    `Asset at index ${index} trimEnd (${asset.trimEnd}) exceeds duration (${asset.duration})`,
                    index,
                    asset.uri
                );
            }
            if (asset.trimStart !== undefined && asset.trimEnd <= asset.trimStart) {
                throw new InvalidAssetError(
                    `Asset at index ${index} trimEnd (${asset.trimEnd}) must be greater than trimStart (${asset.trimStart})`,
                    index,
                    asset.uri
                );
            }
        }
    });
}

/**
 * Validates a beat map template.
 * @throws InvalidBeatMapError if the beat map is malformed
 */
export function validateBeatMap(beatMap: BeatMap): void {
    if (!beatMap) {
        throw new InvalidBeatMapError('Beat map is required');
    }

    // Validate template ID
    if (!beatMap.templateId || typeof beatMap.templateId !== 'string') {
        throw new InvalidBeatMapError(
            'Beat map must have a valid templateId',
            beatMap.templateId
        );
    }

    // Validate audio URL
    if (!beatMap.audioUrl || typeof beatMap.audioUrl !== 'string') {
        throw new InvalidBeatMapError(
            'Beat map must have a valid audioUrl',
            beatMap.templateId
        );
    }

    const validAudioUrlPattern = /^(https?:\/\/|file:\/\/)/i;
    if (!validAudioUrlPattern.test(beatMap.audioUrl)) {
        throw new InvalidBeatMapError(
            `Beat map audioUrl has unsupported scheme. Expected http://, https://, or file://`,
            beatMap.templateId
        );
    }

    // Validate total duration
    if (typeof beatMap.totalDuration !== 'number' || beatMap.totalDuration <= 0) {
        throw new InvalidBeatMapError(
            `Beat map has invalid totalDuration: ${beatMap.totalDuration}`,
            beatMap.templateId
        );
    }

    if (beatMap.totalDuration > 180) {
        throw new InvalidBeatMapError(
            'Beat map totalDuration exceeds maximum of 3 minutes',
            beatMap.templateId
        );
    }

    // Validate beat timestamps
    if (!Array.isArray(beatMap.beatTimestamps)) {
        throw new InvalidBeatMapError(
            'Beat map beatTimestamps must be an array',
            beatMap.templateId
        );
    }

    if (beatMap.beatTimestamps.length === 0) {
        throw new InvalidBeatMapError(
            'Beat map must have at least one beat timestamp',
            beatMap.templateId
        );
    }

    if (beatMap.beatTimestamps.length > 100) {
        throw new InvalidBeatMapError(
            'Beat map exceeds maximum of 100 beat timestamps',
            beatMap.templateId
        );
    }

    // Validate each timestamp
    beatMap.beatTimestamps.forEach((timestamp, index) => {
        if (typeof timestamp !== 'number' || timestamp < 0) {
            throw new InvalidBeatMapError(
                `Beat timestamp at index ${index} is invalid: ${timestamp}`,
                beatMap.templateId
            );
        }
        if (timestamp > beatMap.totalDuration) {
            throw new InvalidBeatMapError(
                `Beat timestamp at index ${index} (${timestamp}s) exceeds totalDuration (${beatMap.totalDuration}s)`,
                beatMap.templateId
            );
        }
    });

    // Ensure timestamps are sorted
    const sortedTimestamps = [...beatMap.beatTimestamps].sort((a, b) => a - b);
    const isSorted = beatMap.beatTimestamps.every(
        (val, i) => val === sortedTimestamps[i]
    );
    if (!isSorted) {
        throw new InvalidBeatMapError(
            'Beat timestamps must be in ascending order',
            beatMap.templateId
        );
    }
}

/**
 * Validates composition configuration.
 * @throws CompositionConfigError if configuration is invalid
 */
export function validateCompositionConfig(config: CompositionConfig): void {
    if (!config) {
        throw new CompositionConfigError('Composition config is required');
    }

    // Validate preset
    const validPresets = [
        'ultrafast', 'superfast', 'veryfast', 'faster', 'fast',
        'medium', 'slow', 'slower', 'veryslow'
    ];
    if (!validPresets.includes(config.preset)) {
        throw new CompositionConfigError(
            `Invalid preset: ${config.preset}. Must be one of: ${validPresets.join(', ')}`,
            'preset'
        );
    }

    // Validate transition
    const validTransitions = [
        'fade', 'wipeleft', 'wiperight', 'wipeup', 'wipedown',
        'slideleft', 'slideright', 'smoothleft', 'smoothright',
        'circleopen', 'circleclose', 'dissolve'
    ];
    if (!validTransitions.includes(config.transition)) {
        throw new CompositionConfigError(
            `Invalid transition: ${config.transition}. Must be one of: ${validTransitions.join(', ')}`,
            'transition'
        );
    }

    // Validate transition duration
    if (typeof config.transitionDuration !== 'number' || config.transitionDuration < 0) {
        throw new CompositionConfigError(
            `Invalid transitionDuration: ${config.transitionDuration}`,
            'transitionDuration'
        );
    }
    if (config.transitionDuration > 2) {
        throw new CompositionConfigError(
            'Transition duration cannot exceed 2 seconds',
            'transitionDuration'
        );
    }

    // Validate audio mode
    const validAudioModes = ['mute', 'duck', 'mix'];
    if (!validAudioModes.includes(config.audioMode)) {
        throw new CompositionConfigError(
            `Invalid audioMode: ${config.audioMode}. Must be one of: ${validAudioModes.join(', ')}`,
            'audioMode'
        );
    }

    // Validate ducking level if audio mode is duck
    if (config.audioMode === 'duck') {
        if (config.duckingLevel === undefined) {
            throw new CompositionConfigError(
                'duckingLevel is required when audioMode is "duck"',
                'duckingLevel'
            );
        }
        if (config.duckingLevel < 0 || config.duckingLevel > 1) {
            throw new CompositionConfigError(
                `duckingLevel must be between 0 and 1, got: ${config.duckingLevel}`,
                'duckingLevel'
            );
        }
    }

    // Validate optional output dimensions
    if (config.outputWidth !== undefined) {
        if (config.outputWidth < 240 || config.outputWidth > 4096) {
            throw new CompositionConfigError(
                `outputWidth must be between 240 and 4096, got: ${config.outputWidth}`,
                'outputWidth'
            );
        }
    }

    if (config.outputHeight !== undefined) {
        if (config.outputHeight < 240 || config.outputHeight > 4096) {
            throw new CompositionConfigError(
                `outputHeight must be between 240 and 4096, got: ${config.outputHeight}`,
                'outputHeight'
            );
        }
    }

    // Validate FPS
    if (config.outputFps !== undefined) {
        if (config.outputFps < 15 || config.outputFps > 60) {
            throw new CompositionConfigError(
                `outputFps must be between 15 and 60, got: ${config.outputFps}`,
                'outputFps'
            );
        }
    }

    // Validate bitrate formats
    const bitratePattern = /^\d+[kKmM]$/;
    if (config.videoBitrate !== undefined && !bitratePattern.test(config.videoBitrate)) {
        throw new CompositionConfigError(
            `Invalid videoBitrate format: ${config.videoBitrate}. Expected format like "5M" or "2500k"`,
            'videoBitrate'
        );
    }

    if (config.audioBitrate !== undefined && !bitratePattern.test(config.audioBitrate)) {
        throw new CompositionConfigError(
            `Invalid audioBitrate format: ${config.audioBitrate}. Expected format like "192k" or "320k"`,
            'audioBitrate'
        );
    }
}

/**
 * Validates all inputs for a composition operation.
 * @throws InvalidAssetError | InvalidBeatMapError | CompositionConfigError
 */
export function validateCompositionInputs(
    assets: VideoAsset[],
    beatMap: BeatMap,
    config: CompositionConfig
): void {
    validateVideoAssets(assets);
    validateBeatMap(beatMap);
    validateCompositionConfig(config);

    // Cross-validation: ensure we have enough content for the beats
    const totalAssetDuration = assets.reduce((sum, asset) => {
        const start = asset.trimStart ?? 0;
        const end = asset.trimEnd ?? asset.duration;
        return sum + (end - start);
    }, 0);

    // Calculate total beat segment needs (rough estimate)
    const beatSegments = beatMap.beatTimestamps.length;
    const avgSegmentDuration = beatMap.totalDuration / beatSegments;
    const minRequiredDuration = avgSegmentDuration * beatSegments * 0.5;

    if (totalAssetDuration < minRequiredDuration) {
        throw new InvalidAssetError(
            `Insufficient video content (${totalAssetDuration.toFixed(1)}s) for beat map with ${beatSegments} segments. ` +
            `Need at least ${minRequiredDuration.toFixed(1)}s of video content.`
        );
    }
}
