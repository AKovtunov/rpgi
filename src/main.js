import { Entity } from './game/Entity.js';
import { Renderer } from './graphics/Renderer.js';
import { Dice } from './game/Dice.js';
import { Loot } from './game/Loot.js';
import { Projectile } from './game/Projectile.js';
import { Map } from './game/Map.js';
import { SoundSystem } from './game/SoundSystem.js';
import { ParticleSystem } from './game/ParticleSystem.js';
import { Mesh } from './graphics/Mesh.js';

// UI Elements
const lvlVal = document.getElementById('lvl-val');
const strVal = document.getElementById('str-val');
const dexVal = document.getElementById('dex-val');
const vitVal = document.getElementById('vit-val');
const eneVal = document.getElementById('ene-val');
const combatLog = document.getElementById('combat-log');
const canvas = document.getElementById('gfx-canvas');

// Systems
const sound = new SoundSystem();
const particles = new ParticleSystem();

// Game State
const map = new Map(30, 30);
map.generate();

// Spawn player in first room
const startRoom = map.rooms[0];
const startX = (startRoom.x + 1) * map.tileSize;
const startY = (startRoom.y + 1) * map.tileSize;

const player = new Entity("Hero", 100, 14, 4, 8, startX, startY, [0.0, 1.0, 0.0]);
player.speed = 0.015;
player.potions = 3;
player.cooldown = 0;
player.maxMana = 20; // Added for mana management
player.mana = 20;     // Added for mana management
player.energy = 5;    // Added for projectile damage scaling
player.z = 0.5; // Lift player up
player.scale = 0.4;

let enemies = [];
let projectiles = [];
let level = 1;
let cubeMesh = null; // Shared mesh

function logMessage(msg) {
    const li = document.createElement('li');
    li.textContent = msg;
    combatLog.appendChild(li);
    const panel = document.getElementById('log-panel');
    panel.scrollTop = panel.scrollHeight;
}

function spawnEnemies() {
    enemies = [];
    // Spawn enemies in other rooms
    map.rooms.slice(1).forEach(room => {
        // 1-2 enemies per room
        const count = Math.floor(Math.random() * 2) + 1;
        for (let i = 0; i < count; i++) {
            const ex = (room.x + Math.random() * room.w) * map.tileSize;
            const ey = (room.y + Math.random() * room.h) * map.tileSize;

            let enemy = new Entity("Goblin", 20 + (level * 5), 10, 3, 6, ex, ey, [1.0, 0.0, 0.0]);
            enemy.speed = 0.008 + (level * 0.001);
            enemy.cooldown = 0;
            enemy.experienceValue = 20 + (level * 5);
            enemy.z = 0.5;
            enemy.scale = 0.4;
            enemy.mesh = cubeMesh; // Assign mesh
            enemies.push(enemy);
        }
    });
    logMessage(`Dungeon generated with ${enemies.length} enemies.`);
}

// Input State
const keys = {};
const mouse = { x: 0, y: 0, rightDown: false };

window.addEventListener('keydown', (e) => {
    keys[e.code] = true;
    sound.init(); // Init audio on first interaction
});
window.addEventListener('keyup', (e) => keys[e.code] = false);
// Prevent context menu on right click
window.addEventListener('contextmenu', (e) => e.preventDefault());
window.addEventListener('mousedown', (e) => {
    if (e.button === 2) mouse.rightDown = true;
    sound.init();
});
window.addEventListener('mouseup', (e) => {
    if (e.button === 2) mouse.rightDown = false;
});
window.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    // Mouse in clip space relative to screen center
    mouse.x = (x / rect.width) * 2 - 1;
    mouse.y = -((y / rect.height) * 2 - 1);
});


// Graphics
const renderer = new Renderer(canvas);
renderer.init().then(() => {
    console.log("WebGPU Initialized");
    // Create shared mesh
    cubeMesh = Mesh.createCube(renderer.device);
    player.mesh = cubeMesh;
    spawnEnemies(); // Respawn to assign mesh
}).catch(err => {
    console.error("WebGPU Init Failed:", err);
    logMessage("Error: WebGPU not supported or failed to initialize.");
});

