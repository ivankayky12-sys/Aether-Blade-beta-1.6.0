const levels = [
  {
    id: 1,
    name: "Fase 1 - O Acidente",
    biome: "surface",
    width: 30000,
    startX: 500,
    holes: [
      { s: 4500, e: 9000 }, 
      { s: 10500, e: 10800 }, 
      { s: 12500, e: 12800 }, 
      { s: 13600, e: 22000 }, 
      { s: 25000, e: 25300 }
    ],
    setup: function(engine) {
      const types = ['glow_mushroom', 'anemone', 'alien_fern', 'grass_blue', 'bush_purple']; 
      const colors = ['#66FCF1', '#9b2dfc', '#ff2a6d', '#00ffcc', '#b026ff'];
      
      // Parkour
      let parkourX = 4500; let parkourY = 700 - 100;
      while(parkourX < 8800) { 
          parkourX += 180 + Math.random() * 80; 
          parkourY += (Math.random() - 0.5) * 120; 
          parkourY = Math.max(700 - 350, Math.min(700 - 50, parkourY)); 
          let pW = 120 + Math.random() * 60; 
          let p = {x: parkourX, y: parkourY, w: pW}; 
          engine.platforms.push(p); 
          if(Math.random() > 0.80) engine.enemies.push(new Enemy(parkourX + pW/2, parkourY - 80, true, false)); 
      }
      
      // Escadinha
      for(let i=0; i<8; i++) { 
          let p = {x: 13600 + i*280, y: 700 - 100 - i*100, w: 150}; 
          engine.platforms.push(p); 
          if (i % 3 === 0) engine.enemies.push(new Enemy(p.x + 50, p.y - 80, true, false)); 
      }
      
      // Ilha
      let islandStartX = 15800; let islandY = -100; let islandWidth = 4500; 
      engine.platforms.push({x: islandStartX, y: islandY, w: islandWidth});
      
      for(let i = islandStartX; i < islandStartX + islandWidth; i += 90) { 
          engine.vegetation.push({ x: i + (Math.random() - 0.5) * 30, y: islandY, type: types[Math.floor(Math.random() * types.length)], height: 30 + Math.random() * 30, width: 12 + Math.random() * 8, phase: Math.random() * Math.PI * 2, swayAmpBase: 4 + Math.random() * 6, impact: 0, color: colors[Math.floor(Math.random() * colors.length)] }); 
      }
      
      for(let i = islandStartX + 100; i < islandStartX + islandWidth - 100; i += 300) {
          if(Math.random() > 0.35) engine.enemies.push(new Enemy(i + Math.random()*50, islandY - 40, false, false)); 
          if(Math.random() > 0.65) engine.enemies.push(new Enemy(i + Math.random()*50, islandY - 120, true, false)); 
      }

      for(let i=0; i<8; i++) { 
          engine.platforms.push({x: islandStartX + islandWidth + 100 + i*280, y: islandY + 100 + i*100, w: 150}); 
      }
      
      // Vegetação do Chão
      for (let i = 0; i < Config.world.width; i += 20) { 
          if (!MapData.isHole(i) && Math.random() > 0.3) { 
              engine.vegetation.push({ x: i + (Math.random() - 0.5) * 15, y: 700, type: types[Math.floor(Math.random() * types.length)], height: 15 + Math.random() * 30, width: 6 + Math.random() * 10, phase: Math.random() * Math.PI * 2, swayAmpBase: 3 + Math.random() * 5, impact: 0, color: colors[Math.floor(Math.random() * colors.length)] }); 
          } 
      }
      
      // Monstros Aleatórios pelo Chão (Sem nenhum Alfa na Fase 1)
      for (let i = 2500; i < Config.world.width - 1500; i += 400) { 
          let isParkourOrIsland = (i > 4500 && i < 9000) || (i > 13600 && i < 22000); 
          if (!MapData.isHole(i) && !isParkourOrIsland) { 
              if (Math.random() > 0.65) { 
                  let fly = Math.random() > 0.4; 
                  let yPos = fly ? 700 - 250 - Math.random() * 300 : 700 - 40; 
                  engine.enemies.push(new Enemy(i, yPos, fly, false)); 
                  if (Math.random() > 0.85) engine.enemies.push(new Enemy(i + 150, yPos - 50, !fly, false)); 
              } 
              if (Math.random() > 0.5) { 
                  let p = {x: i, y: 700 - 180 - Math.random() * 120, w: 120 + Math.random() * 200}; 
                  engine.platforms.push(p); 
              } 
          } 
      }
      
      MapData.holes.forEach(hole => { 
          if (hole.e - hole.s > 400 && (hole.s < 4000 || (hole.s > 9000 && hole.s < 13000) || hole.s >= 22000)) { 
              let px = hole.s + 100; 
              while (px < hole.e - 150) { 
                  engine.platforms.push({x: px, y: 700 - 120, w: 180}); 
                  px += 350; 
              } 
          } 
      });
      
      engine.platforms.forEach(p => { 
          if (p.w < 1000) engine.addVegetationToPlatform(p); 
          engine.addVinesToPlatform(p); 
      });
    }
  },
  {
    id: 2,
    name: "Fase 2 - O Fosso Profundo",
    biome: "surface",
    width: 50000, 
    startX: 500,  
    holes: [
      { s: 4000, e: 4800 }, 
      { s: 7000, e: 8500 },
      { s: 12000, e: 13000 },
      { s: 18000, e: 19500 },
      { s: 25000, e: 26000 },
      { s: 32000, e: 34000 },
      { s: 38000, e: 38200 } 
    ],
    platforms: [
      { x: 4200, y: 550, w: 200 }, 
      { x: 5500, y: 500, w: 300 }, 
      { x: 7400, y: 600, w: 800 }, 
      { x: 12200, y: 550, w: 400 }, 
      { x: 18500, y: 500, w: 500 }, 
      { x: 20000, y: 450, w: 600 }, 
      { x: 23000, y: 350, w: 300 }, 
      { x: 28000, y: 550, w: 400 },
      { x: 32500, y: 600, w: 300 }, 
      { x: 33200, y: 450, w: 300 }
    ],
    enemies: [
      { x: 6500, y: 650, fly: false },
      { x: 7600, y: 550, fly: false },
      { x: 10500, y: 650, fly: false },
      
      // O 1º ALFA: Logo depois dos três primeiros buracos de gosma (que terminam em 13000)
      { x: 14500, y: 650, fly: false, isAlpha: true },
      
      { x: 16000, y: 400, fly: true },
      { x: 21000, y: 650, fly: false },
      { x: 29000, y: 650, fly: false },
      { x: 36000, y: 650, fly: false },
      
      // O 2º ALFA: Mais para a direita (x: 42000) para ficar escondido após o portão
      { x: 42000, y: 650, fly: false, isAlpha: true }
    ],
    elevators: [
      { 
        id: 'elev_main', 
        x: 38000, 
        w: 200, 
        topY: 700, 
        bottomY: 3700, 
        currentY: 700, 
        targetY: 700, 
        speed: 12, 
        moving: false,
        levers: [
          { x: 37900, y: 700 },
          { x: 38300, y: 3700 } 
        ]
      }
    ],
    gates: [
      { id: 'gate_main', x: 38800, y: 100, w: 60, h: 600, open: false }
    ],
    chests: [
      { id: 'chest_boss', x: 48500, y: 3700 }
    ],
    underground: {
      active: true,
      biome: "crystal_cave",
      startX: 38000, 
      endX: 50000,   
      floorY: 3700,  
      liquidY: 3900, 
      holes: [
        { s: 39000, e: 39800 },
        { s: 40500, e: 41500 },
        { s: 42000, e: 42800 },
        { s: 44000, e: 45000 },
        { s: 46000, e: 46800 }
      ],
      platforms: [
        { x: 39200, y: 3550, w: 200 },
        { x: 39500, y: 3450, w: 200 },
        { x: 40700, y: 3500, w: 600 },
        { x: 42200, y: 3550, w: 400 },
        { x: 44200, y: 3500, w: 300 },
        { x: 45500, y: 3600, w: 250 },
        { x: 46200, y: 3450, w: 400 }
      ],
      enemies: [
        { x: 41200, y: 3400, fly: true },
        { x: 43000, y: 3650, fly: false },
        { x: 44500, y: 3300, fly: true },
        { x: 45800, y: 3650, fly: false },
        { x: 47000, y: 3650, fly: false }
      ]
    },
    setup: function(engine) {
      if (this.platforms) {
          this.platforms.forEach(pData => {
              let p = {x: pData.x, y: pData.y, w: pData.w};
              engine.platforms.push(p);
              if(p.w < 1000) engine.addVegetationToPlatform(p);
              engine.addVinesToPlatform(p);
          });
      }
      
      if (this.enemies) {
          this.enemies.forEach(eData => {
              engine.enemies.push(new Enemy(eData.x, eData.y, eData.fly, eData.isAlpha));
          });
      }

      if (this.underground && this.underground.active) {
          if (this.underground.platforms) {
              this.underground.platforms.forEach(pData => {
                  let p = {x: pData.x, y: pData.y, w: pData.w};
                  engine.platforms.push(p);
                  if(p.w < 1000) engine.addVegetationToPlatform(p);
                  engine.addVinesToPlatform(p);
              });
          }
          if (this.underground.enemies) {
              this.underground.enemies.forEach(eData => {
                  engine.enemies.push(new Enemy(eData.x, eData.y, eData.fly, eData.isAlpha));
              });
          }
      }

      const types = ['glow_mushroom', 'anemone', 'alien_fern', 'grass_blue', 'bush_purple']; 
      const colors = ['#66FCF1', '#9b2dfc', '#ff2a6d', '#00ffcc', '#b026ff'];
      for (let i = 0; i < Config.world.width; i += 20) { 
          if (!MapData.isHole(i) && Math.random() > 0.3 && (i < 38000 || i > 44000)) { 
              engine.vegetation.push({ 
                  x: i + (Math.random() - 0.5) * 15, 
                  y: 700, 
                  type: types[Math.floor(Math.random() * types.length)], 
                  height: 15 + Math.random() * 30, 
                  width: 6 + Math.random() * 10, 
                  phase: Math.random() * Math.PI * 2, 
                  swayAmpBase: 3 + Math.random() * 5, 
                  impact: 0, 
                  color: colors[Math.floor(Math.random() * colors.length)] 
              }); 
          } 
      }
    }
  }
];