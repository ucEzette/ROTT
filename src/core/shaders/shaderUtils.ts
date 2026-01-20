/**
 * ROTT - Skia Shader Utilities
 * React Native Skia integration for runtime shaders
 */

import { Skia, SkRuntimeEffect } from '@shopify/react-native-skia';

// Inline shader sources (since .glsl import requires metro config)
const CRT_GRAIN_SOURCE = `
uniform float2 iResolution;
uniform float iTime;
uniform float uIntensity;
uniform float uSpeed;

float random(float2 st) {
    return fract(sin(dot(st.xy, float2(12.9898, 78.233))) * 43758.5453123);
}

float noise(float2 st) {
    float2 i = floor(st);
    float2 f = fract(st);
    float a = random(i);
    float b = random(i + float2(1.0, 0.0));
    float c = random(i + float2(0.0, 1.0));
    float d = random(i + float2(1.0, 1.0));
    float2 u = f * f * (3.0 - 2.0 * f);
    return mix(a, b, u.x) + (c - a) * u.y * (1.0 - u.x) + (d - b) * u.x * u.y;
}

half4 main(float2 fragCoord) {
    float2 uv = fragCoord / iResolution;
    float time = iTime * uSpeed;
    float2 noiseCoord = uv * 200.0 + float2(time * 10.0, time * 7.0);
    float grain = noise(noiseCoord);
    grain = (grain - 0.5) * 2.0 * uIntensity;
    
    // Scanlines
    float scanline = 1.0 - 0.1 * sin(uv.y * iResolution.y * 0.5 * 3.14159);
    
    // Vignette
    float2 center = uv - 0.5;
    float vignette = 1.0 - smoothstep(0.4, 0.8, length(center));
    
    half4 color = half4(grain, grain, grain, 0.3);
    color.a *= half(scanline * (0.7 + 0.3 * vignette));
    return color;
}
`;

const CHROMATIC_ABERRATION_SOURCE = `
uniform float2 iResolution;
uniform float uIntensity;
uniform float uBeatImpact;
uniform float2 uDirection;
uniform shader image;

half4 main(float2 fragCoord) {
    float2 uv = fragCoord / iResolution;
    float2 center = uv - 0.5;
    float dist = length(center);
    
    float edgeMultiplier = smoothstep(0.0, 0.7, dist);
    float offset = uIntensity * 0.02 * edgeMultiplier * (1.0 + uBeatImpact * 3.0);
    
    float2 dir = normalize(uDirection + float2(0.001, 0.001));
    float2 offsetVec = dir * offset * iResolution;
    
    float2 redCoord = clamp(fragCoord + offsetVec, float2(0.0), iResolution);
    float2 blueCoord = clamp(fragCoord - offsetVec, float2(0.0), iResolution);
    
    half4 redSample = image.eval(redCoord);
    half4 greenSample = image.eval(fragCoord);
    half4 blueSample = image.eval(blueCoord);
    
    return half4(redSample.r, greenSample.g, blueSample.b, greenSample.a);
}
`;

/**
 * Compiled shader cache.
 */
interface ShaderCache {
    crtGrain?: SkRuntimeEffect;
    chromaticAberration?: SkRuntimeEffect;
}

const shaderCache: ShaderCache = {};

/**
 * Compile and cache the CRT Grain shader.
 */
export function getCrtGrainShader(): SkRuntimeEffect {
    if (!shaderCache.crtGrain) {
        const effect = Skia.RuntimeEffect.Make(CRT_GRAIN_SOURCE);
        if (!effect) {
            throw new Error('Failed to compile CRT Grain shader');
        }
        shaderCache.crtGrain = effect;
    }
    return shaderCache.crtGrain;
}

/**
 * Compile and cache the Chromatic Aberration shader.
 */
export function getChromaticAberrationShader(): SkRuntimeEffect {
    if (!shaderCache.chromaticAberration) {
        const effect = Skia.RuntimeEffect.Make(CHROMATIC_ABERRATION_SOURCE);
        if (!effect) {
            throw new Error('Failed to compile Chromatic Aberration shader');
        }
        shaderCache.chromaticAberration = effect;
    }
    return shaderCache.chromaticAberration;
}

/**
 * Create uniforms for CRT Grain shader.
 */
export interface CrtGrainUniforms {
    iResolution: [number, number];
    iTime: number;
    uIntensity: number;
    uSpeed: number;
}

export function createCrtGrainUniforms(
    width: number,
    height: number,
    time: number,
    intensity: number = 0.15,
    speed: number = 1.0
): CrtGrainUniforms {
    return {
        iResolution: [width, height],
        iTime: time,
        uIntensity: Math.max(0, Math.min(1, intensity)),
        uSpeed: Math.max(0.1, Math.min(5, speed)),
    };
}

/**
 * Create uniforms for Chromatic Aberration shader.
 */
export interface ChromaticAberrationUniforms {
    iResolution: [number, number];
    uIntensity: number;
    uBeatImpact: number;
    uDirection: [number, number];
}

export function createChromaticAberrationUniforms(
    width: number,
    height: number,
    intensity: number = 0.3,
    beatImpact: number = 0.0,
    direction: [number, number] = [1, 0]
): ChromaticAberrationUniforms {
    return {
        iResolution: [width, height],
        uIntensity: Math.max(0, Math.min(1, intensity)),
        uBeatImpact: Math.max(0, Math.min(1, beatImpact)),
        uDirection: direction,
    };
}

/**
 * Clear shader cache.
 */
export function clearShaderCache(): void {
    shaderCache.crtGrain = undefined;
    shaderCache.chromaticAberration = undefined;
}
