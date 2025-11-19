struct Uniforms {
    offset: vec2f,
    scale: f32,
    color: vec4f,
}

@group(0) @binding(0) var<uniform> uniforms: Uniforms;

@vertex
fn vs_main(@builtin(vertex_index) vertexIndex : u32) -> @builtin(position) vec4f {
    var pos = array<vec2f, 3>(
        vec2f( 0.0,  0.1),
        vec2f(-0.1, -0.1),
        vec2f( 0.1, -0.1)
    );

    let p = (pos[vertexIndex] * uniforms.scale) + uniforms.offset;
    return vec4f(p, 0.0, 1.0);
}

@fragment
fn fs_main() -> @location(0) vec4f {
    return uniforms.color;
}
