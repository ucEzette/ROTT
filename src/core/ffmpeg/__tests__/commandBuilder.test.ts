/**
 * ROTT - Command Builder Unit Tests
 * Tests for pure FFmpeg command generation functions
 */

import {
    calculateTrimPoints,
    buildXfadeTransitions,
    buildAudioMix,
    buildFilterComplex,
    generateFFmpegCommand,
    generatePreviewCommand,
    generateExportCommand,
} from '../commandBuilder';
import type { VideoAsset, BeatMap, CompositionConfig } from '../types';

describe('calculateTrimPoints', () => {
    const createAsset = (uri: string, duration: number): VideoAsset => ({
        uri,
        duration,
    });

    it('should return empty array for empty inputs', () => {
        expect(calculateTrimPoints([], [])).toEqual([]);
        expect(calculateTrimPoints([createAsset('file://test.mp4', 5)], [])).toEqual([]);
        expect(calculateTrimPoints([], [1, 2, 3])).toEqual([]);
    });

    it('should distribute single asset across multiple beats', () => {
        const assets = [createAsset('file://video1.mp4', 10)];
        const beats = [2, 4, 6];

        const segments = calculateTrimPoints(assets, beats);

        expect(segments).toHaveLength(3);
        // All segments should reference the same (only) asset
        segments.forEach(segment => {
            expect(segment.assetIndex).toBe(0);
            expect(segment.uri).toBe('file://video1.mp4');
        });
    });

    it('should cyclically distribute assets when fewer assets than beats', () => {
        const assets = [
            createAsset('file://video1.mp4', 5),
            createAsset('file://video2.mp4', 5),
        ];
        const beats = [1, 2, 3, 4, 5, 6];

        const segments = calculateTrimPoints(assets, beats);

        expect(segments).toHaveLength(6);
        expect(segments[0].assetIndex).toBe(0);
        expect(segments[1].assetIndex).toBe(1);
        expect(segments[2].assetIndex).toBe(0); // Cycles back
        expect(segments[3].assetIndex).toBe(1);
    });

    it('should respect trim boundaries on assets', () => {
        const assets: VideoAsset[] = [{
            uri: 'file://video1.mp4',
            duration: 10,
            trimStart: 2,
            trimEnd: 8,
        }];
        const beats = [3]; // One beat at 3 seconds

        const segments = calculateTrimPoints(assets, beats);

        expect(segments).toHaveLength(1);
        // Should use trimmed range (2-8, 6 seconds available)
        expect(segments[0].startTime).toBeGreaterThanOrEqual(2);
        expect(segments[0].endTime).toBeLessThanOrEqual(8);
    });

    it('should center-crop long assets', () => {
        const assets = [createAsset('file://long.mp4', 30)];
        const beats = [2]; // Need 2 seconds, have 30

        const segments = calculateTrimPoints(assets, beats);

        expect(segments).toHaveLength(1);
        expect(segments[0].duration).toBe(2);
        // Should be centered: (30-2)/2 = 14, so 14 to 16
        expect(segments[0].startTime).toBe(14);
        expect(segments[0].endTime).toBe(16);
    });

    it('should use full asset when shorter than needed', () => {
        const assets = [createAsset('file://short.mp4', 1)];
        const beats = [5]; // Need 5 seconds, only have 1

        const segments = calculateTrimPoints(assets, beats);

        expect(segments).toHaveLength(1);
        expect(segments[0].startTime).toBe(0);
        expect(segments[0].endTime).toBe(1);
        expect(segments[0].duration).toBe(1);
    });
});

describe('buildXfadeTransitions', () => {
    it('should return null filter for single clip', () => {
        const result = buildXfadeTransitions(1, [3], 'fade', 0.5);
        expect(result).toBe('[v0]null[vout]');
    });

    it('should build correct xfade chain for two clips', () => {
        const result = buildXfadeTransitions(2, [3, 3], 'fade', 0.5);

        expect(result).toContain('xfade');
        expect(result).toContain('transition=fade');
        expect(result).toContain('duration=0.5');
        expect(result).toContain('[vout]');
    });

    it('should chain multiple transitions correctly', () => {
        const result = buildXfadeTransitions(3, [2, 2, 2], 'dissolve', 0.3);

        // Should have 2 xfade filters (n-1 transitions for n clips)
        const xfadeCount = (result.match(/xfade/g) || []).length;
        expect(xfadeCount).toBe(2);
        expect(result).toContain('transition=dissolve');
    });

    it('should calculate correct offsets', () => {
        // 3 clips of 2s each, 0.5s transition
        // First transition: offset = 2 - 0.5 = 1.5
        // Second transition: offset = 1.5 + 2 - 0.5 = 3
        const result = buildXfadeTransitions(3, [2, 2, 2], 'fade', 0.5);

        expect(result).toContain('offset=1.500');
        expect(result).toContain('offset=3.000');
    });
});

