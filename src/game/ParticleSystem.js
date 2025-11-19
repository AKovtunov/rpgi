export class ParticleSystem {
    constructor() {
        this.particles = [];
    }

    emit(x, y, color, count, speed = 0.02, life = 30, scale = 0.5) {
        for (let i = 0; i < count; i++) {
            const angle = Math.random() * Math.PI * 2;
            const spd = Math.random() * speed;
            this.particles.push({
                x: x,
                y: y,
                vx: Math.cos(angle) * spd,
                vy: Math.sin(angle) * spd,
                color: color,
                life: life + Math.random() * 10,
                maxLife: life,
                scale: scale * (0.5 + Math.random() * 0.5)
            });
        }
    }

    update() {
        this.particles.forEach(p => {
            p.x += p.vx;
            p.y += p.vy;
            p.life--;
            // Fade out logic could go here if we had alpha control, 
            // but we just remove them when life < 0
        });
        this.particles = this.particles.filter(p => p.life > 0);
    }

    getRenderableParticles() {
        return this.particles.map(p => ({
            x: p.x,
            y: p.y,
            color: p.color,
            scale: p.scale * (p.life / p.maxLife) // Shrink over time
        }));
    }
}
