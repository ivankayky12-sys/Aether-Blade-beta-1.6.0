class KeyItem {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.collected = false;
        this.animTime = Math.random() * 100;
    }

    update(player) {
        if (this.collected) return;
        this.animTime += 0.05;

        // Lógica de coleta
        let dx = player.x - this.x;
        let dy = (player.y + player.h / 2) - this.y;
        let dist = Math.hypot(dx, dy);

        if (dist < 80) {
            this.collected = true;
            player.keys = (player.keys || 0) + 1; // Adiciona a chave ao jogador
            
            if (typeof Audio !== 'undefined') Audio.playSFX('energy_gain');
            if (typeof VFX !== 'undefined') VFX.spawnHit(this.x, this.y, '#FFD700', 50);
            
            let msg = document.getElementById('msg-overlay');
            if (msg) {
                msg.innerText = "CHAVE OBTIDA!";
                msg.style.display = 'block'; 
                setTimeout(() => msg.style.display = 'none', 3000);
            }
        }
    }

    draw(ctx) {
        if (this.collected) return;
        ctx.save();

        // SEM animação flutuante — posição fixa no chão
        ctx.translate(this.x, this.y);

        // ── Glow pulsante no lugar da animação ──────────────────────────
        // O brilho pulsa suavemente para indicar que o item pode ser coletado
        let glowAlpha = 0.35 + Math.abs(Math.sin(this.animTime * 1.8)) * 0.25;
        let glowScale = 1.0 + Math.abs(Math.sin(this.animTime * 1.8)) * 0.15;

        if (typeof Backgrounds !== 'undefined' && Backgrounds.getGlowCache) {
            let glowCache = Backgrounds.getGlowCache('#FFD700');
            let tRadius = 70 * glowScale;
            ctx.globalAlpha = glowAlpha;
            ctx.drawImage(glowCache, -tRadius, -tRadius, tRadius * 2, tRadius * 2);
        } else {
            // Glow manual caso Backgrounds não esteja disponível
            ctx.globalAlpha = glowAlpha;
            let grad = ctx.createRadialGradient(0, 0, 0, 0, 0, 70 * glowScale);
            grad.addColorStop(0, 'rgba(255, 215, 0, 0.9)');
            grad.addColorStop(0.5, 'rgba(255, 180, 0, 0.4)');
            grad.addColorStop(1, 'rgba(255, 215, 0, 0)');
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(0, 0, 70 * glowScale, 0, Math.PI * 2);
            ctx.fill();
        }

        ctx.globalAlpha = 1.0;

        // Contorno brilhante ao redor da chave (shadowBlur dourado)
        ctx.shadowColor = '#FFD700';
        ctx.shadowBlur = 10 + Math.abs(Math.sin(this.animTime * 1.8)) * 8;
        
        // Render da Chave (Pixel Art Simples)
        ctx.fillStyle = '#FFD700'; 
        ctx.beginPath(); ctx.arc(0, 0, 18, 0, Math.PI*2); ctx.fill();
        ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI*2); ctx.fill();

        ctx.fillStyle = '#FFD700';
        ctx.fillRect(10, -5, 40, 10); 
        ctx.fillRect(35, 5, 8, 15); 
        ctx.fillRect(20, 5, 8, 10); 

        ctx.restore();
    }
}

// ─────────────────────────────────────────────────────────────────────────────
// BAÚ ALIENÍGENA + RUÍNAS DE CASTELO LOFI
// ─────────────────────────────────────────────────────────────────────────────
class TreasureChest {
    constructor(x, y) {
        // x e y definem a BASE do baú (toca o chão).
        this.x = x;
        this.baseY = y; // y do chão onde o baú e as ruínas estão
        this.w = 64;
        this.h = 48;
        this.y = y - this.h / 2; // centro do baú (usado no draw do baú)

        // Estados: 'closed' → 'opening' → 'open'
        this.state = 'closed';
        this.animTime = Math.random() * 100; // tempo geral (usado nos brilhos)
        this.openTimer = 0;      // progresso da abertura (0→1)
        this.key = null;         // A chave que vai nascer
        this.lidAngle = 0;       // ângulo atual da tampa
        this.particles = [];

        // Pré-renderiza a arte pesada do castelo quebrado em um canvas offscreen!
        // (Otimização brutal para não pesar a CPU do Moon)
        this._renderRuinCache();
    }

