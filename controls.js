class InputSystem {
    constructor() { 
        // Adicionado controles de Cima e Baixo (up, down)
        this.keys = { left: false, right: false, up: false, down: false, jump: false, attack: false, interact: false, heal: false }; 
        this.previousKeys = { ...this.keys }; 
        this.lastPressTime = { left: 0, right: 0 };
        this.doubleTap = { left: false, right: false };
    }
    
    init() { this.bindKeyboard(); this.bindTouch(); }
    
    checkDoubleTap(keyName) {
        const now = Date.now();
        if (now - this.lastPressTime[keyName] < 300) { this.doubleTap[keyName] = true; } else { this.doubleTap[keyName] = false; }
        this.lastPressTime[keyName] = now;
    }

    bindKeyboard() {
        window.addEventListener('keydown', (e) => {
            // Tecla de Dev Mode (F1)
            if (e.key === 'F1' || e.key === 'f1') {
                e.preventDefault(); // Evita abrir página de ajuda do navegador
                if (typeof UI !== 'undefined' && UI.toggleDevMode) {
                    UI.toggleDevMode(); // Sincroniza a tecla com a Interface!
                } else if (typeof State !== 'undefined') {
                    State.devMode = !State.devMode;
                }
                return;
            }
            this.handleKey(e, true);
        }); 
        window.addEventListener('keyup', (e) => this.handleKey(e, false));
    }
    
    handleKey(e, isPressed) {
        const k = e.key.toLowerCase();
        let keyName = null;
        if(['arrowleft', 'a'].includes(k)) keyName = 'left';
        if(['arrowright', 'd'].includes(k)) keyName = 'right';
        if(['arrowup', 'w', ' '].includes(k)) keyName = 'jump';
        
        // Registro direcional vertical (para voar no Dev Mode)
        if(['arrowup', 'w'].includes(k)) this.keys.up = isPressed;
        if(['arrowdown', 's'].includes(k)) this.keys.down = isPressed;
        
        if(['shift', 'enter'].includes(k)) keyName = 'attack';
        if(['f', 'c'].includes(k)) keyName = 'heal'; 
        
        if (keyName === 'left' || keyName === 'right') {
            if (isPressed && !this.keys[keyName]) this.checkDoubleTap(keyName);
            if (!isPressed) this.doubleTap[keyName] = false;
        }
        
        if(keyName) this.keys[keyName] = isPressed;
        if(k === 'e') { this.keys.interact = isPressed; if(isPressed) Engine.checkInteraction(); }
        if(k === 'escape' && isPressed) UI.togglePause();
    }
    
    bindTouch() {
        const leftBtn = document.getElementById('ctrl-left');
        const rightBtn = document.getElementById('ctrl-right');

        // Botões de ação normais (Pulo, Ataque, Cura, e o novo botão Descer)
        const bindNormalBtn = (id, keyName) => {
            const el = document.getElementById(id); if(!el) return;
            const start = (e) => { 
                if (e && e.cancelable) e.preventDefault(); 
                this.keys[keyName] = true; el.classList.add('btn-pressed'); 
            };
            const end = (e) => { 
                if (e && e.cancelable) e.preventDefault(); 
                this.keys[keyName] = false; 
                el.classList.remove('btn-pressed'); 
            };
            el.addEventListener('touchstart', start, {passive: false}); 
            el.addEventListener('touchend', end, {passive: false}); 
            el.addEventListener('touchcancel', end, {passive: false}); 
            el.addEventListener('mousedown', start); 
            el.addEventListener('mouseup', end); 
            el.addEventListener('mouseleave', end); 
        };
        
        bindNormalBtn('ctrl-jump', 'jump'); 
        bindNormalBtn('ctrl-down', 'down'); // <-- NOVO BOTÃO DE DESCER
        bindNormalBtn('ctrl-attack', 'attack'); 
        bindNormalBtn('ctrl-heal', 'heal');

        // --- SISTEMA PARA ANDAR (Permite deslizar o dedo entre Esquerda/Direita) ---
        const handleDirectionalTouch = (e) => {
            // Evita comportamentos indesejados da tela rolar, mas permite toques normais na UI
            if (e && e.cancelable && e.type !== 'touchcancel' && e.type !== 'touchend') {
                e.preventDefault();
            }

            let isLeft = false;
            let isRight = false;

            // Varre todos os dedos encostados na tela
            if (e.touches) {
                for (let i = 0; i < e.touches.length; i++) {
                    const touch = e.touches[i];
                    // Descobre qual elemento está embaixo do dedo atual
                    const el = document.elementFromPoint(touch.clientX, touch.clientY);
                    if (el) {
                        if (el === leftBtn || leftBtn.contains(el)) isLeft = true;
                        if (el === rightBtn || rightBtn.contains(el)) isRight = true;
                    }
                }
            }

            // Atualiza estado do botão Esquerdo
            if (isLeft && !this.keys.left) {
                this.checkDoubleTap('left');
                this.keys.left = true;
                leftBtn.classList.add('btn-pressed');
            } else if (!isLeft && this.keys.left) {
                this.keys.left = false;
                this.doubleTap.left = false;
                leftBtn.classList.remove('btn-pressed');
            }

            // Atualiza estado do botão Direito
            if (isRight && !this.keys.right) {
                this.checkDoubleTap('right');
                this.keys.right = true;
                rightBtn.classList.add('btn-pressed');
            } else if (!isRight && this.keys.right) {
                this.keys.right = false;
                this.doubleTap.right = false;
                rightBtn.classList.remove('btn-pressed');
            }
        };

        const handleDirectionalEnd = (e) => {
            handleDirectionalTouch(e); // O array de toques já estará atualizado sem o dedo levantado
        };

        // Escuta os eventos no bloco todo de controles para captar o "deslize" do dedo (Swipe)
        const controlsDiv = document.getElementById('controls');
        if (controlsDiv) {
            controlsDiv.addEventListener('touchstart', handleDirectionalTouch, {passive: false});
            controlsDiv.addEventListener('touchmove', handleDirectionalTouch, {passive: false});
            controlsDiv.addEventListener('touchend', handleDirectionalEnd, {passive: false});
            controlsDiv.addEventListener('touchcancel', handleDirectionalEnd, {passive: false});
        }

        // Sistema para Mouse (útil para testar no PC)
        const bindMouseDir = (btn, key) => {
            if(!btn) return;
            btn.addEventListener('mousedown', () => {
                this.checkDoubleTap(key); this.keys[key] = true; btn.classList.add('btn-pressed');
            });
            btn.addEventListener('mouseup', () => {
                this.keys[key] = false; this.doubleTap[key] = false; btn.classList.remove('btn-pressed');
            });
            btn.addEventListener('mouseleave', () => {
                this.keys[key] = false; this.doubleTap[key] = false; btn.classList.remove('btn-pressed');
            });
        };
        bindMouseDir(leftBtn, 'left'); 
        bindMouseDir(rightBtn, 'right');
    }
    
    isJustPressed(key) { return this.keys[key] && !this.previousKeys[key]; }
    update() { this.previousKeys = { ...this.keys }; }
}