/**
 * ROTT - Utils Module Barrel Export
 */

// Security
export {
    performSecurityCheck,
    checkEmulator,
    isDevMode,
    useSecurityCheck,
    type SecurityCheckResult,
} from './security';

// Haptics
export {
    checkHapticsAvailable,
    triggerBeatHaptic,
    triggerSelectionHaptic,
    triggerNotificationHaptic,
    BeatHapticScheduler,
    beatHapticScheduler,
    type HapticIntensity,
} from './haptics';