// Real-time Update Loop
function update() {
    if (player.isDead) return;

    // Player Movement & Collision
    let nextX = player.x;
    let nextY = player.y;

    if (keys['KeyW'] || keys['ArrowUp']) nextY += player.speed;
    if (keys['KeyS'] || keys['ArrowDown']) nextY -= player.speed;
    if (keys['KeyA'] || keys['ArrowLeft']) nextX -= player.speed;
    if (keys['KeyD'] || keys['ArrowRight']) nextX += player.speed;

    // Check X collision
    if (!map.isWall(nextX, player.y)) {
        player.x = nextX;
    }
    // Check Y collision
    if (!map.isWall(player.x, nextY)) {
        player.y = nextY;
    }

    player.update(); // Just updates cooldowns now since we handled position manually
    if (player.cooldown > 0) player.cooldown--;

    // Mana Regen
    if (player.mana < player.maxMana && Math.random() < 0.05) {
        player.mana++;
    }

    // Player Attack (Spacebar) - Melee
    if (keys['Space'] && player.cooldown === 0) {
        player.cooldown = 30;
        sound.playAttack();
        let hit = false;
        enemies.forEach(enemy => {
            const dx = enemy.x - player.x;
            const dy = enemy.y - player.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            if (dist < 0.3) {
                const dmg = Dice.d8() + Math.floor(player.strength / 2);
                enemy.takeDamage(dmg);
                logMessage(`Hit enemy for ${dmg} damage!`);
                sound.playHit();
                particles.emit(enemy.x, enemy.y, [1.0, 0.0, 0.0], 5); // Blood
                hit = true;
                // Knockback (with wall check?)
                let ex = enemy.x + dx * 0.05;
                let ey = enemy.y + dy * 0.05;
                if (!map.isWall(ex, ey)) {
                    enemy.x = ex;
                    enemy.y = ey;
                }
            }
        });
        if (hit) player.flashTime = 10;
    }

    // Player Skill (Right Click) - Fireball
    if (mouse.rightDown && player.cooldown === 0 && player.mana >= 5) {
        player.cooldown = 20;
        player.mana -= 5;
        sound.playFireball();

        // Mouse is in screen space (-1 to 1). Player is in world space.
        // We need to convert mouse to world space OR player to screen space.
        // Camera is centered on player.
        // So ScreenX = WorldX - PlayerX.
        // MouseX = TargetWorldX - PlayerX.
        // TargetWorldX = MouseX + PlayerX.
        // Direction = (MouseX + PlayerX) - PlayerX = MouseX.
        // So Mouse coords ARE the direction vector relative to player (since player is center of screen)!

        let dx = mouse.x;
        let dy = mouse.y;
        const len = Math.sqrt(dx * dx + dy * dy);
        if (len > 0) {
            dx /= len;
            dy /= len;
        }

        const speed = 0.04;
        const p = new Projectile(player.x, player.y, dx * speed, dy * speed, Dice.d6() + player.energy, 120, [1.0, 0.5, 0.0]);
        p.scale = 0.2; // Smaller projectile
        p.z = 0.5;
        p.mesh = cubeMesh;
        projectiles.push(p);
        logMessage("Cast Fireball!");
    }

    // Player Heal (KeyE)
    if (keys['KeyE'] && player.potions > 0 && player.cooldown === 0) {
        player.cooldown = 60;
        player.potions--;
        const healAmount = Dice.d8() + player.vitality;
        player.heal(healAmount);
        particles.emit(player.x, player.y, [0.0, 1.0, 0.0], 10); // Heal particles
        logMessage(`Used potion. Healed ${healAmount} HP.`);
    }

    // Projectiles Logic
    projectiles.forEach((p, pIdx) => {
        p.update();
        particles.emit(p.x, p.y, [1.0, 0.5, 0.0], 1, 0.01, 10); // Trail
        // Wall collision
        if (map.isWall(p.x, p.y)) {
            p.isDead = true;
            particles.emit(p.x, p.y, [0.5, 0.5, 0.5], 5); // Dust
        }

        // Check collision with enemies
        enemies.forEach(enemy => {
            if (p.isDead) return;
            const dx = enemy.x - p.x;
            const dy = enemy.y - p.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            if (dist < 0.15) {
                enemy.takeDamage(p.damage);
                logMessage(`Fireball hit for ${p.damage}!`);
                sound.playHit();
                particles.emit(enemy.x, enemy.y, [1.0, 0.2, 0.0], 8); // Fire explosion
                p.isDead = true;
                enemy.flashTime = 10;
            }
        });
    });
    projectiles = projectiles.filter(p => !p.isDead);

    // Enemy Logic
    enemies.forEach((enemy, index) => {
        if (enemy.isDead) {
            player.gainXp(enemy.experienceValue || 20);
            if (player.experience === 0 && player.level > 1) {
                logMessage(`LEVEL UP! You are now level ${player.level}. Stats increased!`);
                sound.playLevelUp();
                particles.emit(player.x, player.y, [1.0, 1.0, 0.0], 20, 0.05, 60); // Level up particles
                player.flashTime = 30;
            }

            if (Math.random() > 0.6) {
                if (Math.random() > 0.5) {
                    player.potions++;
                    logMessage("Found a potion!");
                } else {
                    const item = Loot.generate(level);
                    player.inventory.push(item);
                    logMessage(`Found loot: ${item.name} (${item.rarity.name})`);
                    if (item.stats.strength) player.strength += item.stats.strength;
                    if (item.stats.dexterity) player.dexterity += item.stats.dexterity;
                    if (item.stats.vitality) player.vitality += item.stats.vitality;
                    player.recalcStats();
                }
            }
            enemies.splice(index, 1);

            if (enemies.length === 0) {
                level++;
                logMessage(`Level ${level} started! Generating new dungeon...`);
                map.generate();
                spawnEnemies();
                // Reset player pos? Or find new start room?
                const startRoom = map.rooms[0];
                player.x = (startRoom.x + 1) * map.tileSize;
                player.y = (startRoom.y + 1) * map.tileSize;
            }
            return;
        }

        // Chase Player
        const dx = player.x - enemy.x;
        const dy = player.y - enemy.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist > 0.1) {
            let vx = (dx / dist) * enemy.speed;
            let vy = (dy / dist) * enemy.speed;

            // Simple collision check for enemy
            if (!map.isWall(enemy.x + vx, enemy.y)) enemy.x += vx;
            if (!map.isWall(enemy.x, enemy.y + vy)) enemy.y += vy;

        } else {
            if (enemy.cooldown === 0) {
                enemy.cooldown = 60;
                player.takeDamage(Dice.d6());
                sound.playHit();
                particles.emit(player.x, player.y, [1.0, 0.0, 0.0], 3);
                logMessage(`Enemy hits you!`);
            }
        }

        enemy.update(); // Cooldowns
        if (enemy.cooldown > 0) enemy.cooldown--;
    });

    particles.update();

    // UI Updates
    const hpPercent = (player.hp / player.maxHp) * 100;
    const manaPercent = (player.mana / player.maxMana) * 100;
    const xpPercent = (player.experience / player.nextLevelXp) * 100;

    document.getElementById('hp-fill').style.height = `${hpPercent}%`;
    document.getElementById('hp-text').textContent = `${player.hp}`;

    document.getElementById('mana-fill').style.height = `${manaPercent}%`;
    document.getElementById('mana-text').textContent = `${player.mana}`;

    document.getElementById('potion-count').textContent = `${player.potions}`;
    document.getElementById('xp-bar-fill').style.width = `${xpPercent}%`;

    // Stats Panel
    lvlVal.textContent = `${player.level}`;
    strVal.textContent = `${player.strength}`;
    dexVal.textContent = `${player.dexterity}`;
    vitVal.textContent = `${player.vitality}`;
    eneVal.textContent = `${player.energy}`;

    // Minimap
    const mmCanvas = document.getElementById('minimap');
    const mmCtx = mmCanvas.getContext('2d');
    mmCtx.fillStyle = '#000';
    mmCtx.fillRect(0, 0, mmCanvas.width, mmCanvas.height);

    const mmScale = 4; // Pixels per tile
    const mmOffsetX = mmCanvas.width / 2 - (player.x / map.tileSize) * mmScale;
    const mmOffsetY = mmCanvas.height / 2 - (player.y / map.tileSize) * mmScale;

    // Draw Rooms
    mmCtx.fillStyle = '#444';
    map.rooms.forEach(room => {
        mmCtx.fillRect(
            mmOffsetX + room.x * mmScale,
            mmOffsetY + room.y * mmScale,
            room.w * mmScale,
            room.h * mmScale
        );
    });

    // Draw Player
    mmCtx.fillStyle = '#0f0';
    mmCtx.beginPath();
    mmCtx.arc(mmCanvas.width / 2, mmCanvas.height / 2, 3, 0, Math.PI * 2);
    mmCtx.fill();

    // Draw Enemies
    mmCtx.fillStyle = '#f00';
    enemies.forEach(enemy => {
        const ex = mmOffsetX + (enemy.x / map.tileSize) * mmScale;
        const ey = mmOffsetY + (enemy.y / map.tileSize) * mmScale;
        // Only draw if within bounds
        if (ex > 0 && ex < mmCanvas.width && ey > 0 && ey < mmCanvas.height) {
            mmCtx.fillRect(ex - 2, ey - 2, 4, 4);
        }
    });

    // Enemy HP logic removed as UI element is gone for now

}