    // --- CRIAÇÃO DO CENÁRIO DO CASTELO EM PIXEL ART ---
    _renderRuinCache() {
        this.ruinCache = document.createElement('canvas');
        this.ruinCache.width = 500;
        this.ruinCache.height = 400;
        let rCtx = this.ruinCache.getContext('2d');
        rCtx.imageSmoothingEnabled = false;

        let cx = 250;
        let cy = 380; // Linha do chão no canvas de cache

        // Função interna para criar os blocos da ruína (efeito 3D Pixel Art)
        const drawBlock = (x, y, w, h, baseC, lightC, darkC) => {
            rCtx.fillStyle = baseC;
            rCtx.fillRect(cx + x, cy + y, w, h);
            if (lightC) {
                rCtx.fillStyle = lightC;
                rCtx.fillRect(cx + x, cy + y, w, 2);
                rCtx.fillRect(cx + x, cy + y, 2, h);
            }
            if (darkC) {
                rCtx.fillStyle = darkC;
                rCtx.fillRect(cx + x, cy + y + h - 2, w, 2);
                rCtx.fillRect(cx + x + w - 2, cy + y, 2, h);
            }
        };

        // --- 1. Parede de Fundo Principal ---
        drawBlock(-120, -140, 240, 140, '#060812', '#0a0d1a', '#030408');
        drawBlock(-90, -190, 150, 50, '#060812', '#0a0d1a', '#030408');
        drawBlock(-40, -220, 80, 30, '#060812', '#0a0d1a', '#030408');

        // Tijolos texturizados (Aleatórios nas paredes) para o feeling lofi
        rCtx.fillStyle = '#0a0d1a';
        rCtx.fillRect(cx - 100, cy - 130, 20, 10);
        rCtx.fillRect(cx - 60, cy - 160, 15, 8);
        rCtx.fillRect(cx + 20, cy - 120, 25, 12);
        rCtx.fillRect(cx + 60, cy - 180, 18, 10);

        // --- 2. Pilar Colossal Esquerdo ---
        drawBlock(-170, -250, 50, 250, '#0a0d1a', '#12172b', '#030408');
        drawBlock(-180, -20, 70, 20, '#12172b', '#1e2542', '#0a0d1a'); // Base robusta
        drawBlock(-160, -270, 20, 20, '#0a0d1a', '#12172b', '#030408'); // Quebrado no topo

        // --- 3. Pilar Colossal Direito ---
        drawBlock(120, -180, 50, 180, '#0a0d1a', '#12172b', '#030408');
        drawBlock(110, -20, 70, 20, '#12172b', '#1e2542', '#0a0d1a'); // Base robusta
        drawBlock(130, -200, 25, 20, '#0a0d1a', '#12172b', '#030408'); // Quebrado no topo

        // --- 4. Chão e Altar Sagrado ---
        drawBlock(-190, 0, 380, 20, '#0a0d1a', '#12172b', '#030408'); // Laje aterrada
        drawBlock(-80, -5, 160, 5, '#12172b', '#1e2542', '#0a0d1a'); // Tapete de elevação

        // --- 5. Rachaduras e Detalhes de Destruição ---
        rCtx.fillStyle = '#030408';
        rCtx.fillRect(cx - 150, cy - 120, 15, 4);
        rCtx.fillRect(cx - 145, cy - 116, 4, 25);
        rCtx.fillRect(cx + 135, cy - 80, 18, 4);
        rCtx.fillRect(cx + 140, cy - 100, 4, 20);
        rCtx.fillRect(cx - 30, cy - 80, 4, 30);
        rCtx.fillRect(cx + 20, cy - 120, 4, 25);

        // --- 6. Símbolo Alienígena Gigante (Apagado na parede) ---
        rCtx.strokeStyle = 'rgba(102, 252, 241, 0.1)';
        rCtx.lineWidth = 8;
        rCtx.beginPath(); rCtx.arc(cx, cy - 100, 45, 0, Math.PI, true); rCtx.stroke();
        rCtx.beginPath(); rCtx.moveTo(cx, cy - 100); rCtx.lineTo(cx, cy - 30); rCtx.stroke();
        rCtx.beginPath(); rCtx.moveTo(cx - 25, cy - 65); rCtx.lineTo(cx + 25, cy - 65); rCtx.stroke();

        // --- 7. Veias Neon / Runas Vivas ---
        rCtx.fillStyle = '#9b2dfc'; // Roxo
        rCtx.shadowColor = '#9b2dfc';
        rCtx.shadowBlur = 12;
        rCtx.fillRect(cx - 155, cy - 180, 20, 5);
        rCtx.fillRect(cx - 147, cy - 180, 4, 20);

        rCtx.fillStyle = '#66FCF1'; // Ciano
        rCtx.shadowColor = '#66FCF1';
        rCtx.shadowBlur = 12;
        rCtx.fillRect(cx + 135, cy - 140, 20, 5);
        rCtx.fillRect(cx + 143, cy - 155, 4, 15);
        
        // --- 8. Musgo/Corrupção Alienígena ---
        rCtx.fillStyle = '#0b242e'; 
        rCtx.shadowBlur = 0;
        rCtx.fillRect(cx - 110, cy - 140, 20, 10);
        rCtx.fillRect(cx - 100, cy - 130, 10, 15);
        rCtx.fillRect(cx + 80, cy - 180, 15, 10);
        rCtx.fillRect(cx + 90, cy - 190, 10, 10);
    }

