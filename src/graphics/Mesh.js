export class Mesh {
    constructor(device, vertices) {
        this.device = device;
        this.vertexCount = vertices.length / 9; // 3 pos + 3 normal + 3 color
        this.buffer = device.createBuffer({
            size: vertices.byteLength,
            usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST,
        });
        device.queue.writeBuffer(this.buffer, 0, vertices);
    }

    static createCube(device) {
        // Position (3) + Normal (3) + Color (3)
        // 6 faces * 2 triangles * 3 vertices = 36 vertices
        // Default color white [1,1,1]
        const v = [
            // Front face
            -0.5, -0.5, 0.5, 0, 0, 1, 1, 1, 1,
            0.5, -0.5, 0.5, 0, 0, 1, 1, 1, 1,
            0.5, 0.5, 0.5, 0, 0, 1, 1, 1, 1,
            -0.5, -0.5, 0.5, 0, 0, 1, 1, 1, 1,
            0.5, 0.5, 0.5, 0, 0, 1, 1, 1, 1,
            -0.5, 0.5, 0.5, 0, 0, 1, 1, 1, 1,

            // Back face
            -0.5, -0.5, -0.5, 0, 0, -1, 1, 1, 1,
            -0.5, 0.5, -0.5, 0, 0, -1, 1, 1, 1,
            0.5, 0.5, -0.5, 0, 0, -1, 1, 1, 1,
            -0.5, -0.5, -0.5, 0, 0, -1, 1, 1, 1,
            0.5, 0.5, -0.5, 0, 0, -1, 1, 1, 1,
            0.5, -0.5, -0.5, 0, 0, -1, 1, 1, 1,

            // Top face
            -0.5, 0.5, -0.5, 0, 1, 0, 1, 1, 1,
            -0.5, 0.5, 0.5, 0, 1, 0, 1, 1, 1,
            0.5, 0.5, 0.5, 0, 1, 0, 1, 1, 1,
            -0.5, 0.5, -0.5, 0, 1, 0, 1, 1, 1,
            0.5, 0.5, 0.5, 0, 1, 0, 1, 1, 1,
            0.5, 0.5, -0.5, 0, 1, 0, 1, 1, 1,

            // Bottom face
            -0.5, -0.5, -0.5, 0, -1, 0, 1, 1, 1,
            0.5, -0.5, -0.5, 0, -1, 0, 1, 1, 1,
            0.5, -0.5, 0.5, 0, -1, 0, 1, 1, 1,
            -0.5, -0.5, -0.5, 0, -1, 0, 1, 1, 1,
            0.5, -0.5, 0.5, 0, -1, 0, 1, 1, 1,
            -0.5, -0.5, 0.5, 0, -1, 0, 1, 1, 1,

            // Right face
            0.5, -0.5, -0.5, 1, 0, 0, 1, 1, 1,
            0.5, 0.5, -0.5, 1, 0, 0, 1, 1, 1,
            0.5, 0.5, 0.5, 1, 0, 0, 1, 1, 1,
            0.5, -0.5, -0.5, 1, 0, 0, 1, 1, 1,
            0.5, 0.5, 0.5, 1, 0, 0, 1, 1, 1,
            0.5, -0.5, 0.5, 1, 0, 0, 1, 1, 1,

            // Left face
            -0.5, -0.5, -0.5, -1, 0, 0, 1, 1, 1,
            -0.5, -0.5, 0.5, -1, 0, 0, 1, 1, 1,
            -0.5, 0.5, 0.5, -1, 0, 0, 1, 1, 1,
            -0.5, -0.5, -0.5, -1, 0, 0, 1, 1, 1,
            -0.5, 0.5, 0.5, -1, 0, 0, 1, 1, 1,
            -0.5, 0.5, -0.5, -1, 0, 0, 1, 1, 1,
        ];
        return new Mesh(device, new Float32Array(v));
    }

    static createVoxelModel(device, voxels) {
        // voxels is array of {x, y, z, color}
        // We will generate a cube for each voxel.
        // Optimization: Remove internal faces? For now, just brute force.

        const vertices = [];

        // Base cube geometry (Pos + Normal)
        const cubeGeo = [
            // Front
            -0.5, -0.5, 0.5, 0, 0, 1,
            0.5, -0.5, 0.5, 0, 0, 1,
            0.5, 0.5, 0.5, 0, 0, 1,
            -0.5, -0.5, 0.5, 0, 0, 1,
            0.5, 0.5, 0.5, 0, 0, 1,
            -0.5, 0.5, 0.5, 0, 0, 1,
            // Back
            -0.5, -0.5, -0.5, 0, 0, -1,
            -0.5, 0.5, -0.5, 0, 0, -1,
            0.5, 0.5, -0.5, 0, 0, -1,
            -0.5, -0.5, -0.5, 0, 0, -1,
            0.5, 0.5, -0.5, 0, 0, -1,
            0.5, -0.5, -0.5, 0, 0, -1,
            // Top
            -0.5, 0.5, -0.5, 0, 1, 0,
            -0.5, 0.5, 0.5, 0, 1, 0,
            0.5, 0.5, 0.5, 0, 1, 0,
            -0.5, 0.5, -0.5, 0, 1, 0,
            0.5, 0.5, 0.5, 0, 1, 0,
            0.5, 0.5, -0.5, 0, 1, 0,
            // Bottom
            -0.5, -0.5, -0.5, 0, -1, 0,
            0.5, -0.5, -0.5, 0, -1, 0,
            0.5, -0.5, 0.5, 0, -1, 0,
            -0.5, -0.5, -0.5, 0, -1, 0,
            0.5, -0.5, 0.5, 0, -1, 0,
            -0.5, -0.5, 0.5, 0, -1, 0,
            // Right
            0.5, -0.5, -0.5, 1, 0, 0,
            0.5, 0.5, -0.5, 1, 0, 0,
            0.5, 0.5, 0.5, 1, 0, 0,
            0.5, -0.5, -0.5, 1, 0, 0,
            0.5, 0.5, 0.5, 1, 0, 0,
            0.5, -0.5, 0.5, 1, 0, 0,
            // Left
            -0.5, -0.5, -0.5, -1, 0, 0,
            -0.5, -0.5, 0.5, -1, 0, 0,
            -0.5, 0.5, 0.5, -1, 0, 0,
            -0.5, -0.5, -0.5, -1, 0, 0,
            -0.5, 0.5, 0.5, -1, 0, 0,
            -0.5, 0.5, -0.5, -1, 0, 0,
        ];

        voxels.forEach(v => {
            const r = v.color ? v.color[0] : 1;
            const g = v.color ? v.color[1] : 1;
            const b = v.color ? v.color[2] : 1;

            for (let i = 0; i < cubeGeo.length; i += 6) {
                vertices.push(cubeGeo[i] + v.x);
                vertices.push(cubeGeo[i + 1] + v.y);
                vertices.push(cubeGeo[i + 2] + v.z);
                vertices.push(cubeGeo[i + 3]);
                vertices.push(cubeGeo[i + 4]);
                vertices.push(cubeGeo[i + 5]);
                vertices.push(r, g, b); // Color
            }
        });

        return new Mesh(device, new Float32Array(vertices));
    }

    static createKnight(device) {
        const silver = [0.8, 0.8, 0.9];
        const gold = [1.0, 0.8, 0.0];
        const skin = [1.0, 0.8, 0.6];
        const blue = [0.2, 0.4, 1.0];
        const dark = [0.2, 0.2, 0.2];

        const voxels = [
            // Legs (Silver)
            { x: -0.2, y: 0, z: -0.4, color: silver }, { x: 0.2, y: 0, z: -0.4, color: silver },
            { x: -0.2, y: 0, z: -0.2, color: silver }, { x: 0.2, y: 0, z: -0.2, color: silver },
            // Body (Silver Armor + Gold Trim)
            { x: 0, y: 0, z: 0, color: silver }, { x: 0, y: 0, z: 0.2, color: gold },
            { x: -0.2, y: 0, z: 0.2, color: silver }, { x: 0.2, y: 0, z: 0.2, color: silver },
            // Head (Silver Helm + Skin Face)
            { x: 0, y: 0, z: 0.5, color: silver },
            { x: 0, y: -0.1, z: 0.5, color: skin }, // Face visible
            // Plume (Blue)
            { x: 0, y: 0, z: 0.7, color: blue }, { x: 0, y: 0.1, z: 0.65, color: blue },
            // Arms
            { x: -0.4, y: 0, z: 0.1, color: silver }, { x: 0.4, y: 0, z: 0.1, color: silver },
            // Sword (Steel + Brown Handle)
            { x: 0.6, y: 0.2, z: 0, color: [0.6, 0.4, 0.2] }, // Handle
            { x: 0.6, y: 0.2, z: 0.2, color: [0.9, 0.9, 1.0] }, // Blade
            { x: 0.6, y: 0.2, z: 0.4, color: [0.9, 0.9, 1.0] }
        ];
        return this.createVoxelModel(device, voxels);
    }

    static createGoblin(device) {
        const green = [0.3, 0.8, 0.3];
        const brown = [0.5, 0.4, 0.3];
        const red = [1.0, 0.2, 0.2];

        const voxels = [
            // Body (Green)
            { x: 0, y: 0, z: -0.2, color: green }, { x: 0, y: 0, z: 0, color: brown }, // Loincloth
            // Head (Green + Red Eyes)
            { x: 0, y: 0, z: 0.2, color: green },
            { x: -0.3, y: 0, z: 0.25, color: green }, { x: 0.3, y: 0, z: 0.25, color: green }, // Ears
            { x: -0.1, y: -0.1, z: 0.25, color: red }, { x: 0.1, y: -0.1, z: 0.25, color: red }, // Eyes
            // Arms
            { x: -0.3, y: 0, z: -0.1, color: green }, { x: 0.3, y: 0, z: -0.1, color: green },
            // Club
            { x: 0.5, y: 0.2, z: 0, color: [0.4, 0.3, 0.2] },
            { x: 0.5, y: 0.2, z: 0.2, color: [0.4, 0.3, 0.2] }
        ];
        return this.createVoxelModel(device, voxels);
    }
}
