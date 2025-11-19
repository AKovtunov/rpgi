import { Dice } from './Dice.js';

export class Entity {
    constructor(name, hp, ac, attackBonus, damageDie, x, y, color) {
        this.name = name;
        this.maxHp = hp;
        this.hp = hp;
        this.ac = ac; // Armor Class
        this.attackBonus = attackBonus;
        this.damageDie = damageDie; // e.g., 6 for d6, 8 for d8
        this.isDead = false;

        // Visuals
        this.x = x || 0;
        this.y = y || 0;
        this.color = color || [1, 1, 1]; // RGB array

        // Physics & Real-time
        this.vx = 0;
        this.vy = 0;
        this.speed = 0.01; // Units per frame (approx)
        this.cooldown = 0;
        this.maxCooldown = 60; // Frames between attacks

        // RPG Stats
        this.level = 1;
        this.experience = 0;
        this.nextLevelXp = 100;
        this.statPoints = 0;

        // Attributes
        this.strength = 10;
        this.dexterity = 10;
        this.vitality = 10;
        this.energy = 10;

        this.recalcStats();
        this.hp = this.maxHp; // Full heal on init
        this.mana = this.maxMana; // Full mana on init

        this.potions = 0; // Inventory
        this.inventory = []; // Array of items
        this.flashTime = 0;
    }

    recalcStats() {
        // Diablo-like formulas (simplified)
        this.maxHp = (this.vitality * 2) + (this.level * 2);
        this.maxMana = (this.energy * 2) + (this.level * 2);

        // Attack rating / Damage bonus could go here
        this.attackBonus = Math.floor(this.dexterity / 4); // Hit chance
        // Damage bonus from Str? handled in attack logic
    }

    gainXp(amount) {
        this.experience += amount;
        if (this.experience >= this.nextLevelXp) {
            this.levelUp();
        }
    }

    levelUp() {
        this.level++;
        this.experience -= this.nextLevelXp;
        this.nextLevelXp = Math.floor(this.nextLevelXp * 1.5);

        // Auto-allocate for now (or give points)
        this.statPoints += 5;
        this.strength += 2;
        this.dexterity += 1;
        this.vitality += 2;

        this.recalcStats();
        this.hp = this.maxHp; // Full heal on level up
        return true; // Leveled up
    }

    update() {
        // Apply velocity
        this.x += this.vx;
        this.y += this.vy;

        // Cooldown decay
        if (this.cooldown > 0) this.cooldown--;

        // Flash decay
        if (this.flashTime > 0) this.flashTime--;
    }

    takeDamage(amount) {
        this.hp -= amount;
        if (this.hp <= 0) {
            this.hp = 0;
            this.isDead = true;
        }
        this.flashTime = 10; // Frames to flash white
        return this.hp;
    }

    heal(amount) {
        if (this.isDead) return;
        this.hp += amount;
        if (this.hp > this.maxHp) {
            this.hp = this.maxHp;
        }
    }

    attack(target) {
        const roll = Dice.d20();
        const totalHit = roll + this.attackBonus;

        let result = {
            hit: false,
            crit: false,
            damage: 0,
            roll: roll,
            total: totalHit
        };

        if (roll === 20) {
            result.crit = true;
            result.hit = true;
            // Crit damage: roll twice
            result.damage = Dice.roll(this.damageDie) + Dice.roll(this.damageDie);
        } else if (totalHit >= target.ac) {
            result.hit = true;
            result.damage = Dice.roll(this.damageDie);
        }

        return result;
    }
}
