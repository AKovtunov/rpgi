struct Uniforms {
    modelViewProjection: mat4x4f,
    color: vec4f,
}

@group(0) @binding(0) var<uniform> uniforms: Uniforms;

struct VertexInput {
    @location(0) position: vec3f,
    @location(1) normal: vec3f,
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
    let ambient = 0.3;
    let lighting = min(diffuse + ambient, 1.0);
    
    output.color = vec4f(uniforms.color.rgb * lighting, uniforms.color.a);
    return output;
}

@fragment
fn fs_main(@location(0) color: vec4f) -> @location(0) vec4f {
    return color;
}
