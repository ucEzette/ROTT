/**
 * ROTT - Curation Module Barrel Export
 */

// Types
export type {
    CurationWeights,
    DurationSweetSpot,
    CurationConfig,
    ScoredAsset,
    CurationResult,
    CurationProgressCallback,
} from './types';

export {
    DEFAULT_CURATION_WEIGHTS,
    DEFAULT_DURATION_SWEET_SPOT,
    DEFAULT_CURATION_CONFIG,
} from './types';

// Scoring functions (pure)
export {
    calculateFreshnessScore,
    calculateMediaTypeScore,
    calculateDurationScore,
    calculateFaceScore,
    calculateAssetScore,
    rankAssets,
    preFilterAssets,
} from './scoring';

// Service
export {
    MediaCurationService,
    mediaCurationService,
} from './MediaCurationService';