    _recalcCenter() {
        this.y = this.baseY - this.h / 2;
    }

    open() {
        if (this.state !== 'closed') return;
        this.state = 'opening';
        this.openTimer = 0;

        if (typeof Audio !== 'undefined') Audio.playSFX('energy_gain');

        // Partículas Neon explodindo
        for (let i = 0; i < 18; i++) {
            let angle = Math.random() * Math.PI * 2;
            let speed = 1.5 + Math.random() * 3;
            this.particles.push({
                x: this.x, y: this.y - this.h / 2,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed - 2,
                life: 1,
                decay: 0.018 + Math.random() * 0.02,
                color: Math.random() > 0.5 ? '#b026ff' : '#00d4ff',
                size: 3 + Math.random() * 4
            });
        }
    }

    update(player) {
        this.animTime += 0.04;
        this._recalcCenter();

        // Atualiza partículas do baú
        for (let i = this.particles.length - 1; i >= 0; i--) {
            let p = this.particles[i];
            p.x += p.vx; p.y += p.vy; p.vy += 0.08;
            p.life -= p.decay;
            if (p.life <= 0) this.particles.splice(i, 1);
        }

        if (this.state === 'closed') {
            let dx = player.x - this.x;
            let dy = (player.y + player.h / 2) - this.baseY;
            if (Math.hypot(dx, dy) < 150) this.open();
        }

        if (this.state === 'opening') {
            this.openTimer += 0.025;
            this.lidAngle = -1.1 * Math.min(this.openTimer, 1);

            if (this.openTimer >= 0.5 && !this.key) {
                let keyStartY = this.y - this.h / 2 - 5;
                this.key = new KeyItem(this.x, keyStartY);
                this.key._vy = -10;          
                this.key._vx = 2.5;          
                this.key._onGround = false;   
                this.key._launching = true;   
                this.key._restY = null;       
            }

            if (this.openTimer >= 1) {
                this.state = 'open';
            }
        }

        // Física da chave (Lançamento e queda)
        if (this.key && this.key._launching) {
            const gravity = 0.35;
            const friction = 0.92;     

            this.key._vy += gravity;
            this.key.y += this.key._vy;

            if (this.key._vx !== undefined) {
                this.key.x += this.key._vx;
                if (this.key._onGround) {
                    this.key._vx *= friction;
                    if (Math.abs(this.key._vx) < 0.05) this.key._vx = 0;
                }
            }

            let landedOnPlatform = false;
            if (typeof Engine !== 'undefined' && Engine.platforms) {
                for (let p of Engine.platforms) {
                    if (this.key._vy > 0 && this.key.y >= p.y - 5 && this.key.y <= p.y + 20 && this.key.x > p.x && this.key.x < p.x + p.w) {
                        this.key.y = p.y; this.key._vy = 0; this.key._restY = p.y;
                        this.key._onGround = true; landedOnPlatform = true; break;
                    }
                }
            }

            let groundY = (typeof Config !== 'undefined') ? Config.world.floorY : 700;
            if (!landedOnPlatform && this.key.y >= groundY) {
                this.key.y = groundY; this.key._vy = 0; this.key._restY = groundY; this.key._onGround = true;
            }

            if (this.key._restY !== null) {
                this.key.animTime = 0;
                if (!this.key._vx || Math.abs(this.key._vx) < 0.05) this.key._launching = false;
            }
        }

        if (this.key && !this.key._launching) {
            this.key.update(player);
        }
    }

