/**
 * ROTT - Validator Unit Tests
 * Tests for input validation functions
 */

import {
    validateVideoAssets,
    validateBeatMap,
    validateCompositionConfig,
    validateCompositionInputs,
} from '../validators';
import {
    InvalidAssetError,
    InvalidBeatMapError,
    CompositionConfigError,
} from '../errors';
import type { VideoAsset, BeatMap, CompositionConfig } from '../types';

describe('validateVideoAssets', () => {
    it('should throw for empty array', () => {
        expect(() => validateVideoAssets([])).toThrow(InvalidAssetError);
        expect(() => validateVideoAssets([])).toThrow('At least one video asset is required');
    });

    it('should throw for too many assets', () => {
        const assets: VideoAsset[] = Array.from({ length: 51 }, (_, i) => ({
            uri: `file:///video${i}.mp4`,
            duration: 5,
        }));

        expect(() => validateVideoAssets(assets)).toThrow(InvalidAssetError);
        expect(() => validateVideoAssets(assets)).toThrow('Maximum of 50');
    });

    it('should throw for invalid URI', () => {
        const assets: VideoAsset[] = [{ uri: '', duration: 5 }];
        expect(() => validateVideoAssets(assets)).toThrow(InvalidAssetError);
    });

    it('should throw for unsupported URI scheme', () => {
        const assets: VideoAsset[] = [{ uri: 'http://example.com/video.mp4', duration: 5 }];
        expect(() => validateVideoAssets(assets)).toThrow('unsupported URI scheme');
    });

    it('should accept file:// URIs', () => {
        const assets: VideoAsset[] = [{ uri: 'file:///path/to/video.mp4', duration: 5 }];
        expect(() => validateVideoAssets(assets)).not.toThrow();
    });

    it('should accept content:// URIs (Android)', () => {
        const assets: VideoAsset[] = [{ uri: 'content://media/external/video/123', duration: 5 }];
        expect(() => validateVideoAssets(assets)).not.toThrow();
    });

    it('should accept ph:// URIs (iOS Photos)', () => {
        const assets: VideoAsset[] = [{ uri: 'ph://ABC123-DEF456', duration: 5 }];
        expect(() => validateVideoAssets(assets)).not.toThrow();
    });

    it('should throw for invalid duration', () => {
        const assets: VideoAsset[] = [{ uri: 'file:///video.mp4', duration: 0 }];
        expect(() => validateVideoAssets(assets)).toThrow('invalid duration');
    });

    it('should throw for duration exceeding 5 minutes', () => {
        const assets: VideoAsset[] = [{ uri: 'file:///video.mp4', duration: 301 }];
        expect(() => validateVideoAssets(assets)).toThrow('exceeds maximum duration');
    });

    it('should throw for invalid trimStart', () => {
        const assets: VideoAsset[] = [{
            uri: 'file:///video.mp4',
            duration: 10,
            trimStart: -1,
        }];
        expect(() => validateVideoAssets(assets)).toThrow('invalid trimStart');
    });

    it('should throw for trimStart >= duration', () => {
        const assets: VideoAsset[] = [{
            uri: 'file:///video.mp4',
            duration: 10,
            trimStart: 10,
        }];
        expect(() => validateVideoAssets(assets)).toThrow('trimStart');
    });

    it('should throw for trimEnd > duration', () => {
        const assets: VideoAsset[] = [{
            uri: 'file:///video.mp4',
            duration: 10,
            trimEnd: 15,
        }];
        expect(() => validateVideoAssets(assets)).toThrow('exceeds duration');
    });

    it('should throw for trimEnd <= trimStart', () => {
        const assets: VideoAsset[] = [{
            uri: 'file:///video.mp4',
            duration: 10,
            trimStart: 5,
            trimEnd: 3,
        }];
        expect(() => validateVideoAssets(assets)).toThrow('must be greater than trimStart');
    });

    it('should accept valid assets', () => {
        const assets: VideoAsset[] = [
            { uri: 'file:///video1.mp4', duration: 10, trimStart: 2, trimEnd: 8 },
            { uri: 'file:///video2.mp4', duration: 5 },
        ];
        expect(() => validateVideoAssets(assets)).not.toThrow();
    });
});

