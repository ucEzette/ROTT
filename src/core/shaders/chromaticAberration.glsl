/**
 * ROTT - Chromatic Aberration Shader (GLSL)
 * RGB channel separation effect triggered on beat impacts
 * 
 * Creates the classic "glitch" look by offsetting color channels.
 */

uniform float2 iResolution;      // Viewport resolution
uniform float uIntensity;        // Aberration intensity (0.0 - 1.0)
uniform float uBeatImpact;       // Beat impact multiplier (pulses on beat)
uniform float2 uDirection;       // Direction of aberration
uniform shader image;            // Input image/video

// Barrel distortion for CRT curvature feel
float2 barrelDistort(float2 uv, float strength) {
    float2 center = uv - 0.5;
    float dist = length(center);
    float distPow = pow(dist, 2.0);
    float2 distorted = uv + center * distPow * strength;
    return distorted;
}

half4 main(float2 fragCoord) {
    // Normalized coordinates
    float2 uv = fragCoord / iResolution;
    
    // Calculate aberration offset based on distance from center
    float2 center = uv - 0.5;
    float dist = length(center);
    
    // Aberration increases toward edges
    float edgeMultiplier = smoothstep(0.0, 0.7, dist);
    
    // Base offset with beat impact
    float offset = uIntensity * 0.02 * edgeMultiplier;
    offset *= (1.0 + uBeatImpact * 3.0); // Triple on beat
    
    // Direction (normalized)
    float2 dir = normalize(uDirection + float2(0.001, 0.001)); // Prevent zero
    float2 offsetVec = dir * offset * iResolution;
    
    // Sample each channel with offset
    // Red shifts one way, blue the other, green stays centered
    float2 redCoord = fragCoord + offsetVec;
    float2 greenCoord = fragCoord;
    float2 blueCoord = fragCoord - offsetVec;
    
    // Clamp to valid range
    redCoord = clamp(redCoord, float2(0.0), iResolution);
    blueCoord = clamp(blueCoord, float2(0.0), iResolution);
    
    // Sample channels
    half4 redSample = image.eval(redCoord);
    half4 greenSample = image.eval(greenCoord);
    half4 blueSample = image.eval(blueCoord);
    
    // Combine channels
    half4 color = half4(
        redSample.r,
        greenSample.g,
        blueSample.b,
        greenSample.a
    );
    
    // Add subtle glow on beat impact
    if (uBeatImpact > 0.0) {
        float glowIntensity = uBeatImpact * 0.15;
        color.rgb = mix(color.rgb, half3(1.0), half(glowIntensity * edgeMultiplier));
    }
    
    return color;
}
