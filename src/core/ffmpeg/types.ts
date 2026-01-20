/**
 * ROTT - FFmpeg Video Composition Service
 * Type Definitions
 */

/**
 * Beat map template fetched from Supabase.
 * Contains audio timing information for beat-synced video composition.
 */
export interface BeatMap {
  /** Unique template identifier */
  templateId: string;
  /** Remote URL to the audio file */
  audioUrl: string;
  /** Array of beat timestamps in seconds (e.g., [0.5, 1.2, 2.4]) */
  beatTimestamps: number[];
  /** Total duration of the audio in seconds */
  totalDuration: number;
}

/**
 * Video asset input for composition.
 */
export interface VideoAsset {
  /** Local file URI (e.g., file:///...) */
  uri: string;
  /** Duration of the video in seconds */
  duration: number;
  /** Optional start trim point in seconds */
  trimStart?: number;
  /** Optional end trim point in seconds */
  trimEnd?: number;
  /** Score assigned by the Smart Curation engine */
  curationScore?: number;
}

/**
 * FFmpeg encoding preset options.
 */
export type EncodingPreset = 'ultrafast' | 'superfast' | 'veryfast' | 'faster' | 'fast' | 'medium' | 'slow' | 'slower' | 'veryslow';

/**
 * Transition style between video clips.
 */
export type TransitionStyle = 
  | 'fade'
  | 'wipeleft'
  | 'wiperight'
  | 'wipeup'
  | 'wipedown'
  | 'slideleft'
  | 'slideright'
  | 'smoothleft'
  | 'smoothright'
  | 'circleopen'
  | 'circleclose'
  | 'dissolve';

/**
 * Audio handling modes for original video audio.
 */
export type AudioMode = 'mute' | 'duck' | 'mix';

/**
 * Composition configuration options.
 */
export interface CompositionConfig {
  /** FFmpeg encoding preset */
  preset: EncodingPreset;
  /** Transition style between clips */
  transition: TransitionStyle;
  /** Transition duration in seconds */
  transitionDuration: number;
  /** How to handle original video audio */
  audioMode: AudioMode;
  /** Ducking level for original audio (0.0 - 1.0, used when audioMode is 'duck') */
  duckingLevel?: number;
  /** Output video width (height calculated to maintain aspect ratio) */
  outputWidth?: number;
  /** Output video height */
  outputHeight?: number;
  /** Output frame rate */
  outputFps?: number;
  /** Video bitrate (e.g., '5M' for 5 Mbps) */
  videoBitrate?: string;
  /** Audio bitrate (e.g., '192k') */
  audioBitrate?: string;
}

/**
 * Default composition configuration for previews.
 */
export const DEFAULT_PREVIEW_CONFIG: CompositionConfig = {
  preset: 'ultrafast',
  transition: 'fade',
  transitionDuration: 0.3,
  audioMode: 'mute',
  outputWidth: 720,
  outputFps: 30,
  videoBitrate: '2M',
  audioBitrate: '128k',
};

/**
 * Default composition configuration for final exports.
 */
export const DEFAULT_EXPORT_CONFIG: CompositionConfig = {
  preset: 'medium',
  transition: 'fade',
  transitionDuration: 0.3,
  audioMode: 'duck',
  duckingLevel: 0.2,
  outputWidth: 1080,
  outputFps: 30,
  videoBitrate: '8M',
  audioBitrate: '192k',
};

/**
 * Result of an FFmpeg composition operation.
 */
export interface FFmpegResult {
  /** Whether the operation succeeded */
  success: boolean;
  /** Output file URI on success */
  outputUri?: string;
  /** Duration of processing in milliseconds */
  processingTimeMs?: number;
  /** Error details on failure */
  error?: FFmpegError;
  /** FFmpeg return code */
  returnCode?: number;
  /** FFmpeg execution logs */
  logs?: string;
}

/**
 * FFmpeg error details.
 */
export interface FFmpegError {
  /** Error code */
  code: FFmpegErrorCode;
  /** Human-readable error message */
  message: string;
  /** Original error/stack trace */
  originalError?: unknown;
}

/**
 * Enum of possible FFmpeg error codes.
 */
export enum FFmpegErrorCode {
  INVALID_INPUT = 'INVALID_INPUT',
  INVALID_BEAT_MAP = 'INVALID_BEAT_MAP',
  INVALID_CONFIG = 'INVALID_CONFIG',
  EXECUTION_FAILED = 'EXECUTION_FAILED',
  OUTPUT_WRITE_FAILED = 'OUTPUT_WRITE_FAILED',
  CANCELLED = 'CANCELLED',
  UNKNOWN = 'UNKNOWN',
}

/**
 * Clip segment after calculating trim points for beat synchronization.
 */
export interface ClipSegment {
  /** Index of the source asset */
  assetIndex: number;
  /** Source video URI */
  uri: string;
  /** Start time in the source video */
  startTime: number;
  /** End time in the source video */
  endTime: number;
  /** Duration of this segment */
  duration: number;
  /** Target beat timestamp this segment aligns to */
  targetBeat: number;
}
