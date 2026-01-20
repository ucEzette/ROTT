/**
 * ROTT - Scoring Algorithm
 * Pure functions for calculating asset curation scores
 */

import type { Asset } from 'expo-media-library';
import type {
    CurationWeights,
    DurationSweetSpot,
    ScoredAsset,
} from './types';
import {
    DEFAULT_CURATION_WEIGHTS,
    DEFAULT_DURATION_SWEET_SPOT,
} from './types';

/**
 * Calculate freshness score based on creation date.
 * More recent = higher score.
 * 
 * @param creationTime - Asset creation timestamp (ms)
 * @param maxAgeDays - Maximum age to consider (older = 0 score)
 * @returns Score from 0 to 1
 */
export function calculateFreshnessScore(
    creationTime: number,
    maxAgeDays: number = 365
): number {
    const now = Date.now();
    const ageMs = now - creationTime;
    const maxAgeMs = maxAgeDays * 24 * 60 * 60 * 1000;

    if (ageMs <= 0) return 1; // Future date (shouldn't happen)
    if (ageMs >= maxAgeMs) return 0; // Too old

    // Linear decay with slight exponential boost for very recent
    const linearScore = 1 - (ageMs / maxAgeMs);

    // Boost recent items (last 7 days get extra score)
    const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
    if (ageMs < sevenDaysMs) {
        const recentBoost = 0.2 * (1 - (ageMs / sevenDaysMs));
        return Math.min(1, linearScore + recentBoost);
    }

    return linearScore;
}

/**
 * Calculate media type score.
 * Video > Photo for this app's use case.
 * 
 * @param mediaType - 'video' or 'photo'
 * @returns Score from 0 to 1
 */
export function calculateMediaTypeScore(mediaType: string): number {
    switch (mediaType.toLowerCase()) {
        case 'video':
            return 1.0;
        case 'photo':
            return 0.3; // Photos can still be used but videos preferred
        default:
            return 0.1;
    }
}

/**
 * Calculate duration score based on sweet spot.
 * Assets within sweet spot get highest score.
 * 
 * @param duration - Asset duration in seconds
 * @param sweetSpot - Preferred duration range
 * @returns Score from 0 to 1
 */
export function calculateDurationScore(
    duration: number,
    sweetSpot: DurationSweetSpot = DEFAULT_DURATION_SWEET_SPOT
): number {
    if (duration <= 0) return 0;

    const { min, max } = sweetSpot;

    // Perfect score if within sweet spot
    if (duration >= min && duration <= max) {
        return 1.0;
    }

    // Too short - penalize
    if (duration < min) {
        // Scale from 0.3 at 0s to 1.0 at min
        return 0.3 + (0.7 * (duration / min));
    }

    // Too long - gradual penalty
    // From 1.0 at max to 0.2 at 3x max
    const overMax = duration - max;
    const maxOverage = max * 2; // At 3x sweet spot max, score is 0.2
    const penalty = Math.min(overMax / maxOverage, 1) * 0.8;
    return Math.max(0.2, 1.0 - penalty);
}

/**
 * Calculate face detection score.
 * Assets with faces are preferred for social content.
 * 
 * @param hasFaces - Whether faces were detected
 * @param faceCount - Number of faces detected
 * @returns Score from 0 to 1
 */
export function calculateFaceScore(
    hasFaces: boolean,
    faceCount: number = 0
): number {
    if (!hasFaces || faceCount === 0) {
        return 0.3; // Base score for no faces (still usable)
    }

    // 1 face = 0.8, 2-3 faces = 1.0, 4+ = 0.9 (too crowded)
    if (faceCount === 1) return 0.8;
    if (faceCount <= 3) return 1.0;
    return 0.9;
}

/**
 * Calculate overall curation score for an asset.
 * Combines all scoring factors with weights.
 */
export function calculateAssetScore(
    asset: Asset,
    weights: CurationWeights = DEFAULT_CURATION_WEIGHTS,
    sweetSpot: DurationSweetSpot = DEFAULT_DURATION_SWEET_SPOT,
    maxAgeDays: number = 365,
    faceData?: { hasFaces: boolean; faceCount: number }
): ScoredAsset {
    // Individual scores
    const freshnessScore = calculateFreshnessScore(asset.creationTime, maxAgeDays);
    const mediaTypeScore = calculateMediaTypeScore(asset.mediaType);
    const durationScore = calculateDurationScore(asset.duration, sweetSpot);
    const faceScore = faceData
        ? calculateFaceScore(faceData.hasFaces, faceData.faceCount)
        : 0.5; // Neutral if no face detection

    // Weighted combination
    const totalWeight =
        weights.freshness +
        weights.mediaType +
        weights.durationSweetSpot +
        weights.faceDetection;

    const weightedScore = (
        (freshnessScore * weights.freshness) +
        (mediaTypeScore * weights.mediaType) +
        (durationScore * weights.durationSweetSpot) +
        (faceScore * weights.faceDetection)
    ) / totalWeight;

    return {
        asset,
        score: weightedScore,
        scoreBreakdown: {
            freshness: freshnessScore,
            mediaType: mediaTypeScore,
            durationSweetSpot: durationScore,
            faceDetection: faceScore,
        },
        hasFaces: faceData?.hasFaces,
        faceCount: faceData?.faceCount,
    };
}

/**
 * Sort assets by score and return top N.
 */
export function rankAssets(
    scoredAssets: ScoredAsset[],
    topN: number
): ScoredAsset[] {
    return [...scoredAssets]
        .sort((a, b) => b.score - a.score)
        .slice(0, topN);
}

/**
 * Filter assets by basic criteria before scoring.
 */
export function preFilterAssets(
    assets: Asset[],
    minDuration: number,
    maxDuration: number,
    maxAgeDays: number
): Asset[] {
    const now = Date.now();
    const maxAgeMs = maxAgeDays * 24 * 60 * 60 * 1000;
    const cutoffTime = now - maxAgeMs;

    return assets.filter((asset) => {
        // Filter by age
        if (asset.creationTime < cutoffTime) return false;

        // Filter by duration (videos only)
        if (asset.mediaType === 'video') {
            if (asset.duration < minDuration) return false;
            if (asset.duration > maxDuration) return false;
        }

        return true;
    });
}