describe('buildAudioMix', () => {
    it('should generate null source for mute mode with template', () => {
        const result = buildAudioMix(2, 'mute', 0.2, true);
        expect(result).toBe('[atemplate]anull[aout]');
    });

    it('should concat and duck for duck mode', () => {
        const result = buildAudioMix(3, 'duck', 0.3, true);

        expect(result).toContain('concat=n=3');
        expect(result).toContain('volume=0.3');
        expect(result).toContain('amix=inputs=2');
        expect(result).toContain('[aout]');
    });

    it('should mix equally for mix mode', () => {
        const result = buildAudioMix(2, 'mix', 0.2, true);

        expect(result).toContain('concat');
        expect(result).toContain('amix=inputs=2');
        expect(result).not.toContain('volume=');
    });

    it('should generate null source for mute without template', () => {
        const result = buildAudioMix(2, 'mute', 0.2, false);
        expect(result).toContain('anullsrc');
    });
});

describe('generateFFmpegCommand', () => {
    const createTestAssets = (): VideoAsset[] => [
        { uri: 'file:///test/video1.mp4', duration: 5 },
        { uri: 'file:///test/video2.mp4', duration: 5 },
    ];

    const createTestBeatMap = (): BeatMap => ({
        templateId: 'test-template',
        audioUrl: 'https://example.com/audio.mp3',
        beatTimestamps: [2, 4],
        totalDuration: 6,
    });

    const createTestConfig = (): CompositionConfig => ({
        preset: 'ultrafast',
        transition: 'fade',
        transitionDuration: 0.3,
        audioMode: 'mute',
        outputWidth: 720,
        outputFps: 30,
        videoBitrate: '2M',
        audioBitrate: '128k',
    });

    it('should include all input files', () => {
        const assets = createTestAssets();
        const beatMap = createTestBeatMap();
        const config = createTestConfig();

        const command = generateFFmpegCommand(assets, beatMap, config, '/output.mp4');

        // Should have inputs for video assets (though they cycle, we use segments)
        expect(command).toContain('ffmpeg');
        expect(command).toContain('-i');
    });

    it('should include filter_complex', () => {
        const command = generateFFmpegCommand(
            createTestAssets(),
            createTestBeatMap(),
            createTestConfig(),
            '/output.mp4'
        );

        expect(command).toContain('-filter_complex');
    });

    it('should use correct preset', () => {
        const config = createTestConfig();
        config.preset = 'medium';

        const command = generateFFmpegCommand(
            createTestAssets(),
            createTestBeatMap(),
            config,
            '/output.mp4'
        );

        expect(command).toContain('-preset medium');
    });

    it('should include output mapping', () => {
        const command = generateFFmpegCommand(
            createTestAssets(),
            createTestBeatMap(),
            createTestConfig(),
            '/output.mp4'
        );

        expect(command).toContain('-map "[vout]"');
        expect(command).toContain('-map "[aout]"');
    });

    it('should include codec settings', () => {
        const command = generateFFmpegCommand(
            createTestAssets(),
            createTestBeatMap(),
            createTestConfig(),
            '/output.mp4'
        );

        expect(command).toContain('-c:v libx264');
        expect(command).toContain('-c:a aac');
    });

    it('should include bitrate settings', () => {
        const config = createTestConfig();
        config.videoBitrate = '5M';
        config.audioBitrate = '192k';

        const command = generateFFmpegCommand(
            createTestAssets(),
            createTestBeatMap(),
            config,
            '/output.mp4'
        );

        expect(command).toContain('-b:v 5M');
        expect(command).toContain('-b:a 192k');
    });

    it('should include faststart flag for streaming', () => {
        const command = generateFFmpegCommand(
            createTestAssets(),
            createTestBeatMap(),
            createTestConfig(),
            '/output.mp4'
        );

        expect(command).toContain('-movflags +faststart');
    });

    it('should include output path', () => {
        const outputPath = '/path/to/output/final.mp4';
        const command = generateFFmpegCommand(
            createTestAssets(),
            createTestBeatMap(),
            createTestConfig(),
            outputPath
        );

        expect(command).toContain(outputPath);
    });
});

describe('generatePreviewCommand', () => {
    it('should use ultrafast preset', () => {
        const assets: VideoAsset[] = [{ uri: 'file:///test.mp4', duration: 5 }];
        const beatMap: BeatMap = {
            templateId: 'test',
            audioUrl: 'https://example.com/audio.mp3',
            beatTimestamps: [2],
            totalDuration: 4,
        };

        const command = generatePreviewCommand(assets, beatMap, '/preview.mp4');

        expect(command).toContain('-preset ultrafast');
        expect(command).toContain('-b:v 1M');
    });
});

describe('generateExportCommand', () => {
    it('should use medium preset by default', () => {
        const assets: VideoAsset[] = [{ uri: 'file:///test.mp4', duration: 5 }];
        const beatMap: BeatMap = {
            templateId: 'test',
            audioUrl: 'https://example.com/audio.mp3',
            beatTimestamps: [2],
            totalDuration: 4,
        };

        const command = generateExportCommand(assets, beatMap, {}, '/export.mp4');

        expect(command).toContain('-preset medium');
    });

    it('should allow overriding config', () => {
        const assets: VideoAsset[] = [{ uri: 'file:///test.mp4', duration: 5 }];
        const beatMap: BeatMap = {
            templateId: 'test',
            audioUrl: 'https://example.com/audio.mp3',
            beatTimestamps: [2],
            totalDuration: 4,
        };

        const command = generateExportCommand(
            assets,
            beatMap,
            { preset: 'slow', videoBitrate: '10M' },
            '/export.mp4'
        );

        expect(command).toContain('-preset slow');
        expect(command).toContain('-b:v 10M');
    });
});
