/**
 * 3. SISTEMA DE CUTSCENES
 * Gerencia as cenas narrativas, textos, efeitos e a transição entre as fases.
 */

// Cutscene de Introdução: Auron sentado na fogueira, a nave Dreadnought sendo atingida,
// a explosão, o *glitch*, a fuga e a queda. É uma cena longa e complexa.
const IntroCutscene = {
    active: false,
    timer: 0,
    lastUpdateTime: 0,
    subtitleEl: document.getElementById('intro-subtitle'),
    layerEl: document.getElementById('intro-layer'),
    particles: [],
    nebulae: [],
    entryParticles: [],
    capsuleParticles: [], 
    hair: [], 
    currentText: "", // Armazena o texto atual para a digitação
    typingIndex: 0,  // Controla quantas letras já apareceram
    
    start() {
        this.active = true;
        this.timer = 0;
        this.lastUpdateTime = performance.now(); 
        this.particles = [];
        this.nebulae = [];
        this.entryParticles = [];
        this.capsuleParticles = [];
        this.hair = [];
        this.currentText = "";
        this.typingIndex = 0;
        State.current = 'INTRO_CUTSCENE';
        
        UI.showScreen(null);
        UI.el.hud.classList.remove('visible');
        UI.el.controls.classList.remove('visible');
        UI.el.btnPause.classList.add('hidden');
        
        if (!State.showFPS) {
            UI.el.fpsCounter.classList.add('hidden');
        } else {
            UI.el.fpsCounter.classList.remove('hidden');
        }
        
        this.layerEl.classList.remove('hidden');
        this.subtitleEl.style.position = 'relative';
        this.subtitleEl.style.opacity = 1; // Mantém visível para o efeito de digitação
        this.subtitleEl.innerHTML = "";
        
        for(let i=0; i<400; i++) {
            this.particles.push({
                x: Math.random(), y: Math.random(),
                z: Math.random() * 3 + 0.5,
                size: Math.random() * 2.5 + 0.5,
                c: Math.random() > 0.8 ? Config.colors.primary : (Math.random() > 0.5 ? Config.colors.toxic : '#FFF')
            });
        }
        
        for(let i=0; i<4; i++) {
            this.nebulae.push({
                x: Math.random(), y: Math.random(), 
                r: Math.random() * 500 + 300, 
                c: Math.random() > 0.5 ? 'rgba(102, 252, 241, 0.04)' : 'rgba(155, 45, 252, 0.04)'
            });
        }
        
        Audio.init();
        Audio.startIntroBGM();
        Audio.playIntroEngine(); 
        document.getElementById('btn-skip-intro').onclick = () => this.end();
    },
    
    end() {
        if (!this.active) return;
        this.active = false;
        this.layerEl.classList.add('hidden');
        this.subtitleEl.style.opacity = 0;
        this.subtitleEl.style.position = '';
        Audio.stopIntroBGM();
        Audio.stopIntroEngine(); 
        
        let flash = document.createElement('div');
        flash.style.position = 'absolute'; flash.style.inset = '0'; flash.style.background = '#fff'; flash.style.zIndex = '9999'; flash.style.pointerEvents = 'none'; flash.style.transition = 'opacity 1s';
        document.body.appendChild(flash);
        setTimeout(() => { flash.style.opacity = 0; setTimeout(() => flash.remove(), 1000); }, 50);
        
        Engine.start();
    },
    
    // Formata o texto para alinhar à esquerda, dando o efeito real de digitação
    updateTextDisplay() {
        if (!this.currentText) {
            this.subtitleEl.innerHTML = "";
            return;
        }
        let displayed = this.currentText.substring(0, this.typingIndex);
        
        // Contêiner invisível centralizado com alinhamento interno à esquerda
        let html = `
            <div style="display: block; width: 90%; max-width: 420px; margin: 0 auto; text-align: left; min-height: 60px;">
                ${displayed}
            </div>
        `;
        
        this.subtitleEl.innerHTML = html;
    },

    // Inicia a digitação de um novo texto
    setTypingText(text) {
        if (this.currentText !== text) {
            this.currentText = text;
            this.typingIndex = 0;
            this.updateTextDisplay();
        }
    },
    
    update() {
        if (!this.active) return;
        let now = performance.now();
        let delta = now - this.lastUpdateTime;
        
        if (delta >= 16.66) {
            let framesToCatchUp = Math.floor(delta / 16.66);
            if (framesToCatchUp > 5) framesToCatchUp = 5; 
            
            for(let i=0; i<framesToCatchUp; i++) {
                this.timer++;
                this.logicTick(); 
            }
            this.lastUpdateTime += framesToCatchUp * 16.66;
        }
    },

    logicTick() {
        if (this.timer === 2000) Audio.stopIntroEngine(); 

        if (this.timer >= 3200 && this.timer < 3800) {
            for(let i=0; i<4; i++) {
                this.entryParticles.push({
                    x: 30, 
                    y: (Math.random() - 0.5) * 80,
                    vx: -20 - Math.random() * 30, 
                    vy: (Math.random() - 0.5) * 8,
                    life: 1.0,
                    size: Math.random() * 6 + 2
                });
            }
        }
        for(let i = this.entryParticles.length - 1; i >= 0; i--) {
            let p = this.entryParticles[i];
            p.x += p.vx; p.y += p.vy; p.life -= 0.025;
            if(p.life <= 0) this.entryParticles.splice(i, 1);
        }
        
        if (this.timer >= 3800) {
            let endT = this.timer - 3800;
            
            if (endT < 800) {
                let startX = 1800 * 0.85; 
                let startY = -300;
                let fallX = startX - endT * 3.5; 
                let fallY = startY + endT * 1.6;
                
                let pFallX = startX - endT * 1.5;
                let pFallY = startY + endT * 2.8;

                if (fallY < 750) {
                    for(let i=0; i<3; i++) {
                        this.capsuleParticles.push({
                            x: fallX + (Math.random() - 0.5) * 50,
                            y: fallY + (Math.random() - 0.5) * 50,
                            vx: 1 + Math.random() * 3, 
                            vy: -0.5 - Math.random() * 1.5,
                            life: 1.0,
                            type: Math.random() > 0.4 ? 'fire' : 'smoke',
                            size: Math.random() * 25 + 10
                        });
                    }
                } else {
                    for (let p of this.capsuleParticles) {
                        if (p.type === 'fire' || p.type === 'smoke') p.life = 0;
                    }
                }
                
                if (pFallY < 750) {
                    for(let i=0; i<2; i++) {
                        this.capsuleParticles.push({
                            x: pFallX + (Math.random() - 0.5) * 20,
                            y: pFallY + (Math.random() - 0.5) * 20,
                            vx: 0.5 + Math.random() * 2, 
                            vy: -1 - Math.random() * 2,
                            life: 1.0,
                            type: 'player_trail',
                            size: Math.random() * 10 + 5
                        });
                    }
                } else {
                    for (let p of this.capsuleParticles) {
                        if (p.type === 'player_trail') p.life = 0;
                    }
                }
            }
            
            for (let i = this.capsuleParticles.length - 1; i >= 0; i--) {
                let p = this.capsuleParticles[i];
                p.x += p.vx; p.y += p.vy;
                p.life -= (p.type === 'fire' ? 0.04 : (p.type === 'player_trail' ? 0.03 : 0.015));
                p.size += (p.type === 'smoke' ? 1.0 : (p.type === 'player_trail' ? -0.2 : -0.5));
                if (p.life <= 0 || p.size <= 0) this.capsuleParticles.splice(i, 1);
            }
            
            if (this.hair.length === 0) {
                this.hair = Array.from({length: 12}, () => ({x: 0, y: -70, ox: 0, oy: -70}));
            }
            
            this.hair[0].x = -15; 
            this.hair[0].y = -70 + 15 + 35 + Math.sin(this.timer * 0.05) * 2;
            
            for (let i = 1; i < this.hair.length; i++) {
                let h = this.hair[i], prev = this.hair[i-1];
                let vhx = (h.x - h.ox) * 0.65;
                let vhy = (h.y - h.oy) * 0.65;
                h.ox = h.x; h.oy = h.y;
                h.x += vhx; 
                h.y += vhy + 0.4; 
                h.x += Math.sin(this.timer * 0.02 + i * 0.3) * 0.6; 
                
                let d = Math.hypot(h.x - prev.x, h.y - prev.y);
                if (d > 8) { 
                    h.x = prev.x + ((h.x - prev.x)/d) * 8;
                    h.y = prev.y + ((h.y - prev.y)/d) * 8;
                }
            }
        }

        if (this.timer === 3799) Audio.stopIntroBGM();
        if (this.timer === 3800) Audio.playIntroLofiCampfire();

        // ----------------------------------------------------
        // NOVOS EFEITOS SONOROS DE IMPACTO E TRANSIÇÃO
        // ----------------------------------------------------
        if (this.timer === 1200) {
            Audio.playSFX('intro_glitch');
            Audio.playSFX('playerHit'); // Som extra para dar peso
        }
        if (this.timer === 2000) {
            Audio.playSFX('intro_explosion');
        }
        if (this.timer === 2800) {
            Audio.playSFX('fireball'); // Som de queima/atmosfera
        }
        if (this.timer === 4456) {
            Audio.playSFX('intro_explosion'); // Impacto da cápsula tocando o chão
            Audio.playSFX('splash');
        }

        // ----------------------------------------------------
        // NOVA SEQUÊNCIA DE TEXTOS (SCRIPT ATUALIZADO)
        // ----------------------------------------------------
        if (this.timer < 50) this.setTypingText("");
        else if (this.timer < 300) this.setTypingText("Meu pai não governava apenas um planeta...");
        else if (this.timer < 550) this.setTypingText("Ele dominava impérios inteiros entre as estrelas.");
        else if (this.timer < 800) this.setTypingText("Civilizações desapareciam diante do seu poder...");
        else if (this.timer < 1050) this.setTypingText("E galáxias inteiras temiam o seu nome.");
        else if (this.timer < 1200) this.setTypingText("Eu cresci cercado por guerra...");
        else if (this.timer < 1450) this.setTypingText("Mas nunca entendi por que todos tinham tanto medo dele.");
        else if (this.timer < 1650) this.setTypingText("Então... naquela noite...");
        else if (this.timer < 1850) this.setTypingText("Tudo mudou.");
        else if (this.timer < 2000) this.setTypingText("Isso não foi um acidente...");
        else if (this.timer < 2200) this.setTypingText("Foi uma emboscada.");
        else if (this.timer < 2500) this.setTypingText("Alguém queria apagar a linhagem imperial.");
        else if (this.timer < 2800) this.setTypingText("E eu era o último alvo.");
        else if (this.timer < 3100) this.setTypingText("Antes da nave explodir...");
        else if (this.timer < 3400) this.setTypingText("Nona me ejetou em uma cápsula de fuga.");
        else if (this.timer < 3800) this.setTypingText("A cápsula de fuga em chamas caiu em algum lugar deste planeta...");
        else if (this.timer < 4200) this.setTypingText(""); // Pausa limpa para transição visual
        else if (this.timer < 4500) this.setTypingText("Talvez... em algum lugar aqui perto.");
        else if (this.timer < 4800) this.setTypingText("Eu preciso encontrar a cápsula.");
        else if (this.timer < 5100) this.setTypingText("Espero que ela não tenha sido destruída...");
        else if (this.timer < 5400) this.setTypingText("Nona...");
        else if (this.timer < 5700) this.setTypingText("Por favor... esteja bem.");
        else if (this.timer > 5800) this.end();

        // ----------------------------------------------------
        // SISTEMA DE DIGITAÇÃO AUTOMÁTICO
        // ----------------------------------------------------
        if (this.currentText && this.typingIndex < this.currentText.length) {
            // A cada 3 frames (rápido e suave) adiciona uma letra
            if (this.timer % 3 === 0) {
                this.typingIndex++;
                this.updateTextDisplay();
            }
        }
    },

    drawDreadnought(ctx, w, h, cx, cy, t) {
        let shipPan = t * 0.7;
        ctx.save();
        ctx.translate(cx - shipPan + 400, cy);
        
        let engineAlpha = t < 1400 ? 0.4 : (0.4 + Math.sin(t)*0.2);
        if (t > 1500 && Math.random() > 0.8) engineAlpha = 0.1; 
        
        let engineGlow = ctx.createRadialGradient(-1000, 0, 100, -1000, 0, 1200);
        engineGlow.addColorStop(0, `rgba(102, 252, 241, ${engineAlpha})`);
        engineGlow.addColorStop(1, 'transparent');
        ctx.fillStyle = engineGlow; ctx.fillRect(-2200, -1200, 2400, 2400);
        
        ctx.fillStyle = '#060a14'; ctx.strokeStyle = '#1a2b4c'; ctx.lineWidth = 3;
        ctx.beginPath(); 
        ctx.moveTo(800, 0); 
        ctx.lineTo(-400, -400); ctx.lineTo(-1000, -200); ctx.lineTo(-1000, 200); ctx.lineTo(-400, 400); 
        ctx.closePath(); ctx.fill(); ctx.stroke();
        
        ctx.fillStyle = '#0a1122';
        ctx.beginPath(); ctx.moveTo(500, 0); ctx.lineTo(-300, -250); ctx.lineTo(-900, -100); ctx.lineTo(-900, 100); ctx.lineTo(-300, 250); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#0f182b';
        ctx.beginPath(); ctx.moveTo(200, 0); ctx.lineTo(-200, -100); ctx.lineTo(-800, -50); ctx.lineTo(-800, 50); ctx.lineTo(-200, 100); ctx.closePath(); ctx.fill(); ctx.stroke();

        ctx.fillStyle = Config.colors.primary;
        for(let i=-800; i<400; i+=15) {
            if(Math.random() > 0.4) {
                let spread = (800 - Math.abs(i)) * 0.3;
                let ly = (Math.random() - 0.5) * spread;
                let lAlpha = t > 1300 ? (Math.random() > 0.6 ? 0 : 0.4) : (Math.random() * 0.8 + 0.2);
                ctx.globalAlpha = lAlpha;
                ctx.fillRect(i, ly, Math.random()*3+1, Math.random()*2+1);
            }
        }
        ctx.globalAlpha = 1.0;
        
        ctx.fillStyle = `rgba(102, 252, 241, ${t < 1500 ? 0.6 : 0.2})`;
        let wGlow = t < 1500 ? 10 : 3;
        ctx.fillRect(-1020 - wGlow, -150 - wGlow, 40 + wGlow*2, 60 + wGlow*2); 
        ctx.fillRect(-1020 - wGlow, -20 - wGlow, 40 + wGlow*2, 40 + wGlow*2); 
        ctx.fillRect(-1020 - wGlow, 90 - wGlow, 40 + wGlow*2, 60 + wGlow*2);

        ctx.fillStyle = '#fff';
        ctx.fillRect(-1020, -150, 40, 60); ctx.fillRect(-1020, -20, 40, 40); ctx.fillRect(-1020, 90, 40, 60);

        if (t > 1450) {
            let crackAlpha = Math.min(1, (t - 1450) / 300); 
            ctx.globalAlpha = crackAlpha;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';

            let drawCracksPaths = () => {
                ctx.beginPath();
                ctx.moveTo(-150, 20); ctx.lineTo(-250, -60); ctx.lineTo(-320, -40); ctx.lineTo(-450, -120); ctx.lineTo(-500, -100);
                ctx.stroke();

                ctx.beginPath();
                ctx.moveTo(50, -30); ctx.lineTo(-80, 80); ctx.lineTo(-120, 50); ctx.lineTo(-220, 150); ctx.lineTo(-300, 120);
                ctx.stroke();

                ctx.beginPath();
                ctx.moveTo(300, -10); ctx.lineTo(200, -40); ctx.lineTo(120, -20); ctx.lineTo(50, -80);
                ctx.stroke();
                
                ctx.beginPath();
                ctx.moveTo(100, 40); ctx.lineTo(-20, 120); ctx.lineTo(-100, 90); ctx.lineTo(-180, 200);
                ctx.stroke();
            };

            ctx.lineWidth = 12;
            ctx.strokeStyle = 'rgba(255, 0, 0, 0.4)';
            drawCracksPaths();

            ctx.lineWidth = 4;
            ctx.strokeStyle = '#FF4500';
            drawCracksPaths();

            ctx.lineWidth = 1.5;
            ctx.strokeStyle = '#FFFFFF';
            drawCracksPaths();

            ctx.globalAlpha = 1.0;
        }

        if (t >= 1200) {
            if (t > 1250) {
                if (t % 10 < 5) {
                    ctx.fillStyle = '#FF4500';
                    ctx.beginPath(); ctx.arc(-150, -120, 20 + Math.random()*20, 0, Math.PI*2); ctx.fill();
                    ctx.beginPath(); ctx.arc(-300, 100, 30 + Math.random()*30, 0, Math.PI*2); ctx.fill();
                    ctx.beginPath(); ctx.arc(100, -50, 10 + Math.random()*40, 0, Math.PI*2); ctx.fill();
                }
            }

            if (t > 1200 && t < 1500) {
                let beamIntensity = t < 1250 ? (t - 1200)/50 : 1 - (t - 1250)/250;
                if (beamIntensity > 0) {
                    ctx.globalAlpha = beamIntensity;
                    
                    let beamGrad = ctx.createLinearGradient(1500, 0, -800, 0);
                    beamGrad.addColorStop(0, '#fff');
                    beamGrad.addColorStop(0.2, Config.colors.danger);
                    beamGrad.addColorStop(1, 'rgba(237, 37, 78, 0)');
                    
                    ctx.globalCompositeOperation = 'lighter';

                    ctx.fillStyle = beamGrad;
                    ctx.fillRect(-200, -110, 3000, 80); 
                    ctx.fillRect(-400, 80, 3000, 50);   
                    ctx.fillRect(-600, 0, 3000, 100);   
                    
                    ctx.fillStyle = '#FFFFFF';
                    ctx.fillRect(-200, -80, 3000, 20);
                    ctx.fillRect(-400, 95, 3000, 15);
                    ctx.fillRect(-600, 40, 3000, 25);
                    
                    let impact = ctx.createRadialGradient(-200, -70, 0, -200, -70, 300);
                    impact.addColorStop(0, '#fff'); impact.addColorStop(0.3, Config.colors.danger); impact.addColorStop(1, 'transparent');
                    ctx.fillStyle = impact; 
                    ctx.beginPath(); ctx.arc(-200, -70, 300, 0, Math.PI*2); ctx.fill();
                    
                    let impact2 = ctx.createRadialGradient(-400, 105, 0, -400, 105, 200);
                    impact2.addColorStop(0, '#fff'); impact2.addColorStop(0.3, Config.colors.danger); impact2.addColorStop(1, 'transparent');
                    ctx.fillStyle = impact2; 
                    ctx.beginPath(); ctx.arc(-400, 105, 200, 0, Math.PI*2); ctx.fill();
                    
                    let impact3 = ctx.createRadialGradient(-600, 50, 0, -600, 50, 250);
                    impact3.addColorStop(0, '#fff'); impact3.addColorStop(0.3, Config.colors.danger); impact3.addColorStop(1, 'transparent');
                    ctx.fillStyle = impact3; 
                    ctx.beginPath(); ctx.arc(-600, 50, 250, 0, Math.PI*2); ctx.fill();
                    
                    ctx.globalCompositeOperation = 'source-over';
                    ctx.globalAlpha = 1.0;
                }
            }
        }
        ctx.restore();
    },
    
    drawCapsuleBase(ctx) {
        ctx.fillStyle = '#0a0f18';
        ctx.strokeStyle = Config.colors.primary;
        ctx.lineWidth = 18;
        ctx.beginPath();
        ctx.moveTo(150, 0);
        ctx.lineTo(50, -100);
        ctx.lineTo(-200, -80);
        ctx.lineTo(-250, 0);
        ctx.lineTo(-200, 50);
        ctx.lineTo(100, 50);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        
        ctx.fillStyle = Config.colors.primary;
        ctx.beginPath();
        ctx.moveTo(100, -10);
        ctx.lineTo(30, -70);
        ctx.lineTo(0, -70);
        ctx.lineTo(50, -10);
        ctx.fill();
    },

    render(ctx, w, h) {
        if (!this.active) return;
        
        ctx.fillStyle = '#020205'; ctx.fillRect(0, 0, w, h);
        let cx = w/2; let cy = h/2;
        
        ctx.save();
        
        if (this.timer < 2800) {
            let shake = this.timer > 1200 && this.timer < 2000 ? (this.timer < 1250 ? (1250 - this.timer)*0.8 : (this.timer > 1700 ? Math.random()*15 : Math.random()*5)) : 0;
            let sX = shake * (Math.random()-0.5); let sY = shake * (Math.random()-0.5);
            ctx.translate(sX, sY); 

            if (this.timer > 1200 && this.timer < 1230) { 
                let glitchX = (Math.random() - 0.5) * 60;
                ctx.globalCompositeOperation = 'screen';
                ctx.fillStyle = `rgba(255, 0, 0, 0.4)`; ctx.fillRect(glitchX, 0, w, h);
                ctx.fillStyle = `rgba(0, 255, 255, 0.4)`; ctx.fillRect(-glitchX, 0, w, h);
                ctx.globalCompositeOperation = 'source-over';
                
                ctx.fillStyle = '#fff';
                for(let i=0; i<20; i++) ctx.fillRect(0, Math.random()*h, w, Math.random()*5);
            }

            let zoom = 1 + (this.timer * 0.0003);
            ctx.translate(cx, cy); ctx.scale(zoom, zoom); ctx.translate(-cx, -cy);
            
            if (this.timer > 1200) {
                let bgInt = Math.min(0.2, (this.timer - 1200) * 0.001);
                ctx.fillStyle = `rgba(237, 37, 78, ${bgInt})`; ctx.fillRect(0,0,w,h);
            }

            ctx.globalCompositeOperation = 'lighter';
            this.nebulae.forEach(n => {
                let px = (n.x * w + this.timer * 0.05) % (w + n.r*2) - n.r;
                let py = n.y * h;
                let nebGlow = ctx.createRadialGradient(px, py, 0, px, py, n.r);
                nebGlow.addColorStop(0, n.c); nebGlow.addColorStop(1, 'transparent');
                ctx.fillStyle = nebGlow; ctx.beginPath(); ctx.arc(px, py, n.r, 0, Math.PI*2); ctx.fill();
            });
            
            ctx.globalCompositeOperation = 'source-over';
            this.particles.forEach(p => {
                let speedMult = this.timer > 1200 ? 4.0 : 0.15; 
                let px = (p.x * w + this.timer * p.z * speedMult) % w;
                let py = (p.y * h + Math.sin(this.timer * 0.005 + p.x*10) * 10) % h;
                
                if (this.timer > 1200) {
                    ctx.fillStyle = Config.colors.danger;
                    ctx.globalAlpha = Math.random() > 0.2 ? 1 : 0;
                    ctx.fillRect(px, py + (Math.random()-0.5)*5, p.size*6, p.size*0.5); 
                } else {
                    ctx.fillStyle = p.c;
                    ctx.globalAlpha = Math.max(0.1, Math.sin(this.timer*0.02 + p.x*100));
                    ctx.fillRect(px, py, p.size, p.size);
                }
            });
            ctx.globalAlpha = 1.0;
            
            if (this.timer < 2000) {
                this.drawDreadnought(ctx, w, h, cx, cy, this.timer);
            }

            if (this.timer > 1400 && this.timer < 2000) {
                let tPhase = this.timer - 1400; 
                
                ctx.save(); 
                ctx.translate(cx, cy); 
                
                for(let i=0; i<7; i++) {
                    let diveProgress = Math.min(1, tPhase / 150); 
                    let baseDist = 1500 - (1150 * diveProgress);
                    let dist = baseDist + Math.sin(tPhase*0.1 + i*5)*40;
                    
                    let angle = (i/7)*Math.PI*2 + tPhase*0.015;
                    
                    ctx.save(); 
                    ctx.translate(Math.cos(angle)*dist, Math.sin(angle)*dist); 
                    ctx.rotate(angle + Math.PI);
                    
                    let eTrail = ctx.createLinearGradient(0,0, -250, 0);
                    eTrail.addColorStop(0, '#00FFFF'); 
                    eTrail.addColorStop(0.2, '#FF0055'); 
                    eTrail.addColorStop(1, 'transparent');
                    ctx.fillStyle = eTrail; ctx.fillRect(-250, -8, 250, 16);
                    
                    ctx.fillStyle = '#050505'; ctx.strokeStyle = Config.colors.danger; ctx.lineWidth = 3;
                    ctx.beginPath(); ctx.moveTo(40, 0); ctx.lineTo(-30, -25); ctx.lineTo(-10, 0); ctx.lineTo(-30, 25); ctx.closePath(); ctx.fill(); ctx.stroke(); 
                    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-10, 0, 4, 0, Math.PI*2); ctx.fill(); 
                    
                    if (tPhase > 100 + (i*15) && tPhase < 580) {
                        ctx.globalCompositeOperation = 'lighter';
                        ctx.fillStyle = 'rgba(255, 0, 0, 0.6)';
                        ctx.beginPath(); ctx.arc(45, 0, 20, 0, Math.PI*2); ctx.fill();
                        
                        ctx.fillStyle = '#FFFFFF';
                        ctx.beginPath(); ctx.arc(45, 0, 10 + Math.random()*5, 0, Math.PI*2); ctx.fill();

                        if (tPhase % 8 < 6) { 
                            let beamGrad = ctx.createLinearGradient(50, 0, dist, 0);
                            beamGrad.addColorStop(0, '#FFFFFF');
                            beamGrad.addColorStop(0.1, '#FF4500'); 
                            beamGrad.addColorStop(0.8, '#8B0000'); 
                            beamGrad.addColorStop(1, 'transparent');
                            
                            ctx.fillStyle = beamGrad;
                            let beamThickness = 20 + Math.random()*15; 
                            
                            ctx.fillRect(50, -beamThickness/2, dist - 50, beamThickness);
                            ctx.fillStyle = '#FFFFFF';
                            ctx.fillRect(50, -beamThickness/6, dist - 50, beamThickness/3);

                            let expX = dist - 30 - Math.random()*60; 
                            let expSize = 100 + Math.random() * 120; 

                            let blastGrad = ctx.createRadialGradient(expX, 0, 10, expX, 0, expSize);
                            blastGrad.addColorStop(0, '#FFFFFF');
                            blastGrad.addColorStop(0.2, '#FFD700');
                            blastGrad.addColorStop(0.6, '#FF0000');
                            blastGrad.addColorStop(1, 'transparent');

                            ctx.fillStyle = blastGrad;
                            ctx.beginPath(); ctx.arc(expX, 0, expSize, 0, Math.PI*2); ctx.fill();
                        }
                        ctx.globalCompositeOperation = 'source-over';
                    }
                    ctx.restore();
                }
                ctx.restore();
            }
        }
        
        if (this.timer >= 2000 && this.timer < 2800) {
            if (this.timer < 2080) { 
                ctx.fillStyle = '#fff'; ctx.globalAlpha = (2080-this.timer)/80; ctx.fillRect(0,0,w,h); 
                ctx.globalCompositeOperation = 'lighter';
                let exp = ctx.createRadialGradient(cx, cy, 0, cx, cy, 800);
                exp.addColorStop(0, '#FF4500'); exp.addColorStop(0.5, Config.colors.danger); exp.addColorStop(1, 'transparent');
                ctx.fillStyle = exp; ctx.fillRect(0,0,w,h);
                ctx.globalCompositeOperation = 'source-over';
                ctx.globalAlpha = 1; 
            }
            
            ctx.globalCompositeOperation = 'lighter';
            for(let i=0; i<15; i++) {
                let fireT = this.timer - 2000;
                let fr = Math.max(0, 400 - fireT*0.5 + Math.sin(i*10)*100);
                let fx = cx + Math.cos(i)*(fireT*0.8); let fy = cy + Math.sin(i)*(fireT*0.8);
                let fGlow = ctx.createRadialGradient(fx, fy, 0, fx, fy, fr);
                fGlow.addColorStop(0, 'rgba(255, 69, 0, 0.2)'); fGlow.addColorStop(1, 'transparent');
                ctx.fillStyle = fGlow; ctx.beginPath(); ctx.arc(fx, fy, fr, 0, Math.PI*2); ctx.fill();
            }
            ctx.globalCompositeOperation = 'source-over';

            ctx.fillStyle = '#060a14'; ctx.strokeStyle = '#1a2b4c'; ctx.lineWidth = 2;
            for(let i=0; i<30; i++) {
                let dt = this.timer - 2000;
                let dx = Math.cos(i*13)*(dt*3); let dy = Math.sin(i*13)*(dt*3);
                ctx.save(); ctx.translate(cx + dx, cy + dy); ctx.rotate(this.timer*0.02 + i);
                ctx.beginPath(); ctx.moveTo(-30-i, -20); ctx.lineTo(30+i, -10); ctx.lineTo(20, 30+i); ctx.closePath(); ctx.fill(); ctx.stroke(); 
                
                if(Math.random() > 0.8) { ctx.fillStyle = '#FFD700'; ctx.fillRect(0, 0, 4, 4); }
                ctx.restore();
            }
            
            if (this.timer > 2150) {
                let capT = this.timer - 2150;
                let capX = cx - capT * 5; let capY = cy + capT * 2;
                
                ctx.translate(capX, capY); 
                ctx.rotate(Math.atan2(2, -5)); 
                
                let trailLen = 200 + capT * 3; 
                let trailGrad = ctx.createLinearGradient(0, 0, -trailLen, 0);
                trailGrad.addColorStop(0, '#FFFFFF'); 
                trailGrad.addColorStop(0.1, Config.colors.primary); 
                trailGrad.addColorStop(0.6, 'rgba(102, 252, 241, 0.1)'); 
                trailGrad.addColorStop(1, 'transparent');
                
                ctx.globalCompositeOperation = 'lighter';
                ctx.fillStyle = trailGrad;
                
                ctx.beginPath();
                ctx.moveTo(0, -10);
                ctx.lineTo(-trailLen, -45);
                ctx.lineTo(-trailLen - 100, 0); 
                ctx.lineTo(-trailLen, 45);
                ctx.lineTo(0, 10);
                ctx.fill();
                
                let coreGrad = ctx.createLinearGradient(0, 0, -trailLen * 0.4, 0);
                coreGrad.addColorStop(0, '#FFFFFF');
                coreGrad.addColorStop(1, 'transparent');
                ctx.fillStyle = coreGrad;
                
                ctx.beginPath();
                ctx.moveTo(0, -4);
                ctx.lineTo(-trailLen * 0.4, -12);
                ctx.lineTo(-trailLen * 0.5, 0);
                ctx.lineTo(-trailLen * 0.4, 12);
                ctx.lineTo(0, 4);
                ctx.fill();

                ctx.globalCompositeOperation = 'source-over';
                
                ctx.scale(0.15, -0.15);
                this.drawCapsuleBase(ctx);
            }
        }

        else if (this.timer >= 2800 && this.timer < 3800) {
            let atmT = this.timer - 2800;
            
            let planetRadius = w * 1.5;
            let planetY = h + planetRadius - (atmT * 2.5) + 800;
            
            let halo = ctx.createRadialGradient(cx, planetY, planetRadius, cx, planetY, planetRadius + 400);
            halo.addColorStop(0, 'rgba(102, 252, 241, 0.4)'); 
            halo.addColorStop(0.3, 'rgba(155, 45, 252, 0.15)'); 
            halo.addColorStop(1, 'transparent');
            ctx.fillStyle = halo; 
            ctx.beginPath(); ctx.arc(cx, planetY, planetRadius + 400, 0, Math.PI*2); ctx.fill();
            
            ctx.save();
            ctx.beginPath(); ctx.arc(cx, planetY, planetRadius, 0, Math.PI*2);
            ctx.clip();
            
            let pSurface = ctx.createRadialGradient(cx, planetY - planetRadius * 0.8, planetRadius * 0.1, cx, planetY, planetRadius);
            pSurface.addColorStop(0, '#0a1530'); 
            pSurface.addColorStop(0.5, '#040817'); 
            pSurface.addColorStop(1, '#010103'); 
            ctx.fillStyle = pSurface; 
            ctx.fillRect(cx - planetRadius, planetY - planetRadius, planetRadius*2, planetRadius*2);
            
            ctx.fillStyle = 'rgba(15, 24, 60, 0.7)'; 
            ctx.beginPath(); ctx.ellipse(cx - w*0.3, planetY - planetRadius*0.2, w*0.8, w*0.4, 0.2, 0, Math.PI*2); ctx.fill();
            ctx.fillStyle = 'rgba(20, 15, 50, 0.6)'; 
            ctx.beginPath(); ctx.ellipse(cx + w*0.4, planetY + planetRadius*0.1, w, w*0.5, -0.1, 0, Math.PI*2); ctx.fill();
            
            ctx.globalCompositeOperation = 'screen';
            for(let i=0; i<80; i++) {
                let r1 = Math.sin(i*13.5)*43758.5453; r1 = r1 - Math.floor(r1);
                let r2 = Math.cos(i*27.1)*43758.5453; r2 = r2 - Math.floor(r2);
                
                let lx = cx + (r1 - 0.5) * planetRadius * 1.5;
                let ly = planetY + (r2 - 0.5) * planetRadius * 1.5;
                
                if(Math.hypot(lx - cx, ly - planetY) < planetRadius * 0.95 && ly > planetY) {
                    ctx.fillStyle = i % 2 === 0 ? 'rgba(102, 252, 241, 0.8)' : 'rgba(155, 45, 252, 0.8)';
                    ctx.beginPath(); ctx.arc(lx, ly, 1.5 + r1*1.5, 0, Math.PI*2); ctx.fill();
                }
            }
            ctx.globalCompositeOperation = 'source-over';
            
            ctx.globalAlpha = 0.35;
            ctx.strokeStyle = 'rgba(102, 252, 241, 0.4)'; 
            ctx.lineWidth = 35;
            ctx.lineCap = 'round';
            for(let i=0; i<6; i++) {
                let cloudY = planetY - planetRadius * 0.8 + (i * planetRadius * 0.3);
                ctx.beginPath(); ctx.ellipse(cx, cloudY, planetRadius * 0.95, planetRadius * 0.2, 0, Math.PI, Math.PI*2); ctx.stroke();
            }
            ctx.strokeStyle = 'rgba(155, 45, 252, 0.3)'; 
            ctx.lineWidth = 50;
            for(let i=0; i<4; i++) {
                let cloudY = planetY - planetRadius * 0.6 + (i * planetRadius * 0.4);
                ctx.beginPath(); ctx.ellipse(cx + w*0.1, cloudY, planetRadius * 0.85, planetRadius * 0.15, 0.05, Math.PI, Math.PI*2); ctx.stroke();
            }
            ctx.globalAlpha = 1.0;
            
            let shadowGrad = ctx.createLinearGradient(cx, planetY - planetRadius*0.5, cx, planetY + planetRadius*0.8);
            shadowGrad.addColorStop(0, 'rgba(0,0,0,0)');
            shadowGrad.addColorStop(0.5, 'rgba(0,0,0,0.5)');
            shadowGrad.addColorStop(1, 'rgba(0,0,0,0.95)');
            ctx.fillStyle = shadowGrad;
            ctx.fillRect(cx - planetRadius, planetY - planetRadius, planetRadius*2, planetRadius*2);
            
            let innerGlow = ctx.createRadialGradient(cx, planetY, planetRadius * 0.85, cx, planetY, planetRadius);
            innerGlow.addColorStop(0, 'transparent');
            innerGlow.addColorStop(0.9, 'rgba(102, 252, 241, 0.1)');
            innerGlow.addColorStop(1, 'rgba(102, 252, 241, 0.6)');
            ctx.fillStyle = innerGlow;
            ctx.fillRect(cx - planetRadius, planetY - planetRadius, planetRadius*2, planetRadius*2);

            ctx.restore(); 
            
            let atmIntensity = Math.min(1, Math.max(0, (atmT - 400) / 400));
            let shake = atmT > 400 ? (Math.random() - 0.5) * 20 * atmIntensity : 0;
            
            ctx.save();
            ctx.translate(cx + shake, cy - 300 + atmT*0.8 + shake); 
            ctx.rotate(Math.PI/2); 

            if (atmT > 400) {
                ctx.save();
                ctx.globalAlpha = 0.2 + Math.sin(atmT * 0.5) * 0.1;
                ctx.globalCompositeOperation = 'screen';
                for(let i = 0; i < 5; i++) {
                    let waveX = -50 - (atmT * 2 % 60) - i * 50;
                    let waveY = Math.sin(atmT * 0.1 + i) * 30;
                    ctx.beginPath();
                    ctx.ellipse(waveX, waveY, 120 + i * 20, 80 + i * 30, 0, 0, Math.PI * 2);
                    let heatGrad = ctx.createRadialGradient(waveX, waveY, 0, waveX, waveY, 120 + i * 20);
                    heatGrad.addColorStop(0, 'rgba(255, 100, 50, 0.4)');
                    heatGrad.addColorStop(1, 'transparent');
                    ctx.fillStyle = heatGrad;
                    ctx.fill();
                }
                ctx.restore();
            }

            if (atmT > 400) {
                ctx.globalCompositeOperation = 'lighter';

                let trailLen = 800 + Math.random() * 300;
                let trailGrad = ctx.createLinearGradient(0, 0, -trailLen, 0);
                trailGrad.addColorStop(0, '#FFFFFF');
                trailGrad.addColorStop(0.1, '#FFDD55');
                trailGrad.addColorStop(0.4, '#FF4500');
                trailGrad.addColorStop(0.8, '#8B0000');
                trailGrad.addColorStop(1, 'transparent');

                ctx.fillStyle = trailGrad;
                ctx.beginPath();
                ctx.moveTo(35, 0);
                ctx.lineTo(-trailLen, -100 - Math.random() * 60);
                ctx.lineTo(-trailLen - 200, 0);
                ctx.lineTo(-trailLen, 100 + Math.random() * 60);
                ctx.fill();

                let coreGrad = ctx.createLinearGradient(0, 0, -400, 0);
                coreGrad.addColorStop(0, '#FFFFFF');
                coreGrad.addColorStop(0.3, '#FFD700');
                coreGrad.addColorStop(1, 'transparent');
                ctx.fillStyle = coreGrad;
                ctx.beginPath();
                ctx.moveTo(35, 0);
                ctx.lineTo(-400, -40);
                ctx.lineTo(-500, 0);
                ctx.lineTo(-400, 40);
                ctx.fill();

                let shockGrad = ctx.createRadialGradient(45, 0, 10, 45, 0, 100);
                shockGrad.addColorStop(0, '#FFFFFF');
                shockGrad.addColorStop(0.2, '#00FFFF'); 
                shockGrad.addColorStop(0.5, '#FF4500');
                shockGrad.addColorStop(1, 'transparent');
                ctx.fillStyle = shockGrad;
                ctx.beginPath();
                ctx.ellipse(40, 0, 30, 90 + Math.random() * 20, 0, 0, Math.PI*2);
                ctx.fill();

                ctx.globalCompositeOperation = 'source-over';
            }

            if (atmT > 400) {
                ctx.globalCompositeOperation = 'lighter';
                this.entryParticles.forEach(p => {
                    ctx.globalAlpha = p.life;
                    ctx.fillStyle = Math.random() > 0.5 ? '#FFD700' : '#FF4500';
                    let stretch = Math.max(1, p.vx * -0.2);
                    ctx.fillRect(p.x, p.y, p.size * stretch, p.size * 0.7); 
                });
                ctx.globalAlpha = 1.0;
                ctx.globalCompositeOperation = 'source-over';
            }

            ctx.scale(0.22, -0.22);
            
            if (atmT > 400) {
                ctx.globalAlpha = 0.2;
                for(let mb = 1; mb <= 3; mb++) {
                    ctx.save();
                    ctx.translate(-mb * 50 - (Math.random()*10), 0);
                    this.drawCapsuleBase(ctx);
                    ctx.restore();
                }
                ctx.globalAlpha = 1.0;
            }

            this.drawCapsuleBase(ctx);

            if (atmT > 600) {
                ctx.globalCompositeOperation = 'lighter';
                ctx.fillStyle = `rgba(255, 69, 0, ${Math.random() * 0.4 + 0.3})`;
                ctx.beginPath();
                ctx.ellipse(80, 0, 80, 50, 0, 0, Math.PI*2);
                ctx.fill();
                ctx.globalCompositeOperation = 'source-over';
            }
            ctx.restore();
        }

        else if (this.timer >= 3800) {
            let endT = this.timer - 3800;
            
            let grad = ctx.createLinearGradient(0, 0, 0, h); 
            grad.addColorStop(0, '#05071a'); grad.addColorStop(0.5, '#03040c'); grad.addColorStop(1, '#020205'); 
            ctx.fillStyle = grad; ctx.fillRect(0, 0, w, h);
            
            let deltaY = -150; 
            
            Backgrounds.drawMountainLayer(ctx, endT*0.5, h/2 + 200 + deltaY, w, '#060814', 350, 150, 1.2);
            Backgrounds.drawMountainLayer(ctx, endT, h/2 + 300 + deltaY, w, '#080c1a', 250, 120, 2.5);
            
            Backgrounds.drawTreeLayer(ctx, endT*0.5, deltaY, w, h, '#080d22', 0.15, 0.40, 100, 80, 3.1, 0.7);
            Backgrounds.drawTreeLayer(ctx, endT*0.6, deltaY, w, h, '#0a1128', 0.25, 0.55, 150, 120, 4.2, 0.9);
            Backgrounds.drawTreeLayer(ctx, endT*0.8, deltaY, w, h, '#0c1530', 0.40, 0.75, 220, 200, 5.5, 1.1);
            Backgrounds.drawTreeLayer(ctx, endT*1.0, deltaY, w, h, '#0e193b', 0.60, 0.90, 350, 300, 7.1, 1.4);
            
            let groundScreenY = (h / 2) - deltaY + 50;
            
            ctx.fillStyle = '#111';
            ctx.fillRect(0, groundScreenY, w, h);
            
            ctx.strokeStyle = Config.colors.primary;
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.moveTo(0, groundScreenY);
            ctx.lineTo(w, groundScreenY);
            ctx.stroke();

            ctx.fillStyle = '#222';
            for (let j = 0; j < w; j += 300) {
                ctx.fillRect(j + 50, groundScreenY + 20, 100, 50);
            }
            
            if (endT < 800) {
                let startX = 1800 * 0.85; 
                let startY = -300;
                let fallX = startX - endT * 3.5; 
                let fallY = startY + endT * 1.6;
                
                let pFallX = startX - endT * 1.5;
                let pFallY = startY + endT * 2.8;
                
                if (fallY < groundScreenY + 100) {
                    this.capsuleParticles.forEach(p => {
                        if (p.type === 'fire') {
                            ctx.globalCompositeOperation = 'lighter';
                            ctx.fillStyle = `rgba(255, ${Math.floor(80 + Math.random()*100)}, 0, ${p.life})`;
                            ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI*2); ctx.fill();
                        } else if (p.type === 'smoke') {
                            ctx.globalCompositeOperation = 'source-over';
                            ctx.fillStyle = `rgba(15, 15, 18, ${p.life * 0.85})`; 
                            ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI*2); ctx.fill();
                        } else if (p.type === 'player_trail') {
                            ctx.globalCompositeOperation = 'lighter';
                            ctx.fillStyle = `rgba(102, 252, 241, ${p.life * 0.8})`; 
                            ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI*2); ctx.fill();
                        }
                    });
                    ctx.globalCompositeOperation = 'source-over';

                    ctx.save();
                    ctx.translate(fallX, fallY);
                    
                    let capAngle = Math.atan2(1.6, -3.5);
                    ctx.rotate(capAngle + endT * 0.02); 
                    
                    ctx.globalCompositeOperation = 'lighter';
                    let fireAura = ctx.createRadialGradient(0, 0, 10, 0, 0, 90);
                    fireAura.addColorStop(0, 'rgba(255, 200, 50, 0.9)');
                    fireAura.addColorStop(0.5, 'rgba(255, 60, 0, 0.5)');
                    fireAura.addColorStop(1, 'transparent');
                    ctx.fillStyle = fireAura;
                    ctx.beginPath(); ctx.arc(0, 0, 90, 0, Math.PI*2); ctx.fill();
                    ctx.globalCompositeOperation = 'source-over';
                    
                    ctx.scale(0.18, -0.18);
                    this.drawCapsuleBase(ctx);
                    ctx.restore();
                    
                } else if (fallY >= groundScreenY + 100 && fallY < groundScreenY + 250) {
                    ctx.globalCompositeOperation = 'lighter';
                    let imp = ctx.createRadialGradient(fallX, groundScreenY, 0, fallX, groundScreenY, 1500);
                    imp.addColorStop(0, 'rgba(255, 69, 0, 0.9)'); 
                    imp.addColorStop(0.4, 'rgba(102, 252, 241, 0.5)'); 
                    imp.addColorStop(1, 'transparent');
                    ctx.fillStyle = imp; ctx.beginPath(); ctx.arc(fallX, groundScreenY, 1500, 0, Math.PI*2); ctx.fill();
                    ctx.globalCompositeOperation = 'source-over';
                }
                
                if (pFallY < groundScreenY) {
                    ctx.save();
                    ctx.translate(pFallX, pFallY);
                    ctx.rotate(-endT * 0.15); 
                    
                    ctx.fillStyle = Config.colors.primary;
                    ctx.fillRect(-15, -20, 30, 40);
                    ctx.fillStyle = '#fff';
                    ctx.fillRect(-20, -30, 40, 20);
                    ctx.restore();
                } else if (pFallY >= groundScreenY && pFallY < groundScreenY + 80) {
                    ctx.globalCompositeOperation = 'lighter';
                    let imp = ctx.createRadialGradient(pFallX, groundScreenY, 0, pFallX, groundScreenY, 300);
                    imp.addColorStop(0, 'rgba(102, 252, 241, 0.8)'); imp.addColorStop(1, 'transparent');
                    ctx.fillStyle = imp; ctx.beginPath(); ctx.arc(pFallX, groundScreenY, 300, 0, Math.PI*2); ctx.fill();
                    ctx.globalCompositeOperation = 'source-over';
                }
                
            } else {
                let fireT = endT - 800;
                let fade = Math.min(1, fireT / 200);
                let finalZoom = 1 + fade * 0.3; 
                
                ctx.translate(cx, groundScreenY);
                ctx.scale(finalZoom, finalZoom);
                
                ctx.globalAlpha = fade;
                
                Backgrounds.drawFirepit(ctx, 0, 0);
                
                ctx.save();
                ctx.translate(-70, 0);
                
                let px = 0; let py = -70; 
                let ph = 70;
                let sitOff = 35;
                
                ctx.lineCap = 'round'; ctx.lineJoin = 'round';
                for (let i = 1; i < this.hair.length; i++) {
                    ctx.strokeStyle = i < 6 ? '#fff' : Config.colors.hairDark;
                    ctx.lineWidth = 14 - i;
                    ctx.beginPath(); 
                    ctx.moveTo(this.hair[i-1].x, this.hair[i-1].y); 
                    ctx.lineTo(this.hair[i].x, this.hair[i].y); 
                    ctx.stroke();
                }

                ctx.fillStyle = "#fff"; 
                ctx.fillRect(px + 12, py + ph - 25, 14, 25);
                
                ctx.fillStyle = Config.colors.primary; 
                ctx.fillRect(px - 20, py + sitOff, 40, ph - sitOff);
                ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; 
                ctx.strokeRect(px - 20, py + sitOff, 40, ph - sitOff);
                
                ctx.fillStyle = '#000'; 
                let ex = px + 6;
                ctx.fillRect(ex, py + 15 + sitOff, 5, 8);
                ctx.fillRect(ex + 10, py + 15 + sitOff, 5, 8);
                
                ctx.restore();
                
                ctx.save();
                ctx.setTransform(1, 0, 0, 1, 0, 0); 
                
                let vignette = ctx.createRadialGradient(cx, groundScreenY - 50, h * 0.2, cx, groundScreenY - 50, h);
                vignette.addColorStop(0, 'rgba(2, 2, 5, 0)');
                vignette.addColorStop(0.65, 'rgba(2, 2, 5, 0.7)');
                vignette.addColorStop(1, 'rgba(2, 2, 5, 1)');
                ctx.fillStyle = vignette;
                ctx.fillRect(0, 0, w, h);

                let fgLeft = ctx.createRadialGradient(w * 0.1, h * 0.8, 0, w * 0.1, h * 0.8, w * 0.3);
                fgLeft.addColorStop(0, 'rgba(3, 5, 12, 0.9)');
                fgLeft.addColorStop(1, 'rgba(3, 5, 12, 0)');
                ctx.fillStyle = fgLeft;
                ctx.beginPath(); ctx.arc(w * 0.1, h * 0.8, w * 0.3, 0, Math.PI*2); ctx.fill();

                let fgRight = ctx.createRadialGradient(w * 0.9, h * 0.9, 0, w * 0.9, h * 0.9, w * 0.4);
                fgRight.addColorStop(0, 'rgba(2, 3, 8, 0.9)');
                fgRight.addColorStop(1, 'rgba(2, 3, 8, 0)');
                ctx.fillStyle = fgRight;
                ctx.beginPath(); ctx.arc(w * 0.9, h * 0.9, w * 0.4, 0, Math.PI*2); ctx.fill();

                ctx.restore();
                
                ctx.globalAlpha = 1.0;
            }
        }
        
        ctx.restore();

        if (this.timer < 180) {
            let fadeAlpha = Math.max(0, 1.0 - (this.timer / 180));
            ctx.fillStyle = `rgba(2, 2, 5, ${fadeAlpha})`; 
            ctx.fillRect(0, 0, w, h);
        }
    }
};

