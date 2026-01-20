/**
 * ROTT - Trash Effect Component
 * Combines CRT grain and chromatic aberration for the signature look
 */

import React, { useEffect, useMemo } from 'react';
import { useWindowDimensions, StyleSheet } from 'react-native';
import {
    Canvas,
    Fill,
    Shader,
    useClock,
} from '@shopify/react-native-skia';
import Animated, {
    useSharedValue,
    withSpring,
} from 'react-native-reanimated';

import { getCrtGrainShader } from './shaderUtils';

interface TrashEffectProps {
    /** Intensity of CRT grain (0-1) */
    grainIntensity?: number;
    /** Whether the effect is enabled */
    enabled?: boolean;
    /** Beat impact value (0-1, pulses on beat) */
    beatImpact?: number;
    /** Children to render under the effect */
    children?: React.ReactNode;
}

/**
 * TrashEffect Component
 * Applies real-time CRT grain shader over video preview.
 */
export function TrashEffect({
    grainIntensity = 0.15,
    enabled = true,
    beatImpact = 0,
    children,
}: TrashEffectProps) {
    const { width, height } = useWindowDimensions();
    const clock = useClock();

    // Animated beat impact for smooth transitions
    const animatedBeatImpact = useSharedValue(0);

    useEffect(() => {
        if (beatImpact > 0) {
            animatedBeatImpact.value = withSpring(beatImpact, {
                damping: 15,
                stiffness: 200,
            });
            setTimeout(() => {
                animatedBeatImpact.value = withSpring(0, {
                    damping: 10,
                    stiffness: 100,
                });
            }, 100);
        }
    }, [beatImpact, animatedBeatImpact]);

    // Memoize shader
    const crtGrainShader = useMemo(() => {
        try {
            return getCrtGrainShader();
        } catch (error) {
            console.warn('Failed to load CRT grain shader:', error);
            return null;
        }
    }, []);

    if (!enabled) {
        return <>{children}</>;
    }

    return (
        <>
            {children}
            <Canvas style={StyleSheet.absoluteFill} pointerEvents="none">
                {crtGrainShader && (
                    <Fill>
                        <Shader
                            source={crtGrainShader}
                            uniforms={{
                                iResolution: [width, height],
                                iTime: 0, // Static for now - animated clock requires Skia's useValue
                                uIntensity: grainIntensity,
                                uSpeed: 1.0,
                            }}
                        />
                    </Fill>
                )}
            </Canvas>
        </>
    );
}

/**
 * Hook for triggering beat impact effect.
 */
export function useBeatImpact() {
    const beatImpact = useSharedValue(0);

    const triggerBeat = (intensity: number = 1) => {
        'worklet';
        beatImpact.value = intensity;
        beatImpact.value = withSpring(0, {
            damping: 10,
            stiffness: 150,
        });
    };

    return {
        beatImpact,
        triggerBeat,
    };
}

export default TrashEffect;
