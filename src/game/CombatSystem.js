export class CombatSystem {
    constructor(player, enemy, logCallback, onTurnChange) {
        this.player = player;
        this.enemy = enemy;
        this.log = logCallback; // Function to output text to UI/Console
        this.onTurnChange = onTurnChange; // Function to update UI
        this.turn = 'player'; // 'player' or 'enemy'
        this.isCombatOver = false;
    }

    async playerAttack() {
        if (this.turn !== 'player' || this.isCombatOver) return;

        this.log(`Player attacks ${this.enemy.name}...`);
        const result = this.player.attack(this.enemy);

        if (result.hit) {
            const critText = result.crit ? " (CRITICAL HIT!)" : "";
            this.log(`> Hit! Rolled ${result.roll} + ${this.player.attackBonus} = ${result.total}${critText}. Dealt ${result.damage} damage.`);
            this.enemy.takeDamage(result.damage);
        } else {
            this.log(`> Miss. Rolled ${result.roll} + ${this.player.attackBonus} = ${result.total} vs AC ${this.enemy.ac}.`);
        }

        this.checkCombatStatus();
        if (!this.isCombatOver) {
            this.turn = 'enemy';
            if (this.onTurnChange) this.onTurnChange();
            // Simulate enemy thinking time
            setTimeout(() => this.enemyTurn(), 1000);
        }
    }

    playerHeal() {
        if (this.turn !== 'player' || this.isCombatOver) return;

        if (this.player.potions > 0) {
            const healAmount = Dice.d8() + 2;
            this.player.heal(healAmount);
            this.player.potions--;
            this.log(`Player drinks a potion. Healed for ${healAmount} HP.`);
        } else {
            this.log("You have no potions left!");
            return; // Don't end turn if no potion used? Or waste turn? Let's not waste turn.
        }

        this.turn = 'enemy';
        if (this.onTurnChange) this.onTurnChange();
        setTimeout(() => this.enemyTurn(), 1000);
    }

    enemyTurn() {
        if (this.isCombatOver) return;

        this.log(`${this.enemy.name} attacks Player...`);
        const result = this.enemy.attack(this.player);

        if (result.hit) {
            const critText = result.crit ? " (CRITICAL HIT!)" : "";
            this.log(`> ${this.enemy.name} hits! Dealt ${result.damage} damage.${critText}`);
            this.player.takeDamage(result.damage);
        } else {
            this.log(`> ${this.enemy.name} misses.`);
        }

        this.checkCombatStatus();
        if (!this.isCombatOver) {
            this.turn = 'player';
            this.log("Player's turn.");
        }
        if (this.onTurnChange) this.onTurnChange();
    }

    checkCombatStatus() {
        if (this.enemy.isDead) {
            this.log(`${this.enemy.name} is defeated! Victory!`);
            this.isCombatOver = true;

            // Loot drop logic
            if (Dice.d6() >= 4) { // 50% chance
                this.player.potions++;
                this.log("You found a Potion!");
            }
        } else if (this.player.isDead) {
            this.log("Player has been defeated. Game Over.");
            this.isCombatOver = true;
        }
    }
}
