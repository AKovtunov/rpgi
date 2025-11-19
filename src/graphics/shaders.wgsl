struct Uniforms {
    modelViewProjection: mat4x4f,
    color: vec4f,
}

@group(0) @binding(0) var<uniform> uniforms: Uniforms;

struct VertexInput {
    @location(0) position: vec3f,
    @location(1) normal: vec3f,
    @location(2) color: vec3f,
}

struct VertexOutput {
    @builtin(position) position: vec4f,
    @location(0) color: vec4f,
}

@vertex
fn vs_main(input: VertexInput) -> VertexOutput {
    var output: VertexOutput;
    output.position = uniforms.modelViewProjection * vec4f(input.position, 1.0);
    
    // Simple directional lighting
    let lightDir = normalize(vec3f(0.5, 1.0, 0.8));
    let diffuse = max(dot(input.normal, lightDir), 0.0);
    let ambient = 0.4;
    let lighting = min(diffuse + ambient, 1.0);
    
    // Mix uniform color (tint) with vertex color
    let finalColor = input.color * uniforms.color.rgb;
    
    // Distance-based Fog
    let dist = length(output.position.xyz);
    let fogStart = 50.0;
    let fogEnd = 200.0;
    let fogFactor = clamp((dist - fogStart) / (fogEnd - fogStart), 0.0, 1.0);
    let fogColor = vec3f(0.05, 0.05, 0.05); // Dark grey/black background color
    
    let colorWithFog = mix(finalColor * lighting, fogColor, fogFactor);
    
    output.color = vec4f(colorWithFog, uniforms.color.a);
    return output;
}

@fragment
fn fs_main(@location(0) color: vec4f) -> @location(0) vec4f {
    return color;
}
