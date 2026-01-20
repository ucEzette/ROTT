/**
 * ROTT - Beat Template Hooks
 * React Query hooks for fetching and caching beat templates
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase, isSupabaseConfigured } from './client';
import type {
    BeatTemplate,
    TemplateFilters,
    PaginatedResponse,
    PaginationParams,
} from './types';
import { TABLES } from './types';
import type { BeatMap } from '@/core/ffmpeg/types';

// Query keys for cache management
export const QUERY_KEYS = {
    beatTemplates: 'beat-templates',
    beatTemplate: 'beat-template',
    trendingTemplates: 'trending-templates',
    favoriteTemplates: 'favorite-templates',
} as const;

/**
 * Convert database BeatTemplate to FFmpeg BeatMap.
 */
export function templateToBeatMap(template: BeatTemplate): BeatMap {
    return {
        templateId: template.id,
        audioUrl: template.audio_url,
        beatTimestamps: template.beat_timestamps,
        totalDuration: template.total_duration,
    };
}

/**
 * Fetch paginated beat templates with filters.
 */
async function fetchTemplates(
    filters: TemplateFilters = {},
    pagination: PaginationParams = { page: 1, limit: 20 }
): Promise<PaginatedResponse<BeatTemplate>> {
    if (!isSupabaseConfigured()) {
        throw new Error('Supabase is not configured');
    }

    let query = supabase
        .from(TABLES.BEAT_TEMPLATES)
        .select('*', { count: 'exact' });

    // Apply filters
    if (filters.category) {
        query = query.eq('category', filters.category);
    }

    if (filters.isPremium !== undefined) {
        query = query.eq('is_premium', filters.isPremium);
    }

    if (filters.minDuration) {
        query = query.gte('total_duration', filters.minDuration);
    }

    if (filters.maxDuration) {
        query = query.lte('total_duration', filters.maxDuration);
    }

    if (filters.tags && filters.tags.length > 0) {
        query = query.overlaps('tags', filters.tags);
    }

    if (filters.search) {
        query = query.ilike('name', `%${filters.search}%`);
    }

    // Apply pagination
    const offset = (pagination.page - 1) * pagination.limit;
    query = query.range(offset, offset + pagination.limit - 1);

    // Sort by usage/trending
    query = query.order('usage_count', { ascending: false });

    const { data, error, count } = await query;

    if (error) {
        throw new Error(`Failed to fetch templates: ${error.message}`);
    }

    return {
        items: data || [],
        total: count || 0,
        page: pagination.page,
        limit: pagination.limit,
        hasMore: (count || 0) > offset + (data?.length || 0),
    };
}

/**
 * Fetch a single template by ID.
 */
async function fetchTemplateById(id: string): Promise<BeatTemplate | null> {
    if (!isSupabaseConfigured()) {
        throw new Error('Supabase is not configured');
    }

    const { data, error } = await supabase
        .from(TABLES.BEAT_TEMPLATES)
        .select('*')
        .eq('id', id)
        .single();

    if (error) {
        if (error.code === 'PGRST116') {
            return null; // Not found
        }
        throw new Error(`Failed to fetch template: ${error.message}`);
    }

    return data;
}

/**
 * Fetch trending templates (most used).
 */
async function fetchTrendingTemplates(limit: number = 10): Promise<BeatTemplate[]> {
    if (!isSupabaseConfigured()) {
        throw new Error('Supabase is not configured');
    }

    const { data, error } = await supabase
        .from(TABLES.BEAT_TEMPLATES)
        .select('*')
        .order('usage_count', { ascending: false })
        .limit(limit);

    if (error) {
        throw new Error(`Failed to fetch trending templates: ${error.message}`);
    }

    return data || [];
}

/**
 * Increment usage count for a template.
 */
async function incrementUsageCount(templateId: string): Promise<void> {
    if (!isSupabaseConfigured()) {
        return;
    }

    const { error } = await supabase.rpc('increment_usage_count', {
        template_id: templateId,
    });

    if (error) {
        console.warn('Failed to increment usage count:', error);
    }
}

// ============ React Query Hooks ============

/**
 * Hook to fetch paginated beat templates.
 */
export function useBeatTemplates(
    filters: TemplateFilters = {},
    pagination: PaginationParams = { page: 1, limit: 20 }
) {
    return useQuery({
        queryKey: [QUERY_KEYS.beatTemplates, filters, pagination],
        queryFn: () => fetchTemplates(filters, pagination),
        staleTime: 5 * 60 * 1000, // 5 minutes
        gcTime: 30 * 60 * 1000, // 30 minutes (formerly cacheTime)
        enabled: isSupabaseConfigured(),
    });
}

/**
 * Hook to fetch a single template by ID.
 */
export function useBeatTemplate(id: string | undefined) {
    return useQuery({
        queryKey: [QUERY_KEYS.beatTemplate, id],
        queryFn: () => fetchTemplateById(id!),
        enabled: Boolean(id) && isSupabaseConfigured(),
        staleTime: 10 * 60 * 1000, // 10 minutes
    });
}

/**
 * Hook to fetch trending templates.
 */
export function useTrendingTemplates(limit: number = 10) {
    return useQuery({
        queryKey: [QUERY_KEYS.trendingTemplates, limit],
        queryFn: () => fetchTrendingTemplates(limit),
        staleTime: 2 * 60 * 1000, // 2 minutes (more frequent for trending)
        enabled: isSupabaseConfigured(),
    });
}

/**
 * Hook to track template usage.
 */
export function useTrackTemplateUsage() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (templateId: string) => incrementUsageCount(templateId),
        onSuccess: () => {
            // Invalidate trending cache after usage
            queryClient.invalidateQueries({ queryKey: [QUERY_KEYS.trendingTemplates] });
        },
    });
}

/**
 * Hook to search templates.
 */
export function useSearchTemplates(search: string, enabled: boolean = true) {
    return useQuery({
        queryKey: [QUERY_KEYS.beatTemplates, 'search', search],
        queryFn: () => fetchTemplates({ search }, { page: 1, limit: 20 }),
        enabled: enabled && search.length >= 2 && isSupabaseConfigured(),
        staleTime: 60 * 1000, // 1 minute
    });
}
