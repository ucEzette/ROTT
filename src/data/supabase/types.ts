/**
 * ROTT - Supabase Types
 * Database schema types for backend integration
 */

/**
 * Beat Template stored in Supabase.
 * These are fetched and cached locally for offline use.
 */
export interface BeatTemplate {
    id: string;
    name: string;
    description?: string;
    /** URL to the audio file (CDN) */
    audio_url: string;
    /** Array of beat timestamps in seconds */
    beat_timestamps: number[];
    /** Total duration of the audio in seconds */
    total_duration: number;
    /** Preview image URL */
    thumbnail_url?: string;
    /** Category for filtering */
    category: string;
    /** Tags for search */
    tags: string[];
    /** Whether this is a premium template */
    is_premium: boolean;
    /** Number of times used */
    usage_count: number;
    /** Average rating (1-5) */
    average_rating?: number;
    /** Created timestamp */
    created_at: string;
    /** Updated timestamp */
    updated_at: string;
}

/**
 * User profile stored in Supabase.
 */
export interface UserProfile {
    id: string;
    email?: string;
    username?: string;
    avatar_url?: string;
    /** Whether user has premium subscription */
    is_premium: boolean;
    /** Premium expiration date */
    premium_expires_at?: string;
    /** User preferences */
    preferences: UserPreferences;
    /** Total videos created */
    videos_created: number;
    /** Created timestamp */
    created_at: string;
    /** Updated timestamp */
    updated_at: string;
}

/**
 * User preferences.
 */
export interface UserPreferences {
    /** Preferred video quality */
    export_quality: 'low' | 'medium' | 'high';
    /** Default transition style */
    default_transition: string;
    /** Enable haptic feedback */
    haptics_enabled: boolean;
    /** Default audio mode */
    default_audio_mode: 'mute' | 'duck' | 'mix';
}

/**
 * Default user preferences.
 */
export const DEFAULT_USER_PREFERENCES: UserPreferences = {
    export_quality: 'high',
    default_transition: 'fade',
    haptics_enabled: true,
    default_audio_mode: 'duck',
};

/**
 * API response wrapper.
 */
export interface ApiResponse<T> {
    data: T | null;
    error: ApiError | null;
}

/**
 * API error structure.
 */
export interface ApiError {
    code: string;
    message: string;
    details?: unknown;
}

/**
 * Pagination parameters.
 */
export interface PaginationParams {
    page: number;
    limit: number;
}

/**
 * Paginated response.
 */
export interface PaginatedResponse<T> {
    items: T[];
    total: number;
    page: number;
    limit: number;
    hasMore: boolean;
}

/**
 * Template filter options.
 */
export interface TemplateFilters {
    category?: string;
    tags?: string[];
    isPremium?: boolean;
    minDuration?: number;
    maxDuration?: number;
    search?: string;
}

/**
 * Database table names.
 */
export const TABLES = {
    BEAT_TEMPLATES: 'beat_templates',
    USER_PROFILES: 'user_profiles',
    FAVORITES: 'favorites',
    USAGE_STATS: 'usage_stats',
} as const;
