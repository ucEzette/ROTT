/**
 * ROTT - FFmpeg Error Classes
 * Custom error types for granular error handling
 */

import { FFmpegErrorCode } from './types';

/**
 * Base error class for FFmpeg-related errors.
 */
export class FFmpegBaseError extends Error {
    readonly code: FFmpegErrorCode;
    readonly originalError?: unknown;

    constructor(code: FFmpegErrorCode, message: string, originalError?: unknown) {
        super(message);
        this.name = 'FFmpegBaseError';
        this.code = code;
        this.originalError = originalError;

        // Maintains proper stack trace for where error was thrown (V8 only)
        const ErrorWithCapture = Error as typeof Error & { captureStackTrace?: (target: object, constructor: Function) => void };
        if (typeof ErrorWithCapture.captureStackTrace === 'function') {
            ErrorWithCapture.captureStackTrace(this, this.constructor);
        }
    }
}

/**
 * Error thrown when video asset input is invalid.
 */
export class InvalidAssetError extends FFmpegBaseError {
    readonly assetIndex?: number;
    readonly assetUri?: string;

    constructor(message: string, assetIndex?: number, assetUri?: string) {
        super(FFmpegErrorCode.INVALID_INPUT, message);
        this.name = 'InvalidAssetError';
        this.assetIndex = assetIndex;
        this.assetUri = assetUri;
    }
}

/**
 * Error thrown when beat map template is malformed.
 */
export class InvalidBeatMapError extends FFmpegBaseError {
    readonly templateId?: string;

    constructor(message: string, templateId?: string) {
        super(FFmpegErrorCode.INVALID_BEAT_MAP, message);
        this.name = 'InvalidBeatMapError';
        this.templateId = templateId;
    }
}

/**
 * Error thrown when composition configuration is invalid.
 */
export class CompositionConfigError extends FFmpegBaseError {
    readonly invalidField?: string;

    constructor(message: string, invalidField?: string) {
        super(FFmpegErrorCode.INVALID_CONFIG, message);
        this.name = 'CompositionConfigError';
        this.invalidField = invalidField;
    }
}

/**
 * Error thrown when FFmpeg execution fails.
 */
export class FFmpegExecutionError extends FFmpegBaseError {
    readonly returnCode?: number;
    readonly logs?: string;

    constructor(message: string, returnCode?: number, logs?: string, originalError?: unknown) {
        super(FFmpegErrorCode.EXECUTION_FAILED, message, originalError);
        this.name = 'FFmpegExecutionError';
        this.returnCode = returnCode;
        this.logs = logs;
    }
}

/**
 * Error thrown when output file cannot be written.
 */
export class OutputWriteError extends FFmpegBaseError {
    readonly outputPath?: string;

    constructor(message: string, outputPath?: string, originalError?: unknown) {
        super(FFmpegErrorCode.OUTPUT_WRITE_FAILED, message, originalError);
        this.name = 'OutputWriteError';
        this.outputPath = outputPath;
    }
}

/**
 * Error thrown when operation is cancelled.
 */
export class FFmpegCancelledError extends FFmpegBaseError {
    constructor(message = 'FFmpeg operation was cancelled') {
        super(FFmpegErrorCode.CANCELLED, message);
        this.name = 'FFmpegCancelledError';
    }
}
