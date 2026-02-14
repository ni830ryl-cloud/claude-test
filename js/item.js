import { Entity } from './entity.js';
import { ITEM_TYPES } from './items/itemTypes.js';

export class Item extends Entity {
    constructor(x, y, typeName) {
        super(x, y, 14, 14);
        this.type = 'item';
        this.typeName = typeName;
        this.itemData = ITEM_TYPES[typeName];
        this.color = this.itemData.color;
        this.vy = 1;
        this.lifetime = 480; // 8 seconds
        this.bobFrame = 0;
    }

    update(game) {
        this.bobFrame++;
        this.lifetime--;
        if (this.lifetime <= 0) this.dead = true;

        // Don't call super.update to avoid off-screen kill for items being magnetized
        this.x += this.vx;
        this.y += this.vy;

        // Only kill if way off screen
        if (this.y > 780) this.dead = true;
    }

    applyEffect(player, game) {
        this.itemData.apply(player, game);
    }

    draw(ctx, renderer) {
        const bobY = this.y + Math.sin(this.bobFrame * 0.1) * 2;

        // Flashing when about to expire
        if (this.lifetime < 120 && Math.floor(this.lifetime / 8) % 2 === 0) {
            return;
        }

        // Glow
        ctx.globalAlpha = 0.3;
        renderer.drawCircle(this.x, bobY, 10, this.color);
        ctx.globalAlpha = 1;

        // Background circle
        renderer.drawCircle(this.x, bobY, 7, '#222');
        ctx.strokeStyle = this.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(this.x, bobY, 7, 0, Math.PI * 2);
        ctx.stroke();

        // Symbol
        renderer.drawText(this.itemData.symbol, this.x, bobY - 6, this.color, 10, 'center');
    }
}