// Cutscene de Transição: Diálogo entre Auron e Nona, explosão final e fim da Nona.
const TransitionCutscene = {
    active: false,
    timer: 0,
    lastUpdateTime: 0,
    subtitleEl: document.getElementById('intro-subtitle'),
    layerEl: document.getElementById('intro-layer'),
    dustParticles: [],
    
    script: [],
    stepIndex: 0,
    typingIndex: 0,
    isTyping: false,
    isWaitingInput: false,
    currentEmotion: 'sad',
    eventTimer: 0,
    shieldActive: false,
    shieldTimer: 0,
    isFinalBoom: false,
    boomTimer: 0,
    auronHair: [],
    isAlarmTriggered: false, 
    
    blinkTimer: 100, 
    isBlinking: false,

    start() {
        this.active = true;
        this.timer = 0;
        this.lastUpdateTime = performance.now();
        this.dustParticles = [];
        this.auronHair = Array.from({length: 18}, () => ({x: 0, y: 0, ox: 0, oy: 0}));
        State.current = 'TRANSITION_CUTSCENE';
        
        this.isAlarmTriggered = false; 
        
        UI.showScreen(null);
        UI.el.hud.classList.remove('visible');
        UI.el.controls.classList.remove('visible');
        UI.el.btnPause.classList.add('hidden');
        if (UI.el.fpsCounter) UI.el.fpsCounter.classList.add('hidden');
        if (UI.el.coordsCounter) UI.el.coordsCounter.classList.add('hidden');
        
        this.layerEl.classList.remove('hidden');
        this.subtitleEl.innerHTML = '';
        this.subtitleEl.style.position = 'absolute';
        this.subtitleEl.style.bottom = '15px';
        this.subtitleEl.style.left = '50%';
        this.subtitleEl.style.transform = 'translateX(-50%)';
        this.subtitleEl.style.width = '100%';
        
        if (!document.getElementById('dialogue-styles')) {
            let style = document.createElement('style');
            style.id = 'dialogue-styles';
            style.innerHTML = `
                @keyframes blink-cursor { 0% { opacity: 1; } 50% { opacity: 0; } 100% { opacity: 1; } }
                .dialogue-cursor { animation: blink-cursor 1s infinite; display: inline-block; margin-left: 8px; color: #66FCF1; font-size: 14px; vertical-align: middle; }
            `;
            document.head.appendChild(style);
        }

        this.layerEl.style.pointerEvents = 'auto'; 
        this._boundInputHandler = (e) => this.handleInput(e);
        this.layerEl.addEventListener('pointerdown', this._boundInputHandler);
        
        let skipBtn = document.getElementById('btn-skip-intro');
        if (skipBtn) skipBtn.onclick = () => this.end();
        
        Audio.updateAmbient(0); 

        Audio.startTransitionBGM(); 
        
        Audio.startTransitionEngine();
        Audio.fadeTransitionEngine();
        
        for (let i = 0; i < 40; i++) {
            this.dustParticles.push({
                x: Math.random(),
                y: Math.random(),
                size: Math.random() * 3 + 1,
                speed: Math.random() * 0.4 + 0.1,
                offset: Math.random() * 100
            });
        }

        this.script = [
            { t: "event", action: "start", wait: 350 },
            { n: "NONA", c: "#66FCF1", txt: "Auron...", emo: "sad" },
            { n: "NONA", c: "#66FCF1", txt: "Meu pequenino...", emo: "sad" },
            { n: "AURON", c: "#FFFFFF", txt: "N-Nona...?", emo: "confused" },
            { n: "AURON", c: "#FFFFFF", txt: "O que aconteceu com a cápsula de fuga...?", emo: "confused" },
            { n: "NONA", c: "#66FCF1", txt: "Os danos são críticos...", emo: "sad" },
            { n: "NONA", c: "#66FCF1", txt: "O cristal principal foi rachado durante a queda...", emo: "sad" },
            { n: "NONA", c: "#66FCF1", txt: "Os sistemas estão entrando em colapso...", emo: "sad" },
            { n: "NONA", c: "#66FCF1", txt: "Eu consegui apagar todos os rastros da sua fuga.", emo: "serious" },
            { n: "NONA", c: "#66FCF1", txt: "Eles acreditam que o Jovem Mestre morreu na explosão.", emo: "serious" },
            { n: "AURON", c: "#FFFFFF", txt: "...eles ainda estão procurando por mim?", emo: "scared" },
            { n: "NONA", c: "#66FCF1", txt: "Sim.", emo: "sad" },
            { n: "NONA", c: "#66FCF1", txt: "Mas não neste planeta.", emo: "serious" },
            { n: "NONA", c: "#66FCF1", txt: "Eu escondi sua presença daqui...", emo: "serious" },
            { n: "NONA", c: "#66FCF1", txt: "...por enquanto você está seguro.", emo: "serious" },
            { n: "AURON", c: "#FFFFFF", txt: "Que lugar é esse...?", emo: "confused" },
            { n: "NONA", c: "#66FCF1", txt: "Um dos primeiros mundos conquistados pelo seu pai.", emo: "serious" },
            { n: "NONA", c: "#66FCF1", txt: "Antes do império existir como hoje.", emo: "serious" },
            { n: "NONA", c: "#66FCF1", txt: "Existem ruínas antigas espalhadas por este planeta...", emo: "serious" },
            { n: "NONA", c: "#66FCF1", txt: "Bases esquecidas...", emo: "serious" },
            { n: "NONA", c: "#66FCF1", txt: "Tecnologias abandonadas...", emo: "serious" },
            { n: "NONA", c: "#66FCF1", txt: "...e uma câmara de hibernação.", emo: "serious" },
            { n: "AURON", c: "#FFFFFF", txt: "Uma câmara de hibernação...?", emo: "confused" },
            { n: "NONA", c: "#66FCF1", txt: "Sim.", emo: "sad" },
            { n: "NONA", c: "#66FCF1", txt: "Eu vou transferir minha consciência para ela.", emo: "sad" },
            { n: "NONA", c: "#66FCF1", txt: "Antes que esta cápsula de fuga exploda.", emo: "sad" },
            { n: "AURON", c: "#FFFFFF", txt: "NÃO!", emo: "shocked", sfx: "intro_glitch" },
            { n: "AURON", c: "#FFFFFF", txt: "Você vai desaparecer também?!", emo: "desperate" },
            { n: "NONA", c: "#66FCF1", txt: "Auron...", emo: "sad" },
            { n: "NONA", c: "#66FCF1", txt: "Escute minha voz com atenção agora.", emo: "serious" },
            { n: "AURON", c: "#FFFFFF", txt: "Por favor...", emo: "desperate" },
            { n: "AURON", c: "#FFFFFF", txt: "Nona...", emo: "desperate" },
            { n: "AURON", c: "#FFFFFF", txt: "Não me deixa sozinho...", emo: "desperate" },
            { n: "AURON", c: "#FFFFFF", txt: "Eu não consigo sem você...", emo: "desperate" },
            { n: "AURON", c: "#FFFFFF", txt: "Eu tenho medo...", emo: "scared" },
            { n: "NONA", c: "#66FCF1", txt: "Meu pequenino...", emo: "sad" },
            { n: "NONA", c: "#66FCF1", txt: "Desde o dia em que você nasceu...", emo: "sad" },
            { n: "NONA", c: "#66FCF1", txt: "...minha missão sempre foi proteger você.", emo: "sad" },
            { n: "NONA", c: "#66FCF1", txt: "E mesmo que minha voz desapareça...", emo: "sad" },
            { n: "NONA", c: "#66FCF1", txt: "...isso nunca vai mudar.", emo: "sad" },
            { n: "AURON", c: "#FFFFFF", txt: "EU NÃO QUERO FICAR SOZINHO!", emo: "shocked", sfx: "intro_glitch" },
            { n: "AURON", c: "#FFFFFF", txt: "Por favor Nona...", emo: "desperate" },
            { n: "AURON", c: "#FFFFFF", txt: "Eu não consigo...", emo: "desperate" },
            { n: "AURON", c: "#FFFFFF", txt: "Eu não consigo sem você...", emo: "desperate" },
            { n: "NONA", c: "#66FCF1", txt: "Auron...", emo: "serious" },
            { n: "NONA", c: "#66FCF1", txt: "Você consegue.", emo: "serious" },
            { n: "NONA", c: "#66FCF1", txt: "Você é mais forte do que imagina.", emo: "serious" },
            { n: "NONA", c: "#66FCF1", txt: "Seu pai construiu impérios...", emo: "serious" },
            { n: "NONA", c: "#66FCF1", txt: "...mas você possui algo que ele nunca teve.", emo: "serious" },
            { n: "AURON", c: "#FFFFFF", txt: "...o quê?", emo: "confused" },
            { n: "NONA", c: "#66FCF1", txt: "Um coração gentil.", emo: "sad" },
            { t: "event", action: "silence_explosion", wait: 60 },
            { n: "NONA", c: "#66FCF1", txt: "Auron...", emo: "sad" },
            { n: "NONA", c: "#66FCF1", txt: "Não há mais tempo.", emo: "sad" },
            { n: "NONA", c: "#66FCF1", txt: "A câmara de hibernação fica dentro da base antiga.", emo: "sad", sfx: "heal_success", sfx2: "shield" },
            { n: "NONA", c: "#66FCF1", txt: "Me encontre lá...", emo: "sad" },
            { n: "NONA", c: "#66FCF1", txt: "Prometa para mim que vai sobreviver.", emo: "serious" },
            { n: "AURON", c: "#FFFFFF", txt: "NONA!!", emo: "shocked", sfx: "intro_glitch" },
            { n: "NONA", c: "#66FCF1", txt: "Viva, Auron...", emo: "sad" },
            { n: "NONA", c: "#66FCF1", txt: "...e me encontre...", emo: "sad" },
            { n: "NONA", c: "#66FCF1", txt: "...na câmara...", emo: "sad" },
            { n: "NONA", c: "#66FCF1", txt: "Meu pequeno garotinho Auron...", emo: "sad" },
            { t: "event", action: "final_boom", wait: 120 }
        ];

        this.stepIndex = 0;
        this.processNextStep();
    },
    
    end() {
        if (!this.active) return;
        this.active = false;
        this.layerEl.classList.add('hidden');
        this.subtitleEl.style.opacity = 0;
        this.subtitleEl.innerHTML = ''; 
        this.subtitleEl.style.position = ''; 
        this.subtitleEl.style.bottom = '';
        this.subtitleEl.style.transform = '';

        this.layerEl.style.pointerEvents = 'none';
        this.layerEl.removeEventListener('pointerdown', this._boundInputHandler);
        
        Audio.stopTransitionBGM(); 
        Audio.stopShipAlarm();
        Audio.stopTransitionEngine();
        Audio.stopVoiceBabble(); 
        
        let flash = document.createElement('div');
        flash.style.position = 'absolute'; flash.style.inset = '0'; flash.style.background = '#fff'; flash.style.zIndex = '9999'; flash.style.pointerEvents = 'none'; flash.style.transition = 'opacity 2s ease-in-out';
        document.body.appendChild(flash);
        setTimeout(() => { flash.style.opacity = 0; setTimeout(() => flash.remove(), 2000); }, 100);
        
        // Limpa os checkpoints da Fase 1 ANTES de mudar de fase
        State.activeCheckpoint = null;
        State.checkpoints.forEach(cp => cp.active = false);
        
        State.currentLevel = 2;
        SaveSystem.save(State.currentWorld, 2, State.playtime);
        
        Engine.loadLevel(2, true); 
        Engine.lastFrameTime = performance.now();
        Engine.loop(performance.now());
    },
    
    handleInput(e) {
        if (!this.active || State.current !== 'TRANSITION_CUTSCENE') return;
        if (e && e.cancelable && e.type === 'touchstart') e.preventDefault(); 

        let step = this.script[this.stepIndex];
        if (step && step.t !== 'event') {
            if (this.isTyping) {
                this.isTyping = false;
                this.typingIndex = step.txt.length;
                this.isWaitingInput = true;
                this.updateTextDisplay(step);
                Audio.stopVoiceBabble(); 
            } else if (this.isWaitingInput) {
                this.isWaitingInput = false;
                this.stepIndex++;
                this.processNextStep();
            }
        }
    },

    processNextStep() {
        let step = this.script[this.stepIndex];
        if (!step) {
            this.end();
            return;
        }

        if (step.t === 'event') {
            this.subtitleEl.innerHTML = '';
            this.subtitleEl.style.opacity = 0; 
            if (step.action === 'start') {
            } else if (step.action === 'silence_explosion') {
            } else if (step.action === 'final_boom') {
                Audio.playSFX('intro_explosion');
                Audio.playSFX('intro_glitch');
                Audio.stopShipAlarm();
                this.isFinalBoom = true;
            }
            this.eventTimer = step.wait;
        } else {
            this.isTyping = true;
            this.typingIndex = 0;
            this.isWaitingInput = false;
            this.currentEmotion = step.emo || 'sad';
            if (step.sfx) Audio.playSFX(step.sfx);
            if (step.sfx2 === 'shield') this.shieldActive = true;
            
            if (step.txt === "NÃO!") {
                this.isAlarmTriggered = true;
                Audio.startShipAlarm();
                Audio.surgeTransitionEngine(); 
            }
            
            Audio.startVoiceBabble(step.n, this.currentEmotion);
            
            this.updateTextDisplay(step);
        }
    },

    updateTextDisplay(step) {
        if (!step || !step.txt) {
            this.subtitleEl.innerHTML = '';
            this.subtitleEl.style.opacity = 0;
            return;
        }

        let displayed = step.txt.substring(0, this.typingIndex);
        let cursorHtml = this.isWaitingInput ? '<span class="dialogue-cursor">▼</span>' : '';

        let html = `
            <div style="background: rgba(2, 5, 12, 0.9); border: 1px solid ${step.c}; border-radius: 6px; padding: 8px 16px; display: block; width: 90%; max-width: 420px; min-height: 70px; margin: 0 auto; box-sizing: border-box; box-shadow: 0 8px 25px rgba(0,0,0,0.9), inset 0 0 10px ${step.c}33; text-align: left; backdrop-filter: blur(4px); pointer-events: none; margin-bottom: 15px;">
                <div style="color: ${step.c}; font-size: 11px; font-weight: bold; letter-spacing: 1px; margin-bottom: 3px; font-family: 'Cinzel', serif; text-transform: uppercase;">[${step.n}]</div>
                <div style="color: #ffffff; font-size: 13px; letter-spacing: 0.5px; line-height: 1.4; font-family: 'Montserrat', sans-serif; text-shadow: 0 2px 4px rgba(0,0,0,0.8); min-height: 36px;">${displayed}${cursorHtml}</div>
            </div>
        `;
        
        this.subtitleEl.innerHTML = html;
        this.subtitleEl.style.opacity = 1;
    },
    
    update() {
        if (!this.active) return;
        let now = performance.now();
        let delta = now - this.lastUpdateTime;
        
        if (delta >= 16.66) {
            let framesToCatchUp = Math.floor(delta / 16.66);
            if (framesToCatchUp > 5) framesToCatchUp = 5; 
            for(let i=0; i<framesToCatchUp; i++) {
                this.timer++;
                this.logicTick(); 
            }
            this.lastUpdateTime += framesToCatchUp * 16.66;
        }
    },

    logicTick() {
        if (this.eventTimer > 0) {
            this.eventTimer--;
            if (this.eventTimer <= 0) {
                this.stepIndex++;
                this.processNextStep();
            }
        } else if (this.isTyping) {
            if (this.timer % 4 === 0) {
                let step = this.script[this.stepIndex];
                this.typingIndex++;

                if (this.typingIndex >= step.txt.length) {
                    this.typingIndex = step.txt.length;
                    this.isTyping = false;
                    this.isWaitingInput = true;
                    Audio.stopVoiceBabble(); 
                }
                this.updateTextDisplay(step);
            }
        }
        
        this.blinkTimer--;
        if (this.blinkTimer <= 0) {
            this.isBlinking = !this.isBlinking;
            this.blinkTimer = this.isBlinking ? 8 : 150 + Math.random() * 100;
        }

        let w = typeof Engine !== 'undefined' ? Engine.canvas.width : window.innerWidth;
        let h = typeof Engine !== 'undefined' ? Engine.canvas.height : window.innerHeight;
        let cx = w / 2;
        let cy = h / 2 - 40;

        let isWalkingPhase = this.timer < 350;
        let isDesperate = this.currentEmotion === 'desperate';
        let isScared = this.currentEmotion === 'scared';
        let isShocked = this.currentEmotion === 'shocked';
        
        let ax, ay;
        let breath = 0;
        let aScale = 1;

        if (isWalkingPhase) {
            let walkProgress = Math.max(0, (this.timer - 120) / 230);
            aScale = 0.5 + Math.pow(walkProgress, 2) * 6.5;
            ax = cx;
            ay = h * 0.55 + walkProgress * (h * 0.45);
            let walkAnim = this.timer * 0.2;
            let bodyBob = Math.abs(Math.sin(walkAnim)) * 2;
            this.auronHair[0].x = ax;
            this.auronHair[0].y = ay + (-45 - bodyBob) * aScale; 
        } else {
            ax = cx - 120;
            ay = cy + 40;
            let breathSpeed = isDesperate ? 0.15 : 0.05;
            let breathAmp = isDesperate ? 6 : (isScared ? 4 : 2);
            breath = Math.sin(this.timer * breathSpeed) * breathAmp;
            this.auronHair[0].x = ax;
            this.auronHair[0].y = ay - 45 + breath;
        }

        if (this.timer === 350) {
            for(let i=0; i<18; i++) { this.auronHair[i].x = ax; this.auronHair[i].y = ay - 45 + breath; this.auronHair[i].ox = ax; this.auronHair[i].oy = ay - 45 + breath; }
        }

        for(let i=1; i<18; i++) {
            let hPt = this.auronHair[i], pPt = this.auronHair[i-1];
            let vhx = (hPt.x - hPt.ox) * 0.65;
            let vhy = (hPt.y - hPt.oy) * 0.65;
            hPt.ox = hPt.x; hPt.oy = hPt.y;
            hPt.x += vhx; 
            hPt.y += vhy + (0.4 * aScale); 
            
            hPt.x += Math.sin(this.timer * 0.05 + i * 0.2) * (1.5 * aScale); 
            
            if (!isWalkingPhase) {
                if (isShocked) hPt.y -= 2;
                if (isDesperate) hPt.x += (Math.random()-0.5)*2;
            }

            let d = Math.hypot(hPt.x - pPt.x, hPt.y - pPt.y);
            let targetD = 10 * aScale; 
            if (d > targetD) { hPt.x = pPt.x + ((hPt.x - pPt.x)/d) * targetD; hPt.y = pPt.y + ((hPt.y - pPt.y)/d) * targetD; }
        }
    },

    render(ctx, w, h) {
        if (!this.active) return;
        
        let cx = w / 2;
        let cy = h / 2 - 40; 

        ctx.fillStyle = '#010204'; 
        ctx.fillRect(0, 0, w, h);
        
        ctx.save();
        
        let shake = 0;
        let isScared = this.currentEmotion === 'scared';
        let isDesperate = this.currentEmotion === 'desperate';
        let isShocked = this.currentEmotion === 'shocked';

        if (isScared) shake = 2;
        if (isDesperate) shake = 5;
        if (isShocked) shake = 8;
        if (this.isFinalBoom) shake = 25;

        if (this.isAlarmTriggered && !this.isFinalBoom) {
            shake += 1;
        }

        if (shake > 0) {
            ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
        }

        if (this.timer < 350) {
            ctx.fillStyle = '#020408'; ctx.fillRect(0, 0, w, h);
            ctx.fillStyle = '#010102'; ctx.beginPath(); ctx.moveTo(w*0.2, h); ctx.lineTo(w*0.3, h*0.2); ctx.lineTo(w*0.8, h*0.1); ctx.lineTo(w, h); ctx.fill();
            let doorOpen = Math.max(0, this.timer - 60) / 100; 
            if (doorOpen > 1) doorOpen = 1;
            if (doorOpen > 0) {
                let lightW = 100 + doorOpen * w; let lightH = 200 + doorOpen * h;
                let doorGlow = ctx.createRadialGradient(cx, h*0.7, 0, cx, h*0.7, lightW); doorGlow.addColorStop(0, `rgba(237, 37, 78, ${doorOpen * 0.8})`); doorGlow.addColorStop(1, 'transparent');
                ctx.fillStyle = doorGlow; ctx.beginPath(); ctx.moveTo(cx - lightW*0.2, h*0.3); ctx.lineTo(cx + lightW*0.2, h*0.3); ctx.lineTo(cx + lightW*0.6, h); ctx.lineTo(cx - lightW*0.6, h); ctx.fill();
            }
            if (this.timer >= 120) {
                let walkProgress = Math.max(0, (this.timer - 120) / 230); let aScale = 0.5 + Math.pow(walkProgress, 2) * 6.5; let ax = cx; let ay = h * 0.55 + walkProgress * (h * 0.45); 
                ctx.save();
                ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
                for(let i=1; i<18; i++) { ctx.strokeStyle = '#000000'; ctx.lineWidth = Math.max(1, (16 - i) * aScale); ctx.beginPath(); ctx.moveTo(this.auronHair[i-1].x, this.auronHair[i-1].y); ctx.lineTo(this.auronHair[i].x, this.auronHair[i].y); ctx.stroke(); } ctx.restore();
                ctx.save(); ctx.translate(ax, ay); ctx.scale(aScale, aScale); ctx.fillStyle = '#000000';
                let walkAnim = this.timer * 0.2; let bodyBob = Math.abs(Math.sin(walkAnim)) * 2; let stride = 8; let leg1Y = Math.max(0, Math.sin(walkAnim)) * stride; let leg2Y = Math.max(0, Math.cos(walkAnim)) * stride;
                ctx.fillRect(-20, -60 - bodyBob, 40, 60); ctx.fillRect(-12, -bodyBob, 10, 18 - leg1Y); ctx.fillRect(2, -bodyBob, 10, 18 - leg2Y);
                ctx.restore();
            }
            if (this.timer > 300) { let fade = (this.timer - 300) / 50; ctx.fillStyle = `rgba(255, 255, 255, ${fade})`; ctx.fillRect(0, 0, w, h); }
        }
        
        else {
            if (this.timer < 400) { let fade = 1 - (this.timer - 350) / 50; ctx.fillStyle = `rgba(255, 255, 255, ${fade})`; ctx.fillRect(0, 0, w, h); }
            ctx.fillStyle = ctx.createRadialGradient(cx, cy, 100, cx, cy, w); ctx.fillStyle.addColorStop(0, '#040712'); ctx.fillStyle.addColorStop(1, '#000000'); ctx.fillRect(0, 0, w, h);
            ctx.fillStyle = 'rgba(102, 252, 241, 0.2)'; this.dustParticles.forEach(p => { let px = (p.x * w + Math.sin(this.timer * 0.01 + p.offset) * 20) % w; let py = (p.y * h - this.timer * p.speed) % h; if (py < 0) py += h; ctx.fillRect(px, py, p.size, p.size); });
            if (Math.random() < 0.05) { ctx.fillStyle = 'rgba(237, 37, 78, 0.1)'; ctx.fillRect(Math.random()*w, Math.random()*h, Math.random()*100 + 50, 2); }
            
            if (!this.isFinalBoom) {
                let intenseAlarm = isDesperate || isShocked || this.isAlarmTriggered;
                let alarmA = Math.abs(Math.sin(this.timer * (intenseAlarm ? 0.15 : 0.02))) * (intenseAlarm ? 0.4 : 0.05); 
                
                ctx.globalCompositeOperation = 'lighter'; 
                ctx.fillStyle = `rgba(237, 37, 78, ${alarmA})`; 
                ctx.fillRect(0, 0, w, h); 
                ctx.globalCompositeOperation = 'source-over';
            }

            let nx = cx + 180;
            let ny = cy - 20; 

            let currentLine = this.script[this.stepIndex];
            let isNonaSpeaking = this.isTyping && currentLine && currentLine.n === "NONA";
            
            let isNonaSad = this.currentEmotion === 'sad';
            let isNonaSerious = this.currentEmotion === 'serious';
            let isNonaDesperate = this.currentEmotion === 'desperate';
            let isNonaShocked = this.currentEmotion === 'shocked';

            let floatSpeed = isNonaSad ? 0.03 : (isNonaSerious ? 0.08 : 0.05);
            let floatAmp = isNonaSad ? 12 : (isNonaSerious ? 5 : 8);
            let floatY = Math.sin(this.timer * floatSpeed) * floatAmp;
            ny += floatY;

            let nonaAlpha = (isNonaSad ? 0.5 : 0.85) + Math.sin(this.timer * 0.05) * 0.1;

            let glitchChance = isNonaSad ? 0.06 : 0.02;
            if (isNonaDesperate || isNonaShocked) glitchChance = 0.15;
            let isGlitching = Math.random() < glitchChance || (this.isFinalBoom && Math.random() < 0.5);

            if (this.isFinalBoom) nonaAlpha = 0; 

            if (nonaAlpha > 0) {
                ctx.save();
                if (isGlitching) { nx += (Math.random() - 0.5) * 20; ny += (Math.random() - 0.5) * 15; nonaAlpha *= 0.5; }
                ctx.globalCompositeOperation = 'lighter';
                
                let auraRadius = isNonaSerious ? 350 + Math.sin(this.timer * 0.1) * 30 : 300;
                if (isNonaSpeaking) auraRadius += Math.random() * 25;
                if (isNonaSad) auraRadius = 220 + Math.sin(this.timer * 0.05) * 15;

                let nonaGlow = ctx.createRadialGradient(nx, ny - 60, 0, nx, ny - 60, auraRadius); nonaGlow.addColorStop(0, `rgba(102, 252, 241, ${nonaAlpha * 0.35})`); nonaGlow.addColorStop(1, 'transparent'); ctx.fillStyle = nonaGlow; ctx.beginPath(); ctx.arc(nx, ny - 60, auraRadius, 0, Math.PI*2); ctx.fill();

                ctx.fillStyle = `rgba(102, 252, 241, ${nonaAlpha * 0.8})`;
                ctx.beginPath();
                
                const bodyScale = 1.0; 
                
                ctx.moveTo(nx, ny - 280 * bodyScale);
                ctx.quadraticCurveTo(nx + 130 * bodyScale, ny - 180 * bodyScale, nx + 150 * bodyScale, ny + 80 * bodyScale);
                ctx.lineTo(nx - 150 * bodyScale, ny + 80 * bodyScale);
                ctx.quadraticCurveTo(nx - 130 * bodyScale, ny - 180 * bodyScale, nx, ny - 280 * bodyScale);
                ctx.fill();
                
                ctx.fillStyle = `rgba(255, 255, 255, ${nonaAlpha * 0.4})`;
                ctx.beginPath();
                ctx.moveTo(nx, ny - 240 * bodyScale);
                ctx.lineTo(nx + 70 * bodyScale, ny - 100 * bodyScale);
                ctx.lineTo(nx, ny + 50 * bodyScale);
                ctx.lineTo(nx - 70 * bodyScale, ny - 100 * bodyScale);
                ctx.fill();

                if (!isGlitching && nonaAlpha > 0.5 && !this.isBlinking) {
                    ctx.save();
                    ctx.translate(nx, ny - 180 * bodyScale); 
                    ctx.fillStyle = '#000'; 

                    let eyeY = -12; 
                    let eyeXOffset = 0; 

                    if (isNonaSad) {
                        eyeY += 6; 
                        ctx.save();
                        ctx.translate(-25, eyeY - 20);
                        let eyebrowSadGrad = ctx.createLinearGradient(0, -2, 0, 2); eyebrowSadGrad.addColorStop(0, `rgba(102, 252, 241, 0.4)`); eyebrowSadGrad.addColorStop(1, 'transparent'); ctx.fillStyle = eyebrowSadGrad; ctx.beginPath(); ctx.moveTo(-15, 0); ctx.quadraticCurveTo(0, 10, 15, 0); ctx.lineTo(15, 4); ctx.lineTo(-15, 4); ctx.fill(); 
                        ctx.restore();
                        ctx.save(); ctx.translate(25, eyeY - 20); ctx.beginPath(); ctx.moveTo(-15, 0); ctx.quadraticCurveTo(0, 10, 15, 0); ctx.lineTo(15, 4); ctx.lineTo(-15, 4); ctx.fill(); ctx.restore();
                    } else if (this.currentEmotion === 'confused') {
                        eyeY -= 2; eyeXOffset = 3;
                    } else if (isNonaShocked || isNonaDesperate) {
                        eyeY -= 10;
                    } else if (isNonaSerious) {
                        ctx.save();
                        ctx.translate(0, eyeY - 20);
                        let eyebrowGrad = ctx.createLinearGradient(0, -2, 0, 2); eyebrowGrad.addColorStop(0, `rgba(255, 255, 255, 0.4)`); eyebrowGrad.addColorStop(1, 'transparent'); ctx.fillStyle = eyebrowGrad; ctx.beginPath(); ctx.moveTo(-25, 0); ctx.quadraticCurveTo(0, -10, 25, 0); ctx.lineTo(25, -4); ctx.lineTo(-25, -4); ctx.fill(); 
                        ctx.restore();
                    }

                    ctx.fillRect(-25 + eyeXOffset, eyeY, 8, 12); 
                    ctx.fillRect(17 + eyeXOffset, eyeY, 8, 12);

                    ctx.restore();
                }

                ctx.translate(nx, ny - 80 * bodyScale); 
                let coreColor = isNonaSad ? '#4b9ffc' : '#66FCF1'; if (isNonaSerious) coreColor = '#ffffff';

                let ringSpeed = isNonaSad ? 0.01 : (isNonaSerious ? 0.08 : 0.04);
                let ringRadiusX = isNonaSad ? 60 : (isNonaSerious ? 100 : 80);
                let ringRadiusY = isNonaSad ? 20 : (isNonaSerious ? 30 : 35);
                if (isNonaSpeaking) ringRadiusX += Math.sin(this.timer * 0.3) * 8;

                ctx.fillStyle = coreColor;
                for (let i = 0; i < 16; i++) {
                    let angle = this.timer * ringSpeed + (i * Math.PI / 8);
                    let yDrop = isNonaSad ? Math.abs(Math.sin(angle)) * 15 : 0;
                    let px = Math.cos(angle) * ringRadiusX;
                    let py = Math.sin(angle) * ringRadiusY + yDrop;
                    let pSize = isNonaSerious ? 4 : 6;
                    ctx.globalAlpha = nonaAlpha * (0.3 + Math.sin(angle) * 0.5 + 0.5); 
                    ctx.fillRect(Math.round(px - pSize/2), Math.round(py - pSize/2), pSize, pSize);
                }
                ctx.globalAlpha = nonaAlpha;
                
                let barsCount = 11; let barWidth = 8; let barSpacing = 3; let totalWidth = (barsCount * barWidth) + ((barsCount - 1) * barSpacing); let startX = -totalWidth / 2;

                for (let i = 0; i < barsCount; i++) {
                    let distanceFromCenter = Math.abs(i - Math.floor(barsCount / 2));
                    const hBase = 65 - (distanceFromCenter * 10);
                    let h = hBase;
                    
                    if (isNonaSpeaking) {
                        h = hBase * 0.4 + Math.random() * (hBase * 0.8);
                        if (isNonaDesperate || isNonaShocked) h *= 1.5;
                    } else {
                        h += Math.sin(this.timer * 0.1 + i) * 4;
                    }

                    ctx.fillStyle = coreColor;
                    ctx.fillRect(Math.round(startX + i * (barWidth + barSpacing)), Math.round(-h / 2), barWidth, Math.round(h));
                    
                    if (h > 15) { ctx.fillStyle = '#ffffff'; let innerH = h * 0.4; ctx.fillRect(Math.round(startX + i * (barWidth + barSpacing) + 1), Math.round(-innerH / 2), barWidth - 2, Math.round(innerH)); }
                }

                ctx.fillStyle = coreColor;
                let shellOffset = isNonaSpeaking ? 45 + Math.random() * 10 : 40;
                
                let topY = -shellOffset;
                ctx.beginPath(); ctx.moveTo(0, topY - 20); ctx.lineTo(-16, topY); ctx.lineTo(16, topY); ctx.closePath(); ctx.fill();

                let botY = shellOffset;
                ctx.beginPath(); ctx.moveTo(0, botY + 20); ctx.lineTo(-16, botY); ctx.lineTo(16, botY); ctx.closePath(); ctx.fill();

                if (isGlitching) { ctx.fillStyle = 'rgba(255,255,255,0.8)'; let gY = (Math.random() - 0.5) * 100; ctx.fillRect(-60, gY, 120, 6); ctx.fillRect(-80, gY + 15, 160, 3); }
                ctx.globalCompositeOperation = 'source-over';
                ctx.restore();
            }

            let ax = cx - 120;
            let ay = cy + 40;

            if (!this.isFinalBoom) {
                let breathSpeed = isDesperate ? 0.15 : 0.05;
                let breathAmp = isDesperate ? 6 : (isScared ? 4 : 2);
                let breath = Math.sin(this.timer * breathSpeed) * breathAmp;

                ctx.save();
                ctx.translate(ax, ay);

                if (isShocked) ctx.translate(0, -4); 

                ctx.fillStyle = 'rgba(0,0,0,0.5)';
                ctx.beginPath(); ctx.ellipse(0, 5, 40, 10, 0, 0, Math.PI*2); ctx.fill();

                ctx.save();
                ctx.setTransform(1, 0, 0, 1, 0, 0);
                for(let i=1; i<18; i++) {
                    ctx.strokeStyle = i < 8 ? '#fff' : '#1f2833'; 
                    ctx.lineWidth = Math.max(1, 16 - i);
                    ctx.lineCap = 'round';
                    ctx.beginPath();
                    ctx.moveTo(this.auronHair[i-1].x, this.auronHair[i-1].y);
                    ctx.lineTo(this.auronHair[i].x, this.auronHair[i].y);
                    ctx.stroke();
                }
                ctx.restore();

                ctx.fillStyle = '#66FCF1';
                ctx.fillRect(-10, -10, 10, 10);
                ctx.fillRect(4, -10, 10, 10);

                ctx.fillStyle = '#66FCF1';
                ctx.fillRect(-20, -70 + breath, 40, 60);
                ctx.strokeStyle = '#fff';
                ctx.lineWidth = 2;
                ctx.strokeRect(-20, -70 + breath, 40, 60);

                ctx.fillStyle = '#000';
                let eyeY = -55 + breath;
                let eyeXOffset = 0;

                if (this.currentEmotion === 'sad') {
                    eyeY += 6; 
                    ctx.fillRect(6, eyeY, 5, 8);
                    ctx.fillRect(16, eyeY, 5, 8);
                } else if (this.currentEmotion === 'confused') {
                    eyeY -= 2; eyeXOffset = 2;
                    ctx.fillRect(6 + eyeXOffset, eyeY, 5, 8);
                    ctx.fillRect(16 + eyeXOffset, eyeY, 5, 8);
                } else if (isShocked) {
                    eyeY -= 8;
                    ctx.fillRect(6, eyeY, 5, 12); 
                    ctx.fillRect(16, eyeY, 5, 12);
                } else if (isDesperate) {
                    eyeY -= 5;
                    ctx.fillRect(6, eyeY, 5, 6); 
                    ctx.fillRect(16, eyeY, 5, 6);
                } else {
                    ctx.fillRect(6, eyeY, 5, 8);
                    ctx.fillRect(16, eyeY, 5, 8);
                }

                ctx.restore();
            }

            if (this.shieldActive && !this.isFinalBoom) {
                let ffProgress = Math.min(1, this.shieldTimer / 100);
                this.shieldTimer++;
                ctx.globalCompositeOperation = 'lighter';
                
                ctx.strokeStyle = `rgba(255, 255, 255, ${ffProgress * 0.8})`;
                ctx.lineWidth = 5 + Math.sin(this.timer * 0.2) * 3;
                ctx.beginPath();
                ctx.arc(ax, ay - 30, 100 * ffProgress, 0, Math.PI*2);
                ctx.stroke();

                let ffGlow = ctx.createRadialGradient(ax, ay-30, 0, ax, ay-30, 100 * ffProgress);
                ffGlow.addColorStop(0, `rgba(102, 252, 241, ${ffProgress * 0.4})`);
                ffGlow.addColorStop(1, 'transparent');
                ctx.fillStyle = ffGlow;
                ctx.beginPath(); ctx.arc(ax, ay-30, 100 * ffProgress, 0, Math.PI*2); ctx.fill();

                ctx.globalCompositeOperation = 'source-over';
            }

            if (this.isFinalBoom) {
                let expProgress = this.boomTimer / 60;
                this.boomTimer++;
                ctx.globalCompositeOperation = 'lighter';

                let expGlow = ctx.createRadialGradient(cx, cy, 0, cx, cy, expProgress * w * 2);
                expGlow.addColorStop(0, '#FFFFFF');
                expGlow.addColorStop(0.5, '#ED254E');
                expGlow.addColorStop(1, 'transparent');
                ctx.fillStyle = expGlow;
                ctx.beginPath(); ctx.arc(cx, cy, expProgress * w * 2, 0, Math.PI*2); ctx.fill();

                ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(1, expProgress * 1.2)})`;
                ctx.fillRect(0, 0, w, h);
                ctx.globalCompositeOperation = 'source-over';
                
                if (this.boomTimer > 80) this.end();
            }
        }

        if (this.timer < 120) {
            let fadeAlpha = Math.max(0, 1.0 - (this.timer / 120));
            ctx.fillStyle = `rgba(0, 0, 0, ${fadeAlpha})`;
            ctx.fillRect(0, 0, w, h);
        }

        ctx.restore();
    }
};

const Level2IntroCutscene = {
    active: false,
    timer: 0,
    subtitleEl: document.getElementById('intro-subtitle'),
    layerEl: document.getElementById('intro-layer'),
    script: [],
    stepIndex: 0,
    typingIndex: 0,
    isTyping: false,
    isWaitingInput: false,
    currentEmotion: 'sad',
    eventTimer: 0,
    phase: 0, 

    start() {
        this.active = true;
        this.timer = 0;
        State.current = 'L2_INTRO';
        this.phase = 0;
        this.stepIndex = 0;
        this.typingIndex = 0;
        this.isTyping = false;
        this.isWaitingInput = false;

        UI.showScreen(null);
        UI.el.hud.classList.remove('visible');
        UI.el.controls.classList.remove('visible');
        UI.el.btnPause.classList.add('hidden');

        this.layerEl.classList.remove('hidden');
        this.subtitleEl.innerHTML = '';
        this.subtitleEl.style.position = 'absolute';
        this.subtitleEl.style.bottom = '15px';
        this.subtitleEl.style.left = '50%';
        this.subtitleEl.style.transform = 'translateX(-50%)';
        this.subtitleEl.style.width = '100%';
        this.subtitleEl.style.opacity = 0;

        Engine.player.isSitting = true;
        Engine.player.dir = -1; 
        Engine.player.vx = 0;
        Engine.fadeAlpha = 0;

        this.layerEl.style.pointerEvents = 'auto';
        this._boundInputHandler = (e) => this.handleInput(e);
        this.layerEl.addEventListener('pointerdown', this._boundInputHandler);

        let skipBtn = document.getElementById('btn-skip-intro');
        if (skipBtn) {
            skipBtn.style.display = 'block';
            skipBtn.onclick = () => this.end();
        }

        Audio.startTransitionBGM();

        this.script = [
            { n: "AURON", c: "#FFFFFF", txt: "…aqui estou eu…", emo: "sad" },
            { n: "AURON", c: "#FFFFFF", txt: "…sozinho…", emo: "sad" },
            { n: "AURON", c: "#FFFFFF", txt: "Eu fiz essa pequena fogueira pra tentar me manter aquecido…", emo: "sad" },
            { n: "AURON", c: "#FFFFFF", txt: "Antes da cápsula explodir…", emo: "sad" },
            { n: "AURON", c: "#FFFFFF", txt: "…a Nona criou uma barreira de energia ao meu redor…", emo: "sad" },
            { n: "AURON", c: "#FFFFFF", txt: "…ela me protegeu até o último segundo…", emo: "sad" },
            { n: "AURON", c: "#FFFFFF", txt: "Mesmo quando tudo estava acabando…", emo: "sad" },
            { n: "AURON", c: "#FFFFFF", txt: "…ela ainda estava pensando em mim…", emo: "sad" },
            { n: "AURON", c: "#FFFFFF", txt: "Eu nunca tinha ficado sozinho antes…", emo: "scared" },
            { n: "AURON", c: "#FFFFFF", txt: "Tudo parece tão estranho aqui…", emo: "scared" },
            { n: "AURON", c: "#FFFFFF", txt: "…essas árvores…", emo: "scared" },
            { n: "AURON", c: "#FFFFFF", txt: "…os sons…", emo: "scared" },
            { n: "AURON", c: "#FFFFFF", txt: "…esse planeta inteiro parece vivo…", emo: "scared" },
            { n: "AURON", c: "#FFFFFF", txt: "A Nona disse que esse mundo foi um dos primeiros planetas conquistados pelo meu pai…", emo: "serious" },
            { n: "AURON", c: "#FFFFFF", txt: "...se isso é verdade…", emo: "confused" },
            { n: "AURON", c: "#FFFFFF", txt: "…então por que parece que ninguém vive aqui…?", emo: "confused" },
            { n: "AURON", c: "#FFFFFF", txt: "Eu… nunca conheci minha mãe de verdade…", emo: "sad" },
            { n: "AURON", c: "#FFFFFF", txt: "O meu pai nunca fala dela…", emo: "sad" },
            { n: "AURON", c: "#FFFFFF", txt: "Na verdade…", emo: "sad" },
            { n: "AURON", c: "#FFFFFF", txt: "…ele quase nunca falava comigo.", emo: "sad" },
            { n: "AURON", c: "#FFFFFF", txt: "Meu pai nunca se importou comigo…", emo: "sad" },
            { n: "AURON", c: "#FFFFFF", txt: "…pra ele eu era só o herdeiro do império.", emo: "sad" },
            { n: "AURON", c: "#FFFFFF", txt: "Foi a Nona quem me ensinou tudo…", emo: "sad" },
            { n: "AURON", c: "#FFFFFF", txt: "Ela me ensinou a ler e a escrever…", emo: "sad" },
            { n: "AURON", c: "#FFFFFF", txt: "Ela me contava histórias quando eu não conseguia dormir…", emo: "sad" },
            { n: "AURON", c: "#FFFFFF", txt: "Ela sempre ficava comigo…", emo: "sad" },
            { n: "AURON", c: "#FFFFFF", txt: "…então pra mim…", emo: "sad" },
            { n: "AURON", c: "#FFFFFF", txt: "…a Nona é minha mãe.", emo: "sad" },
            { n: "AURON", c: "#FFFFFF", txt: "Nona…", emo: "desperate" },
            { n: "AURON", c: "#FFFFFF", txt: "…eu tô com medo…", emo: "scared" },
            { n: "AURON", c: "#FFFFFF", txt: "Eu tô perdido nessa floresta…", emo: "scared" },
            { n: "AURON", c: "#FFFFFF", txt: "Se você estivesse aqui comigo…", emo: "desperate" },
            { n: "AURON", c: "#FFFFFF", txt: "…você saberia o que fazer…", emo: "desperate" },
            { n: "AURON", c: "#FFFFFF", txt: "Você falou sobre uma base antiga do império…", emo: "serious" },
            { n: "AURON", c: "#FFFFFF", txt: "…e uma câmara de hibernação…", emo: "serious" },
            { n: "AURON", c: "#FFFFFF", txt: "…onde transferiu sua consciência…", emo: "serious" },
            { n: "AURON", c: "#FFFFFF", txt: "Mas você não falou onde fica…", emo: "scared" },
            { n: "AURON", c: "#FFFFFF", txt: "Como eu vou encontrar isso sozinho…?", emo: "scared" },
            { n: "AURON", c: "#FFFFFF", txt: "Esse planeta parece gigante…", emo: "scared" },
            { n: "AURON", c: "#FFFFFF", txt: "…e eu nem sei por onde começar…", emo: "scared" },
            { t: "event", action: "wind", wait: 120 },
            { n: "AURON", c: "#FFFFFF", txt: "Nona…", emo: "desperate" },
            { n: "AURON", c: "#FFFFFF", txt: "…o que eu faço agora…?", emo: "desperate" },
            { t: "event", action: "long_pause", wait: 180 },
            { n: "AURON", c: "#FFFFFF", txt: "…não…", emo: "serious" },
            { n: "AURON", c: "#FFFFFF", txt: "Você acreditou em mim…", emo: "serious" },
            { n: "AURON", c: "#FFFFFF", txt: "Você me protegeu até o fim…", emo: "serious" },
            { n: "AURON", c: "#FFFFFF", txt: "…então eu preciso tentar.", emo: "serious" },
            { n: "AURON", c: "#FFFFFF", txt: "Eu vou encontrar essa base.", emo: "serious" },
            { n: "AURON", c: "#FFFFFF", txt: "Eu vou encontrar você…", emo: "serious" },
            { n: "AURON", c: "#FFFFFF", txt: "…e vou mostrar pra Nona…", emo: "serious" },
            { n: "AURON", c: "#FFFFFF", txt: "…que eu já sou um menino crescido.", emo: "serious" },
            { t: "event", action: "stand_up", wait: 40 },
            { t: "event", action: "turn_right", wait: 80 },
            { t: "event", action: "walk_right" }
        ];
    },

    end() {
        if (!this.active) return;
        this.active = false;

        // --- CORREÇÃO DO BUG ---
        // Forçamos o jogador a levantar, independentemente de como a cena terminou.
        Engine.player.isSitting = false;
        // -----------------------

        this.layerEl.classList.add('hidden');
        this.subtitleEl.style.opacity = 0;
        this.subtitleEl.innerHTML = '';
        this.subtitleEl.style.position = '';
        this.subtitleEl.style.bottom = '';
        this.subtitleEl.style.transform = '';

        this.layerEl.style.pointerEvents = 'none';
        this.layerEl.removeEventListener('pointerdown', this._boundInputHandler);

        Audio.stopTransitionBGM(); 
        Audio.stopVoiceBabble();

        State.current = 'PLAY';
        UI.el.hud.classList.add('visible');
        UI.el.btnPause.classList.remove('hidden');
        UI.checkMobileControls();
        Audio.startBGM(); 
    },

    handleInput(e) {
        if (!this.active || State.current !== 'L2_INTRO' || this.phase !== 1) return;
        if (e && e.cancelable && e.type === 'touchstart') e.preventDefault();

        let step = this.script[this.stepIndex];
        if (step && step.t !== 'event') {
            if (this.isTyping) {
                this.isTyping = false;
                this.typingIndex = step.txt.length;
                this.isWaitingInput = true;
                this.updateTextDisplay(step);
                Audio.stopVoiceBabble();
            } else if (this.isWaitingInput) {
                this.isWaitingInput = false;
                this.stepIndex++;
                this.processNextStep();
            }
        }
    },

    processNextStep() {
        let step = this.script[this.stepIndex];
        if (!step) {
            this.end();
            return;
        }

        if (step.t === 'event') {
            this.subtitleEl.style.opacity = 0;
            if (step.action === 'long_pause' || step.action === 'wind' || step.action === 'stand_up' || step.action === 'turn_right') {
                this.eventTimer = step.wait || 60;
                if (step.action === 'stand_up') {
                    Engine.player.isSitting = false;
                    Audio.playFootstep(false);
                } else if (step.action === 'turn_right') {
                    Engine.player.dir = 1; 
                }
            } else if (step.action === 'walk_right') {
                this.phase = 2;
                this.timer = 0; 
            }
        } else {
            this.isTyping = true;
            this.typingIndex = 0;
            this.isWaitingInput = false;
            this.currentEmotion = step.emo || 'sad';
            Audio.startVoiceBabble(step.n, this.currentEmotion);
            this.updateTextDisplay(step);
        }
    },

    updateTextDisplay(step) {
        if (!step || !step.txt) {
            this.subtitleEl.innerHTML = '';
            this.subtitleEl.style.opacity = 0;
            return;
        }

        let displayed = step.txt.substring(0, this.typingIndex);
        let cursorHtml = this.isWaitingInput ? '<span class="dialogue-cursor">▼</span>' : '';

        let html = `
            <div style="background: rgba(2, 5, 12, 0.9); border: 1px solid ${step.c}; border-radius: 6px; padding: 8px 16px; display: block; width: 90%; max-width: 420px; min-height: 70px; margin: 0 auto; box-sizing: border-box; box-shadow: 0 8px 25px rgba(0,0,0,0.9), inset 0 0 10px ${step.c}33; text-align: left; backdrop-filter: blur(4px); pointer-events: none; margin-bottom: 15px;">
                <div style="color: ${step.c}; font-size: 11px; font-weight: bold; letter-spacing: 1px; margin-bottom: 3px; font-family: 'Cinzel', serif; text-transform: uppercase;">[${step.n}]</div>
                <div style="color: #ffffff; font-size: 13px; letter-spacing: 0.5px; line-height: 1.4; font-family: 'Montserrat', sans-serif; text-shadow: 0 2px 4px rgba(0,0,0,0.8); min-height: 36px;">${displayed}${cursorHtml}</div>
            </div>
        `;
        
        this.subtitleEl.innerHTML = html;
        this.subtitleEl.style.opacity = 1;
    },

    update() { 
        if (!this.active) return;
        this.timer++;

        if (this.phase === 0) {
            if (this.timer >= 180) {
                this.phase = 1; 
                this.processNextStep();
            }
        } else if (this.phase === 1) {
            if (this.eventTimer > 0) {
                this.eventTimer--;
                if (this.eventTimer <= 0) {
                    this.stepIndex++;
                    this.processNextStep();
                }
            } else if (this.isTyping) {
                if (this.timer % 4 === 0) {
                    let step = this.script[this.stepIndex];
                    this.typingIndex++;
                    if (this.typingIndex >= step.txt.length) {
                        this.typingIndex = step.txt.length;
                        this.isTyping = false;
                        this.isWaitingInput = true;
                        Audio.stopVoiceBabble();
                    }
                    this.updateTextDisplay(step);
                }
            }
        } else if (this.phase === 2) {
            let p = Engine.player;
            p.vx += (5.0 - p.vx) * 0.2;
            p.walkAnim += Math.abs(p.vx) * 0.035;
            let currentStep = Math.floor(p.walkAnim / Math.PI);
            if (currentStep > p.lastStep) {
                Audio.playFootstep(false);
                p.lastStep = currentStep;
            }

            if (this.timer > 100) { 
                this.end();
            }
        }
    },

    render(ctx, w, h) {
        if (!this.active) return;

        if (this.phase === 0) {
            let fadeAlpha = Math.max(0, 1.0 - (this.timer / 180));
            if (fadeAlpha > 0) {
                ctx.fillStyle = `rgba(2, 2, 5, ${fadeAlpha})`;
                ctx.fillRect(0, 0, w, h);
            }
        }
    }
}