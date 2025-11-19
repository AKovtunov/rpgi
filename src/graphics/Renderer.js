export class Renderer {
    constructor(canvas) {
        this.canvas = canvas;
        this.adapter = null;
        this.device = null;
        this.context = null;
        this.pipeline = null;
        this.format = navigator.gpu.getPreferredCanvasFormat();
    }

    async init() {
        if (!navigator.gpu) {
            throw new Error("WebGPU not supported on this browser.");
        }

        this.adapter = await navigator.gpu.requestAdapter();
        if (!this.adapter) {
            throw new Error("No appropriate GPUAdapter found.");
        }

        this.device = await this.adapter.requestDevice();
        this.context = this.canvas.getContext("webgpu");

        this.context.configure({
            device: this.device,
            format: this.format,
            alphaMode: "premultiplied",
        });

        await this.createPipeline();
    }

    async createPipeline() {
        const shaderModule = this.device.createShaderModule({
            label: "Basic Shader",
            code: await (await fetch('./src/graphics/shaders.wgsl')).text()
        });

        // Uniform Buffer
        // vec2f offset (8 bytes) + vec4f color (16 bytes) = 24 bytes.
        // Must be aligned to 16 bytes. So 32 bytes total size?
        // wgsl struct alignment: vec2 (8), vec4 (16). 
        // struct { offset: vec2, color: vec4 } -> offset at 0, color at 16 (align 16). Size 32.
        this.uniformBufferSize = 32;
        this.uniformBuffer = this.device.createBuffer({
            size: this.uniformBufferSize,
            usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
        });

        const bindGroupLayout = this.device.createBindGroupLayout({
            entries: [{
                binding: 0,
                visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT,
                buffer: { type: "uniform" }
            }]
        });

        this.bindGroup = this.device.createBindGroup({
            layout: bindGroupLayout,
            entries: [{
                binding: 0,
                resource: { buffer: this.uniformBuffer }
            }]
        });

        const pipelineLayout = this.device.createPipelineLayout({
            bindGroupLayouts: [bindGroupLayout]
        });

        this.pipeline = this.device.createRenderPipeline({
            label: "Triangle Pipeline",
            layout: pipelineLayout,
            vertex: {
                module: shaderModule,
                entryPoint: "vs_main",
            },
            fragment: {
                module: shaderModule,
                entryPoint: "fs_main",
                targets: [{
                    format: this.format
                }]
            },
            primitive: {
                topology: "triangle-list"
            }
        });
    }

    beginFrame() {
        if (!this.device || !this.context) return null;
        const commandEncoder = this.device.createCommandEncoder();
        const textureView = this.context.getCurrentTexture().createView();

        const renderPassDescriptor = {
            colorAttachments: [{
                view: textureView,
                clearValue: { r: 0.1, g: 0.1, b: 0.1, a: 1.0 },
                loadOp: "clear",
                storeOp: "store",
            }]
        };

        const passEncoder = commandEncoder.beginRenderPass(renderPassDescriptor);
        passEncoder.setPipeline(this.pipeline);
        return { commandEncoder, passEncoder };
    }

    drawEntity(passEncoder, x, y, r, g, b) {
        if (!this.pipeline) return;

        // Update uniform buffer
        // We need a new buffer or offset for each draw call if we want to do it in one pass efficiently?
        // For simplicity in this "simple" RPG, we will just writeBuffer before each draw.
        // WAIT: writeBuffer is a queue operation, it happens before/after command execution?
        // Actually, queue.writeBuffer cannot be interleaved with passEncoder commands in the same submission easily if we use the SAME buffer.
        // Standard way for dynamic uniforms: use a dynamic offset or multiple buffers.
        // EASIEST way for this task: create a new bind group for each entity? No, that's heavy.
        // EASIEST: Use push constants (not fully supported) or just endPass -> writeBuffer -> beginPass (slow but works).
        // OR: Just use one big buffer and dynamic offsets.

        // Let's try the "End Pass -> Write -> Begin Pass" approach for absolute simplicity, 
        // even though it's terrible for performance. It guarantees it works without complex buffer management.
        // Actually, better: use `setBindGroup` with dynamic offsets.
        // But I need a buffer large enough.

        // Let's stick to: One render pass. But we can't update the SAME uniform buffer in middle of render pass.
        // So we need a buffer large enough for N entities.
        // Let's allocate a buffer for 100 entities.
    }

    // Redefining for simplicity: Draw one frame with fixed entities
    render(entities) {
        if (!this.device || !this.pipeline) return;

        // Prepare data
        // We need 256 bytes alignment for dynamic offsets usually.
        const alignedSize = 256;
        const data = new Float32Array((alignedSize / 4) * entities.length);

        entities.forEach((ent, i) => {
            const offset = (alignedSize / 4) * i;
            // x, y
            data[offset + 0] = ent.x;
            data[offset + 1] = ent.y;
            // scale (at byte offset 8, float index 2)
            data[offset + 2] = ent.scale || 1.0;
            // padding index 3

            // color r, g, b, a (at byte offset 16, float index 4)
            data[offset + 4] = ent.color[0];
            data[offset + 5] = ent.color[1];
            data[offset + 6] = ent.color[2];
            data[offset + 7] = 1.0;
        });

        // Resize buffer if needed (skipping for now, assuming fixed max)
        if (!this.dynamicUniformBuffer || this.dynamicUniformBuffer.size < data.byteLength) {
            this.dynamicUniformBuffer = this.device.createBuffer({
                size: Math.max(data.byteLength, 256 * 10), // Min 10 slots
                usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
            });

            // Re-create bind groups? No, we need a bind group layout that supports dynamic offsets.
            // Actually, let's just create a BindGroup PER entity for now if we don't use dynamic offsets.
            // Or just use dynamic offsets.
        }

        this.device.queue.writeBuffer(this.dynamicUniformBuffer, 0, data);

        const commandEncoder = this.device.createCommandEncoder();
        const textureView = this.context.getCurrentTexture().createView();

        const renderPassDescriptor = {
            colorAttachments: [{
                view: textureView,
                clearValue: { r: 0.1, g: 0.1, b: 0.1, a: 1.0 },
                loadOp: "clear",
                storeOp: "store",
            }]
        };

        const passEncoder = commandEncoder.beginRenderPass(renderPassDescriptor);
        passEncoder.setPipeline(this.pipeline);

        entities.forEach((ent, i) => {
            // We need a bind group for this specific offset?
            // If we use dynamic offsets:
            const bindGroup = this.device.createBindGroup({
                layout: this.pipeline.getBindGroupLayout(0),
                entries: [{
                    binding: 0,
                    resource: {
                        buffer: this.dynamicUniformBuffer,
                        offset: i * 256,
                        size: 32 // The actual struct size
                    }
                }]
            });
            passEncoder.setBindGroup(0, bindGroup);
            passEncoder.draw(3);
        });

        passEncoder.end();
        this.device.queue.submit([commandEncoder.finish()]);
    }
}
