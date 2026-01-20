/**
 * ROTT - Supabase Client
 * Configured Supabase client with environment variables
 */

import { createClient, SupabaseClient } from '@supabase/supabase-js';
import Constants from 'expo-constants';
import * as SecureStore from 'expo-secure-store';

// Environment variables (injected via expo-env)
const SUPABASE_URL = Constants.expoConfig?.extra?.supabaseUrl ?? process.env.EXPO_PUBLIC_SUPABASE_URL;
const SUPABASE_ANON_KEY = Constants.expoConfig?.extra?.supabaseAnonKey ?? process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
    console.warn(
        '[Supabase] Missing environment variables. Ensure EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY are set.'
    );
}

/**
 * Secure storage adapter for Supabase auth tokens.
 * Uses expo-secure-store for encrypted storage.
 */
const SecureStoreAdapter = {
    getItem: async (key: string): Promise<string | null> => {
        try {
            return await SecureStore.getItemAsync(key);
        } catch (error) {
            console.warn('[SecureStore] Failed to get item:', key, error);
            return null;
        }
    },
    setItem: async (key: string, value: string): Promise<void> => {
        try {
            await SecureStore.setItemAsync(key, value);
        } catch (error) {
            console.warn('[SecureStore] Failed to set item:', key, error);
        }
    },
    removeItem: async (key: string): Promise<void> => {
        try {
            await SecureStore.deleteItemAsync(key);
        } catch (error) {
            console.warn('[SecureStore] Failed to remove item:', key, error);
        }
    },
};

/**
 * Create Supabase client with secure storage.
 */
function createSupabaseClient(): SupabaseClient {
    return createClient(
        SUPABASE_URL || 'https://placeholder.supabase.co',
        SUPABASE_ANON_KEY || 'placeholder-key',
        {
            auth: {
                storage: SecureStoreAdapter,
                autoRefreshToken: true,
                persistSession: true,
                detectSessionInUrl: false,
            },
        }
    );
}

/**
 * Singleton Supabase client instance.
 */
export const supabase = createSupabaseClient();

/**
 * Check if Supabase is properly configured.
 */
export function isSupabaseConfigured(): boolean {
    return Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
}

/**
 * Get the current Supabase configuration (for debugging).
 */
export function getSupabaseConfig() {
    return {
        url: SUPABASE_URL ? `${SUPABASE_URL.substring(0, 20)}...` : 'not set',
        hasKey: Boolean(SUPABASE_ANON_KEY),
    };
}