// Game Loop
function gameLoop() {
    update();

    if (renderer.device && cubeMesh) {
        // Camera: Center on player
        const camera = { x: player.x, y: player.y };

        // Get visible tiles
        const tiles = map.getRenderableTiles(); // This is heavy, optimize later

        // Filter tiles near player (simple culling)
        const visibleTiles = tiles.filter(t => Math.abs(t.x - player.x) < 1.5 && Math.abs(t.y - player.y) < 1.5);

        // Assign mesh to tiles
        visibleTiles.forEach(t => {
            t.mesh = cubeMesh;
            t.scale = 0.1; // map.tileSize is 0.1
            if (t.isWall) {
                t.z = 0.1; // Lift wall
                // t.scaleZ = 0.2? We only have uniform scale.
                // Uniform scale means wall is small cube floating?
                // We need non-uniform scale for walls to look good.
                // But for now, just uniform cubes.
            } else {
                t.z = -0.05; // Floor lower
            }
        });

        // Get particles
        const visibleParticles = particles.getRenderableParticles();
        visibleParticles.forEach(p => {
            p.mesh = cubeMesh;
            p.z = 0.2;
        });

        const renderList = [...visibleTiles, player, ...enemies, ...projectiles, ...visibleParticles];

        // Apply flash/dead colors
        renderList.forEach(ent => {
            if (ent.isDead) {
                ent.color = [0.5, 0.5, 0.5];
            } else if (ent.flashTime > 0) {
                ent.color = [1.0, 1.0, 1.0];
            }
        });

        renderer.render(renderList, camera);
    }
    requestAnimationFrame(gameLoop);
}
requestAnimationFrame(gameLoop);
