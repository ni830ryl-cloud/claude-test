export class Input {
    constructor() {
        this.keys = {};
        this._justPressed = {};

        window.addEventListener('keydown', (e) => {
            if (!this.keys[e.code]) {
                this._justPressed[e.code] = true;
            }
            this.keys[e.code] = true;
            e.preventDefault();
        });

        window.addEventListener('keyup', (e) => {
            this.keys[e.code] = false;
        });
    }

    isDown(code) {
        return !!this.keys[code];
    }

    justPressed(code) {
        return !!this._justPressed[code];
    }

    endFrame() {
        this._justPressed = {};
    }

    get left() { return this.isDown('ArrowLeft') || this.isDown('KeyA'); }
    get right() { return this.isDown('ArrowRight') || this.isDown('KeyD'); }
    get up() { return this.isDown('ArrowUp') || this.isDown('KeyW'); }
    get down() { return this.isDown('ArrowDown') || this.isDown('KeyS'); }
    get fire() { return this.isDown('Space') || this.isDown('KeyZ'); }
    get bomb() { return this.justPressed('KeyX'); }
    get focus() { return this.isDown('ShiftLeft') || this.isDown('ShiftRight'); }
    get enter() { return this.justPressed('Enter') || this.justPressed('Space'); }
}
