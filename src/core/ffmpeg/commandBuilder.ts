/**
 * ROTT - FFmpeg Command Builder
 * Pure functions for constructing FFmpeg filter complex commands
 */

import type {
    BeatMap,
    VideoAsset,
    CompositionConfig,
    ClipSegment,
    TransitionStyle,
} from './types';

/**
 * Calculates trim points for each video asset to align with beat timestamps.
 * Distributes assets across beat segments optimally.
 */
export function calculateTrimPoints(
    assets: VideoAsset[],
    beatTimestamps: number[]
): ClipSegment[] {
    const segments: ClipSegment[] = [];

    if (assets.length === 0 || beatTimestamps.length === 0) {
        return segments;
    }

    // Calculate segment durations from beat timestamps
    const segmentDurations: number[] = [];
    for (let i = 0; i < beatTimestamps.length; i++) {
        const startTime = i === 0 ? 0 : beatTimestamps[i - 1];
        const endTime = beatTimestamps[i];
        segmentDurations.push(endTime - startTime);
    }

    // Distribute assets across segments
    // If more segments than assets, repeat assets cyclically
    // If more assets than segments, use first N assets
    const numSegments = segmentDurations.length;

    for (let i = 0; i < numSegments; i++) {
        const assetIndex = i % assets.length;
        const asset = assets[assetIndex];
        const segmentDuration = segmentDurations[i];

        // Calculate available duration from asset
        const assetStart = asset.trimStart ?? 0;
        const assetEnd = asset.trimEnd ?? asset.duration;
        const availableDuration = assetEnd - assetStart;

        // If asset is shorter than needed, use full asset
        // If asset is longer, take from center for best content
        let clipStart: number;
        let clipEnd: number;

        if (availableDuration <= segmentDuration) {
            clipStart = assetStart;
            clipEnd = assetEnd;
        } else {
            // Center-crop the asset to get the best segment
            const excess = availableDuration - segmentDuration;
            clipStart = assetStart + (excess / 2);
            clipEnd = clipStart + segmentDuration;
        }

        segments.push({
            assetIndex,
            uri: asset.uri,
            startTime: clipStart,
            endTime: clipEnd,
            duration: clipEnd - clipStart,
            targetBeat: beatTimestamps[i],
        });
    }

    return segments;
}

/**
 * Builds the xfade transition filter chain between clips.
 */
export function buildXfadeTransitions(
    numClips: number,
    clipDurations: number[],
    transition: TransitionStyle,
    transitionDuration: number
): string {
    if (numClips <= 1) {
        return '[v0]null[vout]';
    }

    const filters: string[] = [];
    let currentOffset = 0;
    let inputLabel = 'v0';

    for (let i = 1; i < numClips; i++) {
        const outputLabel = i === numClips - 1 ? 'vout' : `vx${i}`;

        // Calculate offset where transition starts
        // Offset = cumulative duration - transition overlap
        currentOffset += clipDurations[i - 1] - transitionDuration;

        filters.push(
            `[${inputLabel}][v${i}]xfade=transition=${transition}:duration=${transitionDuration}:offset=${currentOffset.toFixed(3)}[${outputLabel}]`
        );

        inputLabel = outputLabel;
    }

    return filters.join(';');
}

/**
 * Builds the audio mixing filter complex.
 */
export function buildAudioMix(
    numClips: number,
    audioMode: 'mute' | 'duck' | 'mix',
    duckingLevel: number = 0.2,
    hasTemplateAudio: boolean = true
): string {
    if (!hasTemplateAudio) {
        // No template audio - just concat original audio or mute
        if (audioMode === 'mute') {
            return 'anullsrc=r=44100:cl=stereo[aout]';
        }

        // Concat all audio streams
        const inputs = Array.from({ length: numClips }, (_, i) => `[a${i}]`).join('');
        return `${inputs}concat=n=${numClips}:v=0:a=1[aout]`;
    }

    // With template audio
    if (audioMode === 'mute') {
        // Only template audio, no original
        return '[atemplate]anull[aout]';
    }

    if (audioMode === 'duck') {
        // Concat original audio, then duck it under template
        const inputs = Array.from({ length: numClips }, (_, i) => `[a${i}]`).join('');
        return [
            `${inputs}concat=n=${numClips}:v=0:a=1[aoriginal]`,
            `[aoriginal]volume=${duckingLevel}[aducked]`,
            `[atemplate][aducked]amix=inputs=2:duration=first:dropout_transition=2[aout]`
        ].join(';');
    }

    // Mix mode - equal levels
    const inputs = Array.from({ length: numClips }, (_, i) => `[a${i}]`).join('');
    return [
        `${inputs}concat=n=${numClips}:v=0:a=1[aoriginal]`,
        `[atemplate][aoriginal]amix=inputs=2:duration=first:dropout_transition=2[aout]`
    ].join(';');
}

/**
 * Builds the scale and format filter for consistent output.
 */
