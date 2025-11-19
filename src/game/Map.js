export class Map {
    constructor(width, height) {
        this.width = width;
        this.height = height;
        this.tileSize = 0.1; // Size in clip space (approx)
        this.tiles = []; // 0 = Floor, 1 = Wall
        this.rooms = [];
    }

    generate() {
        // Initialize with walls
        this.tiles = new Array(this.width * this.height).fill(1);
        this.rooms = [];

        // Simple Room Generator
        const roomCount = 10;
        const minSize = 3;
        const maxSize = 8;

        for (let i = 0; i < roomCount; i++) {
            const w = Math.floor(Math.random() * (maxSize - minSize + 1)) + minSize;
            const h = Math.floor(Math.random() * (maxSize - minSize + 1)) + minSize;
            const x = Math.floor(Math.random() * (this.width - w - 2)) + 1;
            const y = Math.floor(Math.random() * (this.height - h - 2)) + 1;

            const newRoom = { x, y, w, h };

            // Check overlap (simple)
            let failed = false;
            for (let other of this.rooms) {
                if (x < other.x + other.w && x + w > other.x &&
                    y < other.y + other.h && y + h > other.y) {
                    failed = true;
                    break;
                }
            }

            if (!failed) {
                this.createRoom(newRoom);

                if (this.rooms.length > 0) {
                    const prev = this.rooms[this.rooms.length - 1];
                    this.connectRooms(prev, newRoom);
                }

                this.rooms.push(newRoom);
            }
        }
    }

    createRoom(room) {
        for (let y = room.y; y < room.y + room.h; y++) {
            for (let x = room.x; x < room.x + room.w; x++) {
                this.setTile(x, y, 0); // Floor
            }
        }
    }

    connectRooms(roomA, roomB) {
        const centerA = { x: Math.floor(roomA.x + roomA.w / 2), y: Math.floor(roomA.y + roomA.h / 2) };
        const centerB = { x: Math.floor(roomB.x + roomB.w / 2), y: Math.floor(roomB.y + roomB.h / 2) };

        // Horizontal then Vertical
        if (Math.random() > 0.5) {
            this.createHCorridor(centerA.x, centerB.x, centerA.y);
            this.createVCorridor(centerA.y, centerB.y, centerB.x);
        } else {
            this.createVCorridor(centerA.y, centerB.y, centerA.x);
            this.createHCorridor(centerA.x, centerB.x, centerB.y);
        }
    }

    createHCorridor(x1, x2, y) {
        for (let x = Math.min(x1, x2); x <= Math.max(x1, x2); x++) {
            this.setTile(x, y, 0);
        }
    }

    createVCorridor(y1, y2, x) {
        for (let y = Math.min(y1, y2); y <= Math.max(y1, y2); y++) {
            this.setTile(x, y, 0);
        }
    }

    setTile(x, y, type) {
        if (x >= 0 && x < this.width && y >= 0 && y < this.height) {
            this.tiles[y * this.width + x] = type;
        }
    }

    getTile(x, y) {
        if (x >= 0 && x < this.width && y >= 0 && y < this.height) {
            return this.tiles[y * this.width + x];
        }
        return 1; // Out of bounds is wall
    }

    isWall(worldX, worldY) {
        // Convert world coords to tile coords
        // Assuming tile 0,0 is at world 0,0? 
        // Let's center the map around 0,0 or start at 0,0?
        // Let's say map starts at 0,0 and goes positive.
        const tx = Math.floor(worldX / this.tileSize);
        const ty = Math.floor(worldY / this.tileSize);
        return this.getTile(tx, ty) === 1;
    }

    // Helper to get renderable entities for tiles (inefficient but works)
    getRenderableTiles() {
        const entities = [];
        for (let y = 0; y < this.height; y++) {
            for (let x = 0; x < this.width; x++) {
                if (this.tiles[y * this.width + x] === 1) {
                    // Wall
                    entities.push({
                        x: x * this.tileSize,
                        y: y * this.tileSize,
                        color: [0.3, 0.3, 0.3], // Grey wall
                        isWall: true
                    });
                } else {
                    // Floor (optional, maybe dark grey?)
                    entities.push({
                        x: x * this.tileSize,
                        y: y * this.tileSize,
                        color: [0.1, 0.1, 0.1], // Dark floor
                        isFloor: true
                    });
                }
            }
        }
        return entities;
    }
}
