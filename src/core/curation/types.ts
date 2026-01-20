/**
 * ROTT - Smart Curation Engine
 * Type Definitions
 */

import type { Asset } from 'expo-media-library';

/**
 * Scoring weights for media curation.
 */
export interface CurationWeights {
    /** Weight for freshness (0-1, higher = more recent preferred) */
    freshness: number;
    /** Weight for media type (video preferred over photo) */
    mediaType: number;
    /** Weight for duration being in sweet spot (1.5s - 5s) */
    durationSweetSpot: number;
    /** Weight for face detection (content with faces preferred) */
    faceDetection: number;
}

/**
 * Default curation weights.
 */
export const DEFAULT_CURATION_WEIGHTS: CurationWeights = {
    freshness: 0.3,
    mediaType: 0.25,
    durationSweetSpot: 0.25,
    faceDetection: 0.2,
};

/**
 * Duration range that scores highest.
 */
export interface DurationSweetSpot {
    /** Minimum preferred duration in seconds */
    min: number;
    /** Maximum preferred duration in seconds */
    max: number;
}

/**
 * Default sweet spot (1.5s - 5s per spec).
 */
export const DEFAULT_DURATION_SWEET_SPOT: DurationSweetSpot = {
    min: 1.5,
    max: 5.0,
};

/**
 * Configuration for media curation.
 */
export interface CurationConfig {
    /** Scoring weights */
    weights: CurationWeights;
    /** Duration sweet spot range */
    durationSweetSpot: DurationSweetSpot;
    /** Maximum age of assets to consider (in days) */
    maxAgeDays: number;
    /** Minimum asset duration to consider (seconds) */
    minDuration: number;
    /** Maximum asset duration to consider (seconds) */
    maxDuration: number;
    /** Page size for batch loading (prevent OOM) */
    pageSize: number;
    /** Maximum total assets to analyze */
    maxAssets: number;
}

/**
 * Default curation configuration.
 */
export const DEFAULT_CURATION_CONFIG: CurationConfig = {
    weights: DEFAULT_CURATION_WEIGHTS,
    durationSweetSpot: DEFAULT_DURATION_SWEET_SPOT,
    maxAgeDays: 365, // Last year
    minDuration: 0.5,
    maxDuration: 60,
    pageSize: 50, // Batch size to prevent OOM
    maxAssets: 500, // Cap total analyzed
};

/**
 * Scored media asset with curation score.
 */
export interface ScoredAsset {
    /** Original expo-media-library asset */
    asset: Asset;
    /** Overall curation score (0-1) */
    score: number;
    /** Breakdown of individual scores */
    scoreBreakdown: {
        freshness: number;
        mediaType: number;
        durationSweetSpot: number;
        faceDetection: number;
    };
    /** Whether faces were detected */
    hasFaces?: boolean;
    /** Number of faces detected */
    faceCount?: number;
}

/**
 * Result of curation process.
 */
export interface CurationResult {
    /** Top scored assets */
    assets: ScoredAsset[];
    /** Total assets analyzed */
    totalAnalyzed: number;
    /** Processing time in milliseconds */
    processingTimeMs: number;
    /** Whether face detection was used */
    usedFaceDetection: boolean;
}

/**
 * Progress callback during curation.
 */
export type CurationProgressCallback = (progress: {
    /** Current phase */
    phase: 'loading' | 'scoring' | 'detecting_faces' | 'ranking';
    /** Progress within phase (0-1) */
    progress: number;
    /** Assets processed so far */
    assetsProcessed: number;
    /** Total assets to process */
    totalAssets: number;
}) => void;