export function buildScaleFilter(
    inputLabel: string,
    outputLabel: string,
    width?: number,
    height?: number
): string {
    if (!width && !height) {
        return `[${inputLabel}]null[${outputLabel}]`;
    }

    // If only width specified, maintain aspect ratio
    if (width && !height) {
        return `[${inputLabel}]scale=${width}:-2:flags=lanczos,format=yuv420p[${outputLabel}]`;
    }

    // If only height specified, maintain aspect ratio
    if (!width && height) {
        return `[${inputLabel}]scale=-2:${height}:flags=lanczos,format=yuv420p[${outputLabel}]`;
    }

    // Both specified - scale and pad to fit
    return `[${inputLabel}]scale=${width}:${height}:force_original_aspect_ratio=decrease,pad=${width}:${height}:(ow-iw)/2:(oh-ih)/2,format=yuv420p[${outputLabel}]`;
}

/**
 * Builds the complete filter complex string for the composition.
 */
export function buildFilterComplex(
    segments: ClipSegment[],
    config: CompositionConfig,
    hasTemplateAudio: boolean
): string {
    const filters: string[] = [];
    const clipDurations: number[] = [];

    // Step 1: Trim and prepare each video input
    segments.forEach((segment, i) => {
        const trimFilter = `[${i}:v]trim=start=${segment.startTime.toFixed(3)}:end=${segment.endTime.toFixed(3)},setpts=PTS-STARTPTS`;

        // Add scale filter for consistency
        if (config.outputWidth || config.outputHeight) {
            filters.push(
                `${trimFilter},scale=${config.outputWidth ?? -2}:${config.outputHeight ?? -2}:flags=lanczos,format=yuv420p[v${i}]`
            );
        } else {
            filters.push(`${trimFilter},format=yuv420p[v${i}]`);
        }

        clipDurations.push(segment.duration);

        // Prepare audio streams
        filters.push(
            `[${i}:a]atrim=start=${segment.startTime.toFixed(3)}:end=${segment.endTime.toFixed(3)},asetpts=PTS-STARTPTS[a${i}]`
        );
    });

    // Step 2: Build video transition chain
    const transitionFilter = buildXfadeTransitions(
        segments.length,
        clipDurations,
        config.transition,
        config.transitionDuration
    );
    filters.push(transitionFilter);

    // Step 3: Build audio mix
    const audioFilter = buildAudioMix(
        segments.length,
        config.audioMode,
        config.duckingLevel,
        hasTemplateAudio
    );
    filters.push(audioFilter);

    return filters.join(';');
}

/**
 * Generates the complete FFmpeg command for video composition.
 * This is the main pure function for command generation.
 */
export function generateFFmpegCommand(
    assets: VideoAsset[],
    beatMap: BeatMap,
    config: CompositionConfig,
    outputPath: string
): string {
    // Calculate clip segments based on beat timestamps
    const segments = calculateTrimPoints(assets, beatMap.beatTimestamps);

    // Build input arguments
    const inputArgs: string[] = [];
    segments.forEach((segment) => {
        inputArgs.push(`-i "${segment.uri}"`);
    });

    // Add template audio input
    inputArgs.push(`-i "${beatMap.audioUrl}"`);

    // Build filter complex
    const filterComplex = buildFilterComplex(segments, config, true);

    // Build output arguments
    const outputArgs: string[] = [
        `-map "[vout]"`,
        `-map "[aout]"`,
        `-c:v libx264`,
        `-preset ${config.preset}`,
        `-crf 23`,
    ];

    if (config.videoBitrate) {
        outputArgs.push(`-b:v ${config.videoBitrate}`);
    }

    outputArgs.push(`-c:a aac`);

    if (config.audioBitrate) {
        outputArgs.push(`-b:a ${config.audioBitrate}`);
    }

    if (config.outputFps) {
        outputArgs.push(`-r ${config.outputFps}`);
    }

    outputArgs.push(
        `-movflags +faststart`,
        `-y`,
        `"${outputPath}"`
    );

    // Combine all parts
    const command = [
        'ffmpeg',
        inputArgs.join(' '),
        `-filter_complex "${filterComplex}"`,
        outputArgs.join(' '),
    ].join(' ');

    return command;
}

/**
 * Generates a preview command with ultrafast settings.
 */
export function generatePreviewCommand(
    assets: VideoAsset[],
    beatMap: BeatMap,
    outputPath: string
): string {
    const previewConfig: CompositionConfig = {
        preset: 'ultrafast',
        transition: 'fade',
        transitionDuration: 0.2,
        audioMode: 'mute',
        outputWidth: 480,
        outputFps: 24,
        videoBitrate: '1M',
        audioBitrate: '96k',
    };

    return generateFFmpegCommand(assets, beatMap, previewConfig, outputPath);
}

/**
 * Generates a high-quality export command.
 */
export function generateExportCommand(
    assets: VideoAsset[],
    beatMap: BeatMap,
    config: Partial<CompositionConfig>,
    outputPath: string
): string {
    const exportConfig: CompositionConfig = {
        preset: 'medium',
        transition: 'fade',
        transitionDuration: 0.3,
        audioMode: 'duck',
        duckingLevel: 0.2,
        outputWidth: 1080,
        outputFps: 30,
        videoBitrate: '8M',
        audioBitrate: '192k',
        ...config,
    };

    return generateFFmpegCommand(assets, beatMap, exportConfig, outputPath);
}
