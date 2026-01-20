/**
 * ROTT - Supabase Module Barrel Export
 */

// Client
export { supabase, isSupabaseConfigured, getSupabaseConfig } from './client';

// Types
export type {
    BeatTemplate,
    UserProfile,
    UserPreferences,
    ApiResponse,
    ApiError,
    PaginationParams,
    PaginatedResponse,
    TemplateFilters,
} from './types';

export { DEFAULT_USER_PREFERENCES, TABLES } from './types';

// Hooks
export {
    QUERY_KEYS,
    templateToBeatMap,
    useBeatTemplates,
    useBeatTemplate,
    useTrendingTemplates,
    useTrackTemplateUsage,
    useSearchTemplates,
} from './hooks';
