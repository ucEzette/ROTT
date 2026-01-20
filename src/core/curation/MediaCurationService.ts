/**
 * ROTT - Media Curation Service
 * Smart on-device media selection with batch loading
 */

import * as MediaLibrary from 'expo-media-library';
import type { Asset, AssetsOptions } from 'expo-media-library';

import type {
    CurationConfig,
    CurationResult,
    ScoredAsset,
    CurationProgressCallback,
} from './types';
import { DEFAULT_CURATION_CONFIG } from './types';
import {
    calculateAssetScore,
    preFilterAssets,
    rankAssets,
} from './scoring';

/**
 * Media Curation Service
 * Fetches and scores media library assets for optimal video composition.
 * All processing happens on-device - no media is ever uploaded.
 */
export class MediaCurationService {
    private config: CurationConfig;

    constructor(config: Partial<CurationConfig> = {}) {
        this.config = { ...DEFAULT_CURATION_CONFIG, ...config };
    }

    /**
     * Request media library permissions.
     * @returns Whether permission was granted
     */
    async requestPermissions(): Promise<boolean> {
        const { status } = await MediaLibrary.requestPermissionsAsync();
        return status === 'granted';
    }

    /**
     * Check if we have media library permissions.
     */
    async hasPermissions(): Promise<boolean> {
        const { status } = await MediaLibrary.getPermissionsAsync();
        return status === 'granted';
    }

    /**
     * Curate media assets and return top-scored items.
     * Uses pagination to prevent OOM on large libraries.
     */
    async curateAssets(
        count: number,
        onProgress?: CurationProgressCallback
    ): Promise<CurationResult> {
        const startTime = Date.now();

        // Check permissions
        const hasPermission = await this.hasPermissions();
        if (!hasPermission) {
            throw new Error('Media library permission not granted');
        }

        // Phase 1: Load assets with pagination
        onProgress?.({
            phase: 'loading',
            progress: 0,
            assetsProcessed: 0,
            totalAssets: 0,
        });

        const allAssets = await this.loadAssetsWithPagination(onProgress);

        // Phase 2: Pre-filter assets
        const filteredAssets = preFilterAssets(
            allAssets,
            this.config.minDuration,
            this.config.maxDuration,
            this.config.maxAgeDays
        );

        // Phase 3: Score assets
        onProgress?.({
            phase: 'scoring',
            progress: 0,
            assetsProcessed: 0,
            totalAssets: filteredAssets.length,
        });

        const scoredAssets: ScoredAsset[] = [];

        for (let i = 0; i < filteredAssets.length; i++) {
            const asset = filteredAssets[i];

            // Calculate score (face detection done separately if enabled)
            const scored = calculateAssetScore(
                asset,
                this.config.weights,
                this.config.durationSweetSpot,
                this.config.maxAgeDays
            );

            scoredAssets.push(scored);

            // Report progress every 10 assets
            if (i % 10 === 0) {
                onProgress?.({
                    phase: 'scoring',
                    progress: i / filteredAssets.length,
                    assetsProcessed: i,
                    totalAssets: filteredAssets.length,
                });
            }
        }

        // Phase 4: Rank and select top assets
        onProgress?.({
            phase: 'ranking',
            progress: 0.9,
            assetsProcessed: filteredAssets.length,
            totalAssets: filteredAssets.length,
        });

        const topAssets = rankAssets(scoredAssets, count);

        const processingTimeMs = Date.now() - startTime;

        onProgress?.({
            phase: 'ranking',
            progress: 1,
            assetsProcessed: filteredAssets.length,
            totalAssets: filteredAssets.length,
        });

        return {
            assets: topAssets,
            totalAnalyzed: filteredAssets.length,
            processingTimeMs,
            usedFaceDetection: false, // Will be true when face detection is integrated
        };
    }

    /**
     * Load assets from media library with pagination to prevent OOM.
     */
    private async loadAssetsWithPagination(
        onProgress?: CurationProgressCallback
    ): Promise<Asset[]> {
        const allAssets: Asset[] = [];
        let hasNextPage = true;
        let endCursor: string | undefined;
        let pageCount = 0;

        const options: AssetsOptions = {
            first: this.config.pageSize,
            mediaType: [
                MediaLibrary.MediaType.video,
                MediaLibrary.MediaType.photo,
            ],
            sortBy: [MediaLibrary.SortBy.creationTime],
        };

        while (hasNextPage && allAssets.length < this.config.maxAssets) {
            const result = await MediaLibrary.getAssetsAsync({
                ...options,
                after: endCursor,
            });

            allAssets.push(...result.assets);
            hasNextPage = result.hasNextPage;
            endCursor = result.endCursor;
            pageCount++;

            onProgress?.({
                phase: 'loading',
                progress: Math.min(allAssets.length / this.config.maxAssets, 1),
                assetsProcessed: allAssets.length,
                totalAssets: this.config.maxAssets,
            });

            // Safety check to prevent infinite loops
            if (pageCount > 100) {
                console.warn('[MediaCurationService] Max page limit reached');
                break;
            }
        }

        return allAssets.slice(0, this.config.maxAssets);
    }

    /**
     * Get curated video assets only.
     */
    async curateVideos(
        count: number,
        onProgress?: CurationProgressCallback
    ): Promise<CurationResult> {
        // Temporarily adjust weights to heavily prefer videos
        const originalWeights = { ...this.config.weights };
        this.config.weights = {
            ...this.config.weights,
            mediaType: 0.5, // Increase video preference
        };

        const result = await this.curateAssets(count * 2, onProgress);

        // Filter to videos only and restore weights
        this.config.weights = originalWeights;

        const videoAssets = result.assets.filter(
            (scored) => scored.asset.mediaType === 'video'
        );

        return {
            ...result,
            assets: videoAssets.slice(0, count),
        };
    }

    /**
     * Get recent assets without full scoring (quick preview).
     */
    async getRecentAssets(count: number = 20): Promise<Asset[]> {
        const hasPermission = await this.hasPermissions();
        if (!hasPermission) {
            throw new Error('Media library permission not granted');
        }

        const result = await MediaLibrary.getAssetsAsync({
            first: count,
            mediaType: [MediaLibrary.MediaType.video],
            sortBy: [MediaLibrary.SortBy.creationTime],
        });

        return result.assets;
    }

    /**
     * Update configuration.
     */
    updateConfig(config: Partial<CurationConfig>): void {
        this.config = { ...this.config, ...config };
    }

    /**
     * Get current configuration.
     */
    getConfig(): CurationConfig {
        return { ...this.config };
    }
}

// Export singleton instance
export const mediaCurationService = new MediaCurationService();
