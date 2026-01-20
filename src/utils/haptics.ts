/**
 * ROTT - Haptic Feedback Utilities
 * Beat-synced haptic feedback for optimal UX
 */

import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

/**
 * Haptic feedback intensity levels.
 */
export type HapticIntensity = 'light' | 'medium' | 'heavy';

/**
 * Whether haptics are available on this device.
 */
let hapticsAvailable: boolean | null = null;

/**
 * Check if haptics are available.
 */
export async function checkHapticsAvailable(): Promise<boolean> {
    if (hapticsAvailable !== null) {
        return hapticsAvailable;
    }

    // iOS always supports haptics on devices with Taptic Engine
    // Android support varies
    if (Platform.OS === 'ios') {
        hapticsAvailable = true;
    } else {
        // Android - try a light haptic and see if it works
        try {
            await Haptics.selectionAsync();
            hapticsAvailable = true;
        } catch {
            hapticsAvailable = false;
        }
    }

    return hapticsAvailable;
}

/**
 * Trigger haptic feedback for a beat impact.
 * Uses heavy impact for maximum "punch" on beat drops.
 */
export async function triggerBeatHaptic(intensity: HapticIntensity = 'heavy'): Promise<void> {
    try {
        const impactStyle = getImpactStyle(intensity);
        await Haptics.impactAsync(impactStyle);
    } catch (error) {
        // Haptics not available, fail silently
        if (__DEV__) {
            console.log('[Haptics] Failed to trigger beat haptic:', error);
        }
    }
}

/**
 * Trigger haptic feedback for UI selection.
 */
export async function triggerSelectionHaptic(): Promise<void> {
    try {
        await Haptics.selectionAsync();
    } catch {
        // Fail silently
    }
}

/**
 * Trigger haptic feedback for notifications/success.
 */
export async function triggerNotificationHaptic(
    type: 'success' | 'warning' | 'error'
): Promise<void> {
    try {
        let notificationType: Haptics.NotificationFeedbackType;

        switch (type) {
            case 'success':
                notificationType = Haptics.NotificationFeedbackType.Success;
                break;
            case 'warning':
                notificationType = Haptics.NotificationFeedbackType.Warning;
                break;
            case 'error':
                notificationType = Haptics.NotificationFeedbackType.Error;
                break;
        }

        await Haptics.notificationAsync(notificationType);
    } catch {
        // Fail silently
    }
}

/**
 * Map intensity to Haptics impact style.
 */
function getImpactStyle(intensity: HapticIntensity): Haptics.ImpactFeedbackStyle {
    switch (intensity) {
        case 'light':
            return Haptics.ImpactFeedbackStyle.Light;
        case 'medium':
            return Haptics.ImpactFeedbackStyle.Medium;
        case 'heavy':
            return Haptics.ImpactFeedbackStyle.Heavy;
    }
}

/**
 * Schedule haptic feedback at specific timestamps.
 * For beat-synced haptics during video preview.
 */
export class BeatHapticScheduler {
    private timeouts: number[] = [];
    private isRunning = false;

    /**
     * Schedule haptics for an array of beat timestamps.
     * @param timestamps - Array of timestamps in seconds
     * @param intensity - Haptic intensity for all beats
     */
    scheduleBeats(timestamps: number[], intensity: HapticIntensity = 'heavy'): void {
        this.stop(); // Clear any existing schedule
        this.isRunning = true;

        const startTime = Date.now();

        timestamps.forEach((timestamp) => {
            const delayMs = timestamp * 1000;

            const timeout = setTimeout(() => {
                if (this.isRunning) {
                    triggerBeatHaptic(intensity);
                }
            }, delayMs);

            this.timeouts.push(timeout);
        });
    }

    /**
     * Stop all scheduled haptics.
     */
    stop(): void {
        this.isRunning = false;
        this.timeouts.forEach((timeout) => clearTimeout(timeout));
        this.timeouts = [];
    }

    /**
     * Check if scheduler is currently running.
     */
    isActive(): boolean {
        return this.isRunning;
    }
}

/**
 * Singleton haptic scheduler for beat-synced playback.
 */
export const beatHapticScheduler = new BeatHapticScheduler();
