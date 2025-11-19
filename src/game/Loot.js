import { Dice } from './Dice.js';

export class Loot {
    static Rarities = {
        COMMON: { name: "Common", color: "#ffffff", chance: 0.6 },
        MAGIC: { name: "Magic", color: "#4169e1", chance: 0.3 },
        RARE: { name: "Rare", color: "#ffd700", chance: 0.1 }
    };

    static ItemTypes = {
        WEAPON: "Weapon",
        ARMOR: "Armor",
        POTION: "Potion"
    };

    static Prefixes = [
        { name: "Strong", stat: "strength", min: 1, max: 3 },
        { name: "Agile", stat: "dexterity", min: 1, max: 3 },
        { name: "Healthy", stat: "vitality", min: 1, max: 3 },
        { name: "Sharp", stat: "attackBonus", min: 1, max: 2 }
    ];

    static Suffixes = [
        { name: "of Power", stat: "strength", min: 2, max: 4 },
        { name: "of Speed", stat: "dexterity", min: 2, max: 4 },
        { name: "of Life", stat: "vitality", min: 2, max: 4 }
    ];

    static generate(level) {
        const roll = Math.random();
        let rarity = this.Rarities.COMMON;

        if (roll > 0.9) rarity = this.Rarities.RARE;
        else if (roll > 0.6) rarity = this.Rarities.MAGIC;

        // Base Item
        let item = {
            name: "Item",
            type: this.ItemTypes.WEAPON,
            rarity: rarity,
            stats: {},
            level: level
        };

        // Random Type (Simple for now)
        if (Math.random() > 0.5) {
            item.name = "Sword";
            item.type = this.ItemTypes.WEAPON;
            item.stats.damage = Dice.d6() + level;
        } else {
            item.name = "Shield";
            item.type = this.ItemTypes.ARMOR;
            item.stats.ac = 1 + Math.floor(level / 2);
        }

        // Affixes based on rarity
        if (rarity === this.Rarities.MAGIC || rarity === this.Rarities.RARE) {
            const prefix = this.Prefixes[Math.floor(Math.random() * this.Prefixes.length)];
            item.name = `${prefix.name} ${item.name}`;
            item.stats[prefix.stat] = (item.stats[prefix.stat] || 0) + Math.floor(Math.random() * (prefix.max - prefix.min + 1)) + prefix.min;
        }

        if (rarity === this.Rarities.RARE) {
            const suffix = this.Suffixes[Math.floor(Math.random() * this.Suffixes.length)];
            item.name = `${item.name} ${suffix.name}`;
            item.stats[suffix.stat] = (item.stats[suffix.stat] || 0) + Math.floor(Math.random() * (suffix.max - suffix.min + 1)) + suffix.min;
        }

        return item;
    }
}
