import { Mat4 } from '../math/Mat4.js';

export class Renderer {
    constructor(canvas) {
        this.canvas = canvas;
        this.adapter = null;
        this.device = null;
        this.context = null;
        this.pipeline = null;
        this.format = navigator.gpu.getPreferredCanvasFormat();
        this.depthTexture = null;
    }

    async init() {
        if (!navigator.gpu) throw new Error("WebGPU not supported.");
        this.adapter = await navigator.gpu.requestAdapter();
        if (!this.adapter) throw new Error("No GPUAdapter found.");
        this.device = await this.adapter.requestDevice();
        this.context = this.canvas.getContext("webgpu");
        this.context.configure({
            device: this.device,
            format: this.format,
            alphaMode: "premultiplied",
        });

        await this.createPipeline();
        this.createDepthTexture();

        // Handle resize
        // window.addEventListener('resize', () => this.createDepthTexture());
    }

    resize() {
        if (!this.device) return;
        this.createDepthTexture();
    }

    createDepthTexture() {
        if (this.depthTexture) this.depthTexture.destroy();
        this.depthTexture = this.device.createTexture({
            size: [this.canvas.width, this.canvas.height],
            format: 'depth24plus',
            usage: GPUTextureUsage.RENDER_ATTACHMENT,
        });
    }

    async createPipeline() {
        const shaderModule = this.device.createShaderModule({
            label: "Basic Shader",
            code: await (await fetch('./src/graphics/shaders.wgsl')).text()
        });

        // Uniform Buffer: MVP (64 bytes) + Color (16 bytes) = 80 bytes.
        // Aligned to 256 for dynamic offset.

        const bindGroupLayout = this.device.createBindGroupLayout({
            entries: [{
                binding: 0,
                visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT,
                buffer: { type: "uniform", hasDynamicOffset: true, minBindingSize: 80 }
            }]
        });

        const pipelineLayout = this.device.createPipelineLayout({
            bindGroupLayouts: [bindGroupLayout]
        });

        this.pipeline = this.device.createRenderPipeline({
            label: "3D Pipeline",
            layout: pipelineLayout,
            vertex: {
                module: shaderModule,
                entryPoint: "vs_main",
                buffers: [{
                    arrayStride: 36, // 3 pos + 3 normal + 3 color * 4 bytes
                    attributes: [
                        { shaderLocation: 0, offset: 0, format: "float32x3" }, // Position
                        { shaderLocation: 1, offset: 12, format: "float32x3" }, // Normal
                        { shaderLocation: 2, offset: 24, format: "float32x3" }, // Color
                    ]
                }]
            },
            fragment: {
                module: shaderModule,
                entryPoint: "fs_main",
                targets: [{ format: this.format }]
            },
            primitive: {
                topology: "triangle-list",
                cullMode: "none",
            },
            depthStencil: {
                depthWriteEnabled: true,
                depthCompare: "less",
                format: "depth24plus",
            }
        });

        // Create a shared uniform buffer for many objects
        this.uniformBufferSize = 256 * 1000; // Support 1000 objects
        this.uniformBuffer = this.device.createBuffer({
            size: this.uniformBufferSize,
            usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
        });

        this.bindGroup = this.device.createBindGroup({
            layout: bindGroupLayout,
            entries: [{
                binding: 0,
                resource: {
                    buffer: this.uniformBuffer,
                    size: 80, // Size of one struct
                }
            }]
        });
    }

    // Redefining for simplicity: Draw one frame with fixed entities
    render(entities, camera) {
        if (!this.device || !this.pipeline) return;

        // Aspect Ratio
        const aspect = this.canvas.width / this.canvas.height;
        const projection = Mat4.perspective(Math.PI / 4, aspect, 0.1, 100.0);

        // View Matrix (Camera)
        // Camera is at x,y looking at x,y. We need to be up in Z and back in Y?
        // Top-down view: Camera at (px, py, 10), looking at (px, py, 0). Up is (0, 1, 0).
        // Isometric-ish: Camera at (px, py-10, 10), looking at (px, py, 0).
        const view = Mat4.lookAt(
            [camera.x, camera.y - (camera.z * 0.8), camera.z], // Eye
            [camera.x, camera.y, 0],      // Center
            [0, 0, 1]                     // Up
        );

        const viewProj = new Mat4().identity().multiply(projection).multiply(view);

        // Prepare Uniform Data
        const alignedSize = 256;
        const data = new Float32Array((alignedSize / 4) * entities.length);

        entities.forEach((ent, i) => {
            if (!ent.mesh) return; // Skip if no mesh

            const offset = (alignedSize / 4) * i;

            // Model Matrix
            const model = new Mat4();
            model.translate([ent.x, ent.y, ent.z || 0]);
            if (ent.scale) model.scale([ent.scale, ent.scale, ent.scale]);
            // Rotate?

            // MVP = ViewProj * Model
            const mvp = new Mat4().identity().multiply(viewProj).multiply(model);

            // Copy MVP to buffer
            data.set(mvp.data, offset);

            // Color
            data[offset + 16] = ent.color[0];
            data[offset + 17] = ent.color[1];
            data[offset + 18] = ent.color[2];
            data[offset + 19] = 1.0;
        });

        this.device.queue.writeBuffer(this.uniformBuffer, 0, data);

        const commandEncoder = this.device.createCommandEncoder();
        const textureView = this.context.getCurrentTexture().createView();

        const renderPassDescriptor = {
            colorAttachments: [{
                view: textureView,
                clearValue: { r: 0.1, g: 0.1, b: 0.1, a: 1.0 },
                loadOp: "clear",
                storeOp: "store",
            }],
            depthStencilAttachment: {
                view: this.depthTexture.createView(),
                depthClearValue: 1.0,
                depthLoadOp: "clear",
                depthStoreOp: "store",
            }
        };

        const passEncoder = commandEncoder.beginRenderPass(renderPassDescriptor);
        passEncoder.setPipeline(this.pipeline);

        entities.forEach((ent, i) => {
            if (!ent.mesh) return;

            // Bind Group with dynamic offset
            passEncoder.setBindGroup(0, this.bindGroup, [i * 256]);

            // Set Vertex Buffer
            passEncoder.setVertexBuffer(0, ent.mesh.buffer);
            passEncoder.draw(ent.mesh.vertexCount);
        });

        passEncoder.end();
        this.device.queue.submit([commandEncoder.finish()]);
    }
}
