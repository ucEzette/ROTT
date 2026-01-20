/**
 * ROTT - CRT Grain Shader (GLSL)
 * Perlin noise overlay for authentic "trash" aesthetic
 * 
 * This shader creates a dynamic film grain effect that runs at runtime,
 * eliminating the need for static PNG overlays.
 */

uniform float2 iResolution;    // Viewport resolution
uniform float iTime;           // Time for animation
uniform float uIntensity;      // Grain intensity (0.0 - 1.0)
uniform float uSpeed;          // Animation speed
uniform shader image;          // Input image/video

// Pseudo-random function
float random(float2 st) {
    return fract(sin(dot(st.xy, float2(12.9898, 78.233))) * 43758.5453123);
}

// Value noise for smoother grain
float noise(float2 st) {
    float2 i = floor(st);
    float2 f = fract(st);

    // Four corners
    float a = random(i);
    float b = random(i + float2(1.0, 0.0));
    float c = random(i + float2(0.0, 1.0));
    float d = random(i + float2(1.0, 1.0));

    // Smooth interpolation
    float2 u = f * f * (3.0 - 2.0 * f);

    return mix(a, b, u.x) +
           (c - a) * u.y * (1.0 - u.x) +
           (d - b) * u.x * u.y;
}

// Fractal Brownian Motion for multi-octave noise
float fbm(float2 st) {
    float value = 0.0;
    float amplitude = 0.5;
    float frequency = 1.0;
    
    // 4 octaves
    for (int i = 0; i < 4; i++) {
        value += amplitude * noise(st * frequency);
        frequency *= 2.0;
        amplitude *= 0.5;
    }
    
    return value;
}

// Scanline effect
float scanline(float2 uv) {
    float scanlineCount = iResolution.y * 0.5;
    float scanlineIntensity = 0.1;
    return 1.0 - scanlineIntensity * sin(uv.y * scanlineCount * 3.14159);
}

// Vignette effect
float vignette(float2 uv) {
    float2 center = uv - 0.5;
    float dist = length(center);
    return 1.0 - smoothstep(0.4, 0.8, dist);
}

half4 main(float2 fragCoord) {
    // Normalized coordinates
    float2 uv = fragCoord / iResolution;
    
    // Sample original image
    half4 color = image.eval(fragCoord);
    
    // Animated noise coordinates
    float time = iTime * uSpeed;
    float2 noiseCoord = uv * 200.0 + float2(time * 10.0, time * 7.0);
    
    // Generate grain
    float grain = fbm(noiseCoord);
    grain = (grain - 0.5) * 2.0; // Center around 0
    grain *= uIntensity;
    
    // Apply grain
    color.rgb += half3(grain, grain, grain);
    
    // CRT scanlines
    float scan = scanline(uv);
    color.rgb *= half(scan);
    
    // Vignette (subtle)
    float vig = vignette(uv);
    color.rgb *= half(0.7 + 0.3 * vig);
    
    // Slight desaturation for that vintage look
    float luminance = dot(color.rgb, half3(0.299, 0.587, 0.114));
    color.rgb = mix(half3(luminance), color.rgb, half(0.85));
    
    return color;
}
