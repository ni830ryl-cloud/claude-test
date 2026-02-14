export class Renderer {
    constructor(ctx) {
        this.ctx = ctx;
        this.screenShake = 0;
        this.shakeIntensity = 0;
    }

    clear(width, height) {
        this.ctx.save();
        if (this.screenShake > 0) {
            const ox = (Math.random() - 0.5) * this.shakeIntensity;
            const oy = (Math.random() - 0.5) * this.shakeIntensity;
            this.ctx.translate(ox, oy);
            this.screenShake--;
        }
    }

    restore() {
        this.ctx.restore();
    }

    shake(frames, intensity = 6) {
        this.screenShake = frames;
        this.shakeIntensity = intensity;
    }

    drawRect(x, y, w, h, color) {
        this.ctx.fillStyle = color;
        this.ctx.fillRect(x - w / 2, y - h / 2, w, h);
    }

    drawCircle(x, y, r, color) {
        this.ctx.fillStyle = color;
        this.ctx.beginPath();
        this.ctx.arc(x, y, r, 0, Math.PI * 2);
        this.ctx.fill();
    }

    drawDiamond(x, y, size, color) {
        this.ctx.fillStyle = color;
        this.ctx.beginPath();
        this.ctx.moveTo(x, y - size);
        this.ctx.lineTo(x + size, y);
        this.ctx.lineTo(x, y + size);
        this.ctx.lineTo(x - size, y);
        this.ctx.closePath();
        this.ctx.fill();
    }

    drawTriangle(x, y, size, color, rotation = 0) {
        this.ctx.fillStyle = color;
        this.ctx.save();
        this.ctx.translate(x, y);
        this.ctx.rotate(rotation);
        this.ctx.beginPath();
        this.ctx.moveTo(0, -size);
        this.ctx.lineTo(size * 0.866, size * 0.5);
        this.ctx.lineTo(-size * 0.866, size * 0.5);
        this.ctx.closePath();
        this.ctx.fill();
        this.ctx.restore();
    }

    drawHexagon(x, y, size, color) {
        this.ctx.fillStyle = color;
        this.ctx.beginPath();
        for (let i = 0; i < 6; i++) {
            const angle = (Math.PI / 3) * i - Math.PI / 6;
            const px = x + size * Math.cos(angle);
            const py = y + size * Math.sin(angle);
            if (i === 0) this.ctx.moveTo(px, py);
            else this.ctx.lineTo(px, py);
        }
        this.ctx.closePath();
        this.ctx.fill();
    }

    drawText(text, x, y, color = '#fff', size = 16, align = 'left') {
        this.ctx.fillStyle = color;
        this.ctx.font = `bold ${size}px monospace`;
        this.ctx.textAlign = align;
        this.ctx.textBaseline = 'top';
        this.ctx.fillText(text, x, y);
    }
}