describe('validateBeatMap', () => {
    const validBeatMap: BeatMap = {
        templateId: 'test-template',
        audioUrl: 'https://example.com/audio.mp3',
        beatTimestamps: [1, 2, 3],
        totalDuration: 5,
    };

    it('should throw for null/undefined', () => {
        expect(() => validateBeatMap(null as any)).toThrow(InvalidBeatMapError);
        expect(() => validateBeatMap(undefined as any)).toThrow(InvalidBeatMapError);
    });

    it('should throw for missing templateId', () => {
        const beatMap = { ...validBeatMap, templateId: '' };
        expect(() => validateBeatMap(beatMap)).toThrow('templateId');
    });

    it('should throw for invalid audioUrl', () => {
        const beatMap = { ...validBeatMap, audioUrl: '' };
        expect(() => validateBeatMap(beatMap)).toThrow('audioUrl');
    });

    it('should throw for unsupported audioUrl scheme', () => {
        const beatMap = { ...validBeatMap, audioUrl: 'ftp://example.com/audio.mp3' };
        expect(() => validateBeatMap(beatMap)).toThrow('unsupported scheme');
    });

    it('should accept https:// audio URLs', () => {
        const beatMap = { ...validBeatMap, audioUrl: 'https://cdn.example.com/audio.mp3' };
        expect(() => validateBeatMap(beatMap)).not.toThrow();
    });

    it('should accept file:// audio URLs', () => {
        const beatMap = { ...validBeatMap, audioUrl: 'file:///path/to/audio.mp3' };
        expect(() => validateBeatMap(beatMap)).not.toThrow();
    });

    it('should throw for invalid totalDuration', () => {
        const beatMap = { ...validBeatMap, totalDuration: 0 };
        expect(() => validateBeatMap(beatMap)).toThrow('totalDuration');
    });

    it('should throw for duration exceeding 3 minutes', () => {
        const beatMap = { ...validBeatMap, totalDuration: 181 };
        expect(() => validateBeatMap(beatMap)).toThrow('exceeds maximum');
    });

    it('should throw for empty beat timestamps', () => {
        const beatMap = { ...validBeatMap, beatTimestamps: [] };
        expect(() => validateBeatMap(beatMap)).toThrow('at least one beat');
    });

    it('should throw for too many beat timestamps', () => {
        const beatMap = { ...validBeatMap, beatTimestamps: Array.from({ length: 101 }, (_, i) => i * 0.01) };
        expect(() => validateBeatMap(beatMap)).toThrow('exceeds maximum of 100');
    });

    it('should throw for negative timestamp', () => {
        const beatMap = { ...validBeatMap, beatTimestamps: [-1, 1, 2] };
        expect(() => validateBeatMap(beatMap)).toThrow('invalid');
    });

    it('should throw for timestamp exceeding totalDuration', () => {
        const beatMap = { ...validBeatMap, beatTimestamps: [1, 2, 10] };
        expect(() => validateBeatMap(beatMap)).toThrow('exceeds totalDuration');
    });

    it('should throw for unsorted timestamps', () => {
        const beatMap = { ...validBeatMap, beatTimestamps: [3, 1, 2] };
        expect(() => validateBeatMap(beatMap)).toThrow('ascending order');
    });

    it('should accept valid beat map', () => {
        expect(() => validateBeatMap(validBeatMap)).not.toThrow();
    });
});

describe('validateCompositionConfig', () => {
    const validConfig: CompositionConfig = {
        preset: 'ultrafast',
        transition: 'fade',
        transitionDuration: 0.3,
        audioMode: 'mute',
    };

    it('should throw for null/undefined', () => {
        expect(() => validateCompositionConfig(null as any)).toThrow(CompositionConfigError);
    });

    it('should throw for invalid preset', () => {
        const config = { ...validConfig, preset: 'invalid' as any };
        expect(() => validateCompositionConfig(config)).toThrow('Invalid preset');
    });

    it('should throw for invalid transition', () => {
        const config = { ...validConfig, transition: 'invalid' as any };
        expect(() => validateCompositionConfig(config)).toThrow('Invalid transition');
    });

    it('should throw for negative transition duration', () => {
        const config = { ...validConfig, transitionDuration: -0.5 };
        expect(() => validateCompositionConfig(config)).toThrow('transitionDuration');
    });

    it('should throw for transition duration > 2 seconds', () => {
        const config = { ...validConfig, transitionDuration: 2.5 };
        expect(() => validateCompositionConfig(config)).toThrow('cannot exceed 2 seconds');
    });

    it('should throw for invalid audio mode', () => {
        const config = { ...validConfig, audioMode: 'invalid' as any };
        expect(() => validateCompositionConfig(config)).toThrow('Invalid audioMode');
    });

    it('should throw when duck mode missing duckingLevel', () => {
        const config = { ...validConfig, audioMode: 'duck' as const };
        expect(() => validateCompositionConfig(config)).toThrow('duckingLevel is required');
    });

    it('should throw for ducking level out of range', () => {
        const config = { ...validConfig, audioMode: 'duck' as const, duckingLevel: 1.5 };
        expect(() => validateCompositionConfig(config)).toThrow('between 0 and 1');
    });

    it('should throw for invalid output width', () => {
        const config = { ...validConfig, outputWidth: 100 };
        expect(() => validateCompositionConfig(config)).toThrow('between 240 and 4096');
    });

    it('should throw for invalid FPS', () => {
        const config = { ...validConfig, outputFps: 120 };
        expect(() => validateCompositionConfig(config)).toThrow('between 15 and 60');
    });

    it('should throw for invalid bitrate format', () => {
        const config = { ...validConfig, videoBitrate: '5000' };
        expect(() => validateCompositionConfig(config)).toThrow('Invalid videoBitrate format');
    });

    it('should accept valid config', () => {
        expect(() => validateCompositionConfig(validConfig)).not.toThrow();
    });

    it('should accept full valid config', () => {
        const fullConfig: CompositionConfig = {
            preset: 'medium',
            transition: 'dissolve',
            transitionDuration: 0.5,
            audioMode: 'duck',
            duckingLevel: 0.3,
            outputWidth: 1080,
            outputHeight: 1920,
            outputFps: 30,
            videoBitrate: '8M',
            audioBitrate: '192k',
        };
        expect(() => validateCompositionConfig(fullConfig)).not.toThrow();
    });
});

describe('validateCompositionInputs', () => {
    const validAssets: VideoAsset[] = [
        { uri: 'file:///video1.mp4', duration: 10 },
        { uri: 'file:///video2.mp4', duration: 10 },
    ];

    const validBeatMap: BeatMap = {
        templateId: 'test',
        audioUrl: 'https://example.com/audio.mp3',
        beatTimestamps: [1, 2, 3],
        totalDuration: 5,
    };

    const validConfig: CompositionConfig = {
        preset: 'ultrafast',
        transition: 'fade',
        transitionDuration: 0.3,
        audioMode: 'mute',
    };

    it('should validate all inputs', () => {
        expect(() => validateCompositionInputs(validAssets, validBeatMap, validConfig)).not.toThrow();
    });

    it('should throw for insufficient video content', () => {
        const shortAssets: VideoAsset[] = [{ uri: 'file:///short.mp4', duration: 0.5 }];
        const beatMap: BeatMap = {
            templateId: 'test',
            audioUrl: 'https://example.com/audio.mp3',
            beatTimestamps: [1, 2, 3, 4, 5],
            totalDuration: 10,
        };

        expect(() => validateCompositionInputs(shortAssets, beatMap, validConfig))
            .toThrow('Insufficient video content');
    });
});
