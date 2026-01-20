/**
 * ROTT - FFmpeg Module Barrel Export
 */

// Types
export type {
    BeatMap,
    VideoAsset,
    CompositionConfig,
    FFmpegResult,
    FFmpegError,
    ClipSegment,
    EncodingPreset,
    TransitionStyle,
    AudioMode,
} from './types';

export {
    DEFAULT_PREVIEW_CONFIG,
    DEFAULT_EXPORT_CONFIG,
    FFmpegErrorCode,
} from './types';

// Errors
export {
    FFmpegBaseError,
    InvalidAssetError,
    InvalidBeatMapError,
    CompositionConfigError,
    FFmpegExecutionError,
    OutputWriteError,
    FFmpegCancelledError,
} from './errors';

// Validators
export {
    validateVideoAssets,
    validateBeatMap,
    validateCompositionConfig,
    validateCompositionInputs,
} from './validators';

// Command Builder (pure functions)
export {
    calculateTrimPoints,
    buildXfadeTransitions,
    buildAudioMix,
    buildScaleFilter,
    buildFilterComplex,
    generateFFmpegCommand,
    generatePreviewCommand,
    generateExportCommand,
} from './commandBuilder';

// Service
export { FFmpegCompositionService, ffmpegService } from './FFmpegCompositionService';
