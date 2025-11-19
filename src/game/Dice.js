export class Dice {
    static roll(sides) {
        return Math.floor(Math.random() * sides) + 1;
    }

    static d20() {
        return this.roll(20);
    }

    static d6() {
        return this.roll(6);
    }
    
    static d8() {
        return this.roll(8);
    }
}
