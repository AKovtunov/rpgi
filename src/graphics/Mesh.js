export class Mesh {
    constructor(device, vertices) {
        this.device = device;
        this.vertexCount = vertices.length / 6; // 3 pos + 3 normal
        this.buffer = device.createBuffer({
            size: vertices.byteLength,
            usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST,
        });
        device.queue.writeBuffer(this.buffer, 0, vertices);
    }

    static createCube(device) {
        // Position (3) + Normal (3)
        // 6 faces * 2 triangles * 3 vertices = 36 vertices
        const v = [
            // Front face
            -0.5, -0.5, 0.5, 0, 0, 1,
            0.5, -0.5, 0.5, 0, 0, 1,
            0.5, 0.5, 0.5, 0, 0, 1,
            -0.5, -0.5, 0.5, 0, 0, 1,
            0.5, 0.5, 0.5, 0, 0, 1,
            -0.5, 0.5, 0.5, 0, 0, 1,

            // Back face
            -0.5, -0.5, -0.5, 0, 0, -1,
            -0.5, 0.5, -0.5, 0, 0, -1,
            0.5, 0.5, -0.5, 0, 0, -1,
            -0.5, -0.5, -0.5, 0, 0, -1,
            0.5, 0.5, -0.5, 0, 0, -1,
            0.5, -0.5, -0.5, 0, 0, -1,

            // Top face
            -0.5, 0.5, -0.5, 0, 1, 0,
            -0.5, 0.5, 0.5, 0, 1, 0,
            0.5, 0.5, 0.5, 0, 1, 0,
            -0.5, 0.5, -0.5, 0, 1, 0,
            0.5, 0.5, 0.5, 0, 1, 0,
            0.5, 0.5, -0.5, 0, 1, 0,

            // Bottom face
            -0.5, -0.5, -0.5, 0, -1, 0,
            0.5, -0.5, -0.5, 0, -1, 0,
            0.5, -0.5, 0.5, 0, -1, 0,
            -0.5, -0.5, -0.5, 0, -1, 0,
            0.5, -0.5, 0.5, 0, -1, 0,
            -0.5, -0.5, 0.5, 0, -1, 0,

            // Right face
            0.5, -0.5, -0.5, 1, 0, 0,
            0.5, 0.5, -0.5, 1, 0, 0,
            0.5, 0.5, 0.5, 1, 0, 0,
            0.5, -0.5, -0.5, 1, 0, 0,
            0.5, 0.5, 0.5, 1, 0, 0,
            0.5, -0.5, 0.5, 1, 0, 0,

            // Left face
            -0.5, -0.5, -0.5, -1, 0, 0,
            -0.5, -0.5, 0.5, -1, 0, 0,
            -0.5, 0.5, 0.5, -1, 0, 0,
            -0.5, -0.5, -0.5, -1, 0, 0,
            -0.5, 0.5, 0.5, -1, 0, 0,
            -0.5, 0.5, -0.5, -1, 0, 0,
        ];
        return new Mesh(device, new Float32Array(v));
    }
}
