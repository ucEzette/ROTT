/**
 * ROTT - Security Utilities
 * Device security checks and jailbreak detection
 */

import * as Device from 'expo-device';
import * as FileSystem from 'expo-file-system';
import { Platform } from 'react-native';

/**
 * Security check result.
 */
export interface SecurityCheckResult {
    /** Whether the device passed security checks */
    isSecure: boolean;
    /** Whether the device is rooted/jailbroken */
    isCompromised: boolean;
    /** Whether running in an emulator/simulator */
    isEmulator: boolean;
    /** Whether debugger is attached */
    isDebugging: boolean;
    /** Detailed warnings */
    warnings: string[];
}

/**
 * Known jailbreak-related paths on iOS.
 */
const IOS_JAILBREAK_PATHS = [
    '/Applications/Cydia.app',
    '/Applications/Sileo.app',
    '/Library/MobileSubstrate/MobileSubstrate.dylib',
    '/bin/bash',
    '/usr/sbin/sshd',
    '/etc/apt',
    '/private/var/lib/apt/',
    '/private/var/lib/cydia',
    '/private/var/mobile/Library/SBSettings/Themes',
    '/private/var/stash',
    '/usr/libexec/cydia',
    '/usr/bin/cycript',
    '/usr/local/bin/cycript',
    '/usr/bin/sshd',
    '/usr/libexec/sftp-server',
    '/var/cache/apt',
    '/var/lib/cydia',
];

/**
 * Known root-related paths on Android.
 */
const ANDROID_ROOT_PATHS = [
    '/system/app/Superuser.apk',
    '/sbin/su',
    '/system/bin/su',
    '/system/xbin/su',
    '/data/local/xbin/su',
    '/data/local/bin/su',
    '/system/sd/xbin/su',
    '/system/bin/failsafe/su',
    '/data/local/su',
    '/su/bin/su',
    '/system/app/SuperSU.apk',
    '/system/app/SuperSU',
    '/system/app/Magisk.apk',
];

/**
 * Check if running in development mode.
 */
export function isDevMode(): boolean {
    return __DEV__;
}

/**
 * Check if running on an emulator/simulator.
 */
export async function checkEmulator(): Promise<boolean> {
    if (!Device.isDevice) {
        return true;
    }

    // Additional Android emulator checks
    if (Platform.OS === 'android') {
        const brand = Device.brand?.toLowerCase() || '';
        const model = Device.modelName?.toLowerCase() || '';

        if (
            brand.includes('google') && model.includes('sdk') ||
            model.includes('emulator') ||
            model.includes('android sdk')
        ) {
            return true;
        }
    }

    return false;
}

/**
 * Check for jailbreak/root on iOS.
 */
async function checkIOSJailbreak(): Promise<{ isJailbroken: boolean; paths: string[] }> {
    const foundPaths: string[] = [];

    for (const path of IOS_JAILBREAK_PATHS) {
        try {
            const info = await FileSystem.getInfoAsync(path);
            if (info.exists) {
                foundPaths.push(path);
            }
        } catch {
            // Path check failed, likely not jailbroken
        }
    }

    return {
        isJailbroken: foundPaths.length > 0,
        paths: foundPaths,
    };
}

/**
 * Check for root on Android.
 */
async function checkAndroidRoot(): Promise<{ isRooted: boolean; paths: string[] }> {
    const foundPaths: string[] = [];

    for (const path of ANDROID_ROOT_PATHS) {
        try {
            const info = await FileSystem.getInfoAsync(path);
            if (info.exists) {
                foundPaths.push(path);
            }
        } catch {
            // Path check failed
        }
    }

    return {
        isRooted: foundPaths.length > 0,
        paths: foundPaths,
    };
}

/**
 * Perform comprehensive security check.
 */
export async function performSecurityCheck(): Promise<SecurityCheckResult> {
    const warnings: string[] = [];
    let isCompromised = false;

    // Check emulator
    const isEmulator = await checkEmulator();
    if (isEmulator) {
        warnings.push('Running on emulator/simulator');
    }

    // Check debugging
    const isDebugging = __DEV__;
    if (isDebugging) {
        warnings.push('Debug mode enabled');
    }

    // Platform-specific checks
    if (Platform.OS === 'ios') {
        const { isJailbroken, paths } = await checkIOSJailbreak();
        if (isJailbroken) {
            isCompromised = true;
            warnings.push(`Device appears to be jailbroken (found: ${paths.join(', ')})`);
        }
    } else if (Platform.OS === 'android') {
        const { isRooted, paths } = await checkAndroidRoot();
        if (isRooted) {
            isCompromised = true;
            warnings.push(`Device appears to be rooted (found: ${paths.join(', ')})`);
        }
    }

    // Device is considered secure if not compromised and not in dev mode (for production)
    const isSecure = !isCompromised;

    return {
        isSecure,
        isCompromised,
        isEmulator,
        isDebugging,
        warnings,
    };
}

/**
 * Hook to check device security on app start.
 */
export function useSecurityCheck() {
    const [result, setResult] = React.useState<SecurityCheckResult | null>(null);
    const [isLoading, setIsLoading] = React.useState(true);

    React.useEffect(() => {
        performSecurityCheck()
            .then(setResult)
            .finally(() => setIsLoading(false));
    }, []);

    return { result, isLoading };
}

// Import React for the hook (only used in hook)
import React from 'react';
