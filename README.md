# WebGPU RPG

A browser-based Action RPG (ARPG) engine built from scratch with WebGPU.

## Features
- **Real-time ARPG Engine**: Continuous movement and combat.
- **3D Graphics**: Voxel-based world with real-time lighting, fog of war, and custom meshes.
- **Juice**: Particle effects (blood, explosions, trails) and Sound FX.
- **Procedural Dungeons**: Randomly generated rooms and corridors.
- **Skills**: Cast Fireballs with Right-Click (costs Mana).
- **RPG Stats**: Strength, Dexterity, Vitality, Energy.
- **Leveling**: Gain XP, level up, and grow stronger.
- **Loot System**: Random items with rarities (Common, Magic, Rare) and affixes.
- **WebGPU Rendering**: Custom 3D renderer with depth buffering, batching, and vertex colors.
- **Inventory**: Potions drop from enemies.
- **Visuals**: Damage flash effects, color coding, and dynamic camera zoom.

## How to Run
**Important**: Because this project uses ES Modules and WebGPU, you **cannot** simply open `index.html` from your file system. You must serve it via a local web server.

### Option 1: Python (Pre-installed on macOS)
1. Open a terminal in the project directory.
2. Run: `python3 -m http.server`
3. Open `http://localhost:8000` in your browser.

### Option 2: Node.js
1. Run: `npx http-server .`
2. Open the URL shown in the terminal.

You should see:
   - A 3D dungeon view.
   - A **Voxel Knight** (Player) in the center.
   - **Voxel Goblins** (Enemies) chasing you.
   - UI panels showing HP, Mana, XP, and Stats.

## How to Play
1. **Move**: Use **WASD** or **Arrow Keys** to move your character.
2. **Attack**: Press **SPACE** to melee attack.
3. **Skill**: **Right-Click** to cast Fireball (Costs Mana).
4. **Heal**: Press **E** to drink a potion.
5. **Zoom**: Use **Mouse Wheel** to zoom in/out.
6. **Survive**: Enemies will chase and attack you. Defeat them to progress to the next level.
7. **Loot**: Enemies have a chance to drop potions and items.

## Code Structure
- `src/main.js`: Entry point, game loop, and UI wiring.
- `src/game/`: Contains `Entity`, `CombatSystem`, `Dice`, `Map`, `Loot`, `Projectile`, `SoundSystem`, `ParticleSystem`.
- `src/graphics/`: Contains `Renderer` (WebGPU logic), `Mesh` (Voxel generation), and `shaders.wgsl`.
- `src/math/`: Contains `Mat4` matrix library.
