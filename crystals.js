class Crystal {
    constructor(x, y, type) {
        this.x = x;
        this.y = y;
        this.type = type;
        this.value = type === 'white' ? 1 : 10;
        this.color = type === 'white' ? '#FFFFFF' : '#ED254E';
        
        // Pulo inicial aleatório
        this.vx = (Math.random() - 0.5) * 6;
        this.vy = -5 - Math.random() * 5;
        
        this.landed = false;
        this.animTime = Math.random() * 100;
        
        // --- NOVO: Variáveis para controle da gosma ---
        this.alpha = 1.0;
        this.inLiquid = false;
    }

    update() {
        let isHole = (typeof MapData !== 'undefined') ? MapData.isHole(this.x) : false;
        let liquidY = (typeof Config !== 'undefined') ? Config.world.liquidY : 900;
        let floor = (typeof Config !== 'undefined') ? Config.world.floorY : 700;

        // Checa se tocou na gosma
        if (isHole && this.y >= liquidY && !this.inLiquid) {
            this.inLiquid = true;
            this.landed = false; // Garante que aterrissagem seja cancelada
            
            // Leve splash tóxico quando o cristal encosta na gosma
            if (typeof VFX !== 'undefined' && typeof Config !== 'undefined') {
                VFX.spawnHit(this.x, liquidY, Config.colors.toxic, 8);
            }
        }

        if (this.inLiquid) {
            // Comportamento Afundando na Gosma
            this.vy = 0.5; // Afunda lentamente e de forma constante
            this.vx *= 0.85; // Atrito lateral da gosma
            this.x += this.vx;
            this.y += this.vy;
            
            this.alpha -= 0.015; // Fade suave
            if (this.alpha < 0) this.alpha = 0;
            
            this.animTime += 0.02; // Continua animando devagar
            
        } else if (!this.landed) {
            // Física normal caindo
            this.vy += 0.5; // Gravidade
            this.x += this.vx;
            this.y += this.vy;

            // Checa colisão com plataformas próximas
            if (typeof Engine !== 'undefined') {
                for (let i = 0; i < Engine.platforms.length; i++) {
                    let p = Engine.platforms[i];
                    if (this.x < p.x - 20 || this.x > p.x + p.w + 20) continue;
                    if (this.vy > 0 && this.y >= p.y && this.y <= p.y + 30 && this.x > p.x && this.x < p.x + p.w) {
                        this.y = p.y;
                        this.landed = true;
                        this.vy = 0;
                        this.vx = 0;
                        break;
                    }
                }
            }

            // Colisão com o chão do mundo (APENAS SE NÃO FOR BURACO)
            if (!this.landed && this.y >= floor && !isHole) {
                this.y = floor;
                this.landed = true;
                this.vy = 0;
                this.vx = 0;
            }
        } else {
            // Animação de flutuação após cair em terra firme
            this.animTime += 0.05;
        }
    }

    draw(ctx) {
        if (this.alpha <= 0) return; // Não desenha se estiver totalmente invisível

        ctx.save();
        let floatY = this.landed ? Math.sin(this.animTime) * 6 : 0;
        
        // Ajuste no Y (-21) para que a ponta do cristal gigante (~20px) encoste no chão perfeitamente
        ctx.translate(this.x, this.y - 21 + floatY);

        // Se estiver afundando, diminui o tamanho levemente de acordo com a transparência
        if (this.inLiquid) {
            let scale = 0.7 + 0.3 * this.alpha;
            ctx.scale(scale, scale);
        }

        let masterAlpha = this.alpha;

        // --- SISTEMA DE GLOW ORGÂNICO EM CAMADAS (Aumentado em +30%) ---
        if (typeof Backgrounds !== 'undefined') {
            let glow = Backgrounds.getGlowCache(this.color);
            let t = this.animTime;
            
            // Camada 1: Glow externo (Amplo, suave, pulsação lenta)
            ctx.globalAlpha = (0.15 + Math.sin(t * 1.5) * 0.05) * masterAlpha;
            ctx.drawImage(glow, -82, -82, 164, 164);
            
            // Camada 2: Glow médio (Densidade intermediária)
            ctx.globalAlpha = (0.3 + Math.sin(t * 2.2 + 1) * 0.1) * masterAlpha;
            ctx.drawImage(glow, -46, -46, 92, 92);
            
            // Camada 3: Núcleo do Glow (Intenso e próximo ao cristal)
            ctx.globalAlpha = (0.5 + Math.sin(t * 3) * 0.15) * masterAlpha;
            ctx.drawImage(glow, -28, -28, 56, 56);
        } else {
            // Fallback caso o Backgrounds não esteja disponível
            ctx.globalAlpha = (0.2 + Math.sin(this.animTime * 2) * 0.1) * masterAlpha;
            ctx.fillStyle = this.color;
            ctx.beginPath();
            ctx.arc(0, 0, 46, 0, Math.PI * 2);
            ctx.fill();
        }

        // --- SPRITE PIXEL ART (Aumentado em +30%) ---
        ctx.globalAlpha = 1.0 * masterAlpha;
        ctx.fillStyle = this.color;
        
        // Base geométrica
        ctx.beginPath();
        ctx.moveTo(0, -20);
        ctx.lineTo(14, 0);
        ctx.lineTo(0, 20);
        ctx.lineTo(-14, 0);
        ctx.closePath();
        ctx.fill();

        // Detalhe de luz (Reflexo branco)
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.moveTo(0, -14);
        ctx.lineTo(5, 0);
        ctx.lineTo(0, 10);
        ctx.lineTo(-5, 0);
        ctx.closePath();
        ctx.fill();

        ctx.restore();
    }
}

const CrystalSystem = {
    list: [],

    spawn(x, y) {
        // 95% chance de ser branco, 5% de ser vermelho
        let type = Math.random() < 0.05 ? 'red' : 'white';
        this.list.push(new Crystal(x, y, type));
    },

    update(player) {
        for (let i = this.list.length - 1; i >= 0; i--) {
            let c = this.list[i];
            c.update();

            // Se o cristal sumiu completamente na gosma, remove e encerra interação
            if (c.alpha <= 0) {
                this.list.splice(i, 1);
                continue;
            }

            // Lógica de coleta
            let dx = player.x - c.x;
            let dy = (player.y + player.h / 2) - c.y;
            let dist = Math.hypot(dx, dy);

            // Hitbox ampliada em 30% (de 75 para 98) para acompanhar o novo tamanho
            if (dist < 98) {
                player.addCrystal(c.value);
                
                // Efeitos visuais e sonoros na coleta
                if (typeof Audio !== 'undefined') Audio.playSFX('energy_gain');
                if (typeof VFX !== 'undefined') VFX.spawnHit(c.x, c.y, c.color, 15);
                
                // Remove o cristal coletado
                this.list.splice(i, 1);
            }
        }
    },

    draw(ctx) {
        for (let i = 0; i < this.list.length; i++) {
            this.list[i].draw(ctx);
        }
    },

    clear() {
        this.list = [];
    }
};