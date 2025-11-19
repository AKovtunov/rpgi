export class Projectile {
    constructor(x, y, vx, vy, damage, duration, color) {
        this.x = x;
        this.y = y;
        this.vx = vx;
        this.vy = vy;
        this.damage = damage;
        this.duration = duration;
        this.color = color || [1.0, 0.5, 0.0]; // Orange default
        this.isDead = false;
    }

    update() {
        this.x += this.vx;
        this.y += this.vy;
        this.duration--;
        if (this.duration <= 0) {
            this.isDead = true;
        }
    }
}