    draw(ctx) {
        // ====================================================================
        // 1. DESENHA O CASTELO ALIENÍGENA (RUÍNAS)
        // ====================================================================
        ctx.save();
        ctx.translate(this.x, this.baseY); // O ponto zero (0,0) é a base no chão

        // Desenha a arte pesada pré-renderizada
        ctx.drawImage(this.ruinCache, -250, -380);

        // Detritos flutuantes movidos a energia alienígena (Animação dinâmica)
        let float1 = Math.sin(this.animTime * 0.8) * 6;
        let float2 = Math.cos(this.animTime * 1.1) * 8;

        ctx.fillStyle = '#0a0d1a'; ctx.fillRect(-140, -290 + float1, 20, 25);
        ctx.fillStyle = '#12172b'; ctx.fillRect(-140, -290 + float1, 20, 3);
        ctx.fillStyle = '#0a0d1a'; ctx.fillRect(130, -220 + float2, 30, 20);
        ctx.fillStyle = '#12172b'; ctx.fillRect(130, -220 + float2, 30, 3);

        // Auras/Vagalumes mágicos ao redor do castelo
        for(let i = 0; i < 4; i++) {
            let pY = -80 - (i * 45) + Math.sin(this.animTime + i) * 12;
            let pX = (i % 2 === 0 ? -90 : 90) + Math.cos(this.animTime * 0.6 + i) * 15;
            ctx.fillStyle = (i % 2 === 0) ? 'rgba(102, 252, 241, 0.5)' : 'rgba(155, 45, 252, 0.5)';
            ctx.beginPath(); ctx.arc(pX, pY, 2.5, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();

        // ====================================================================
        // 2. DESENHA PARTÍCULAS DO BAÚ & CHAVE
        // ====================================================================
        for (let p of this.particles) {
            ctx.save();
            ctx.globalAlpha = p.life * 0.9;
            ctx.fillStyle = p.color;
            ctx.shadowColor = p.color;
            ctx.shadowBlur = 8;
            ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
        }

        if (this.key) {
            this.key.draw(ctx);
        }

        // ====================================================================
        // 3. DESENHA O PRÓPRIO BAÚ
        // ====================================================================
        ctx.save();
        ctx.translate(this.x, this.y); // Translada pro CENTRO DO BAÚ

        const W = this.w; const H = this.h;
        const hw = W / 2; const hh = H / 2;

        let pulse = 0.3 + Math.abs(Math.sin(this.animTime * 0.8)) * 0.25;
        ctx.shadowColor = '#7700ff';
        ctx.shadowBlur = 20 + pulse * 15;

        // Corpo principal
        ctx.fillStyle = '#0d0a1a';
        ctx.fillRect(-hw, -hh + 14, W, H - 14);

        // Bordas
        ctx.fillStyle = '#1a0a33';
        ctx.fillRect(-hw, -hh + 14, 6, H - 14);       
        ctx.fillRect(hw - 6, -hh + 14, 6, H - 14);    
        ctx.fillRect(-hw, H - hh - 6, W, 6);           

        // Linhas neon
        ctx.fillStyle = '#5500cc';
        ctx.fillRect(-hw + 6, -hh + 20, W - 12, 3);
        ctx.fillRect(-hw + 6, -hh + 32, W - 12, 3);

        // Circuito central
        ctx.strokeStyle = '#9933ff'; ctx.lineWidth = 2;
        ctx.shadowColor = '#9933ff'; ctx.shadowBlur = 8;
        ctx.beginPath(); ctx.moveTo(-12, -hh + 38); ctx.lineTo(0, -hh + 26); ctx.lineTo(12, -hh + 38); ctx.stroke();
        ctx.beginPath(); ctx.arc(0, -hh + 38, 5, 0, Math.PI * 2); ctx.stroke();

        // Rebites
        ctx.shadowBlur = 0; ctx.fillStyle = '#00d4ff';
        const rivets = [[-hw + 3, -hh + 17], [hw - 3, -hh + 17], [-hw + 3, H - hh - 3], [hw - 3, H - hh - 3]];
        for (let r of rivets) ctx.fillRect(r[0] - 2, r[1] - 2, 4, 4);

        // --- TAMPA DO BAÚ ---
        ctx.save();
        ctx.translate(-hw, -hh + 14);
        ctx.rotate(this.lidAngle);

        ctx.fillStyle = '#140a2a'; ctx.shadowColor = '#aa00ff'; ctx.shadowBlur = 10;
        ctx.fillRect(0, -16, W, 16);

        ctx.fillStyle = '#220044';
        ctx.fillRect(0, -16, W, 3); ctx.fillRect(0, -1, W, 3);

        ctx.fillStyle = '#6600cc';
        ctx.fillRect(4, -12, W - 8, 2); ctx.fillRect(4, -7, W - 8, 2);

        // Fechadura
        ctx.fillStyle = '#00d4ff'; ctx.shadowColor = '#00d4ff'; ctx.shadowBlur = 12;
        ctx.fillRect(W / 2 - 5, -13, 10, 10);
        ctx.fillStyle = '#003344'; ctx.fillRect(W / 2 - 3, -11, 6, 6);
        ctx.fillStyle = '#00d4ff'; ctx.fillRect(W / 2 - 1, -9, 2, 4);
        ctx.restore(); 

        // Brilho forte de energia quando o baú está se abrindo
        if (this.state === 'opening') {
            let gAlpha = Math.min(this.openTimer, 1) * 0.4;
            ctx.globalAlpha = gAlpha;
            let grad = ctx.createRadialGradient(0, -hh + 5, 0, 0, -hh + 5, 60);
            grad.addColorStop(0, '#ffffff'); grad.addColorStop(0.3, '#aa44ff'); grad.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = grad;
            ctx.beginPath(); ctx.arc(0, -hh + 5, 60, 0, Math.PI * 2); ctx.fill();
            ctx.globalAlpha = 1;
        }

        ctx.restore();
    }
}

// ─────────────────────────────────────────────────────────────────────────────
// SISTEMA DE ITENS — gerencia KeyItems normais e TreasureChests
// ─────────────────────────────────────────────────────────────────────────────
const ItemSystem = {
    list: [],

    spawnKeysForLevel(levelId) {
        this.list = [];
        if (typeof levels !== 'undefined') {
            let lvl = levels.find(l => l.id === levelId);
            if (lvl) {
                // Chaves normais espalhadas
                if (lvl.keys) {
                    lvl.keys.forEach(k => {
                        this.list.push(new KeyItem(k.x, k.y));
                    });
                }
                // Baús do Castelo Alienígena!
                if (lvl.chests) {
                    lvl.chests.forEach(c => {
                        let chest = new TreasureChest(c.x, c.y);
                        this.list.push(chest);
                    });
                }
            }
        }
    },

    update(player) {
        for (let i = this.list.length - 1; i >= 0; i--) {
            let item = this.list[i];
            item.update(player);

            if (item instanceof KeyItem && item.collected) {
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