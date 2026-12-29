/* ==========================================================================
   renderer.js — High-FPS 2.5D Cozy Gothic Canvas Renderer + Minimap
   Uses pre-baked offscreen glow sprites (no shadowBlur!) and frustum culling.
   ========================================================================== */
(function (global) {
  'use strict';

  const A = (global.ARCANUM = global.ARCANUM || {});

  const BIOME_PALETTES = {
    hub: {
      bg: '#0c0a14',
      floorA: '#221e30',
      floorB: '#1d192a',
      path: '#6b2231',
      pathTrim: '#c99e4c',
      wallTop: '#2f2940',
      wallFront: '#1b1726',
      wallEdge: '#504568',
      waterA: '#132238',
      waterB: '#1d3659',
      ambientLight: 'amber'
    },
    library: {
      bg: '#0d0912',
      floorA: '#261e29',
      floorB: '#201823',
      path: '#5c2630',
      pathTrim: '#d1a352',
      wallTop: '#382a3d',
      wallFront: '#211824',
      wallEdge: '#59425e',
      waterA: '#171226',
      waterB: '#221b38',
      ambientLight: 'amber'
    },
    forest: {
      bg: '#071110',
      floorA: '#172923',
      floorB: '#13221d',
      path: '#2e453b',
      pathTrim: '#7ec9a2',
      wallTop: '#1f382d',
      wallFront: '#10211a',
      wallEdge: '#39614f',
      waterA: '#112f38',
      waterB: '#1a4a57',
      ambientLight: 'emerald'
    },
    dark_forest: {
      bg: '#04090b',
      floorA: '#0f1c1d',
      floorB: '#0c1617',
      path: '#1e2c2e',
      pathTrim: '#57a896',
      wallTop: '#132624',
      wallFront: '#091413',
      wallEdge: '#274a45',
      waterA: '#0b1e26',
      waterB: '#12313d',
      ambientLight: 'emerald'
    },
    catacombs: {
      bg: '#070e10',
      floorA: '#1a2426',
      floorB: '#151e20',
      path: '#293b39',
      pathTrim: '#57b88d',
      wallTop: '#263638',
      wallFront: '#131d1f',
      wallEdge: '#435e61',
      waterA: '#0d2624',
      waterB: '#163f3b',
      ambientLight: 'emerald'
    },
    dungeon: {
      bg: '#09070b',
      floorA: '#1f1b22',
      floorB: '#19151c',
      path: '#36232a',
      pathTrim: '#c76c5b',
      wallTop: '#2c2530',
      wallFront: '#17121a',
      wallEdge: '#4f3f54',
      waterA: '#1c0c12',
      waterB: '#2b131c',
      ambientLight: 'crimson'
    },
    eclipse: {
      bg: '#070612',
      floorA: '#1c1833',
      floorB: '#161329',
      path: '#35275c',
      pathTrim: '#f2c86b',
      wallTop: '#2a234a',
      wallFront: '#151129',
      wallEdge: '#5b4b94',
      waterA: '#070514',
      waterB: '#110b2b',
      ambientLight: 'violet'
    },
    coven: {
      bg: '#07040d',
      floorA: '#1b1126',
      floorB: '#150d1e',
      path: '#3c1e4a',
      pathTrim: '#e09cff',
      wallTop: '#2b1938',
      wallFront: '#140b1c',
      wallEdge: '#7a4599',
      waterA: '#12071c',
      waterB: '#220e36',
      ambientLight: 'violet'
    }
  };

  class Renderer {
    constructor() {
      this.canvas = null;
      this.ctx = null;
      this.miniCanvas = null;
      this.miniCtx = null;
      this.glows = {};
      this.ambientMotes = [];
      this.time = 0;
    }

    init(canvas, miniCanvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d', { alpha: false });
      this.miniCanvas = miniCanvas;
      this.miniCtx = miniCanvas ? miniCanvas.getContext('2d') : null;
      this._buildGlowSprites();
      this._initAmbientMotes();
    }

    _buildGlowSprites() {
      const specs = {
        amber: ['rgba(255, 195, 95, 0.45)', 'rgba(255, 145, 50, 0.14)', 'rgba(255, 120, 30, 0)'],
        gold: ['rgba(255, 226, 130, 0.5)', 'rgba(235, 185, 80, 0.16)', 'rgba(235, 185, 80, 0)'],
        violet: ['rgba(186, 125, 255, 0.5)', 'rgba(130, 70, 220, 0.16)', 'rgba(130, 70, 220, 0)'],
        emerald: ['rgba(95, 240, 175, 0.44)', 'rgba(45, 180, 120, 0.14)', 'rgba(45, 180, 120, 0)'],
        cyan: ['rgba(120, 215, 255, 0.48)', 'rgba(65, 155, 235, 0.15)', 'rgba(65, 155, 235, 0)'],
        crimson: ['rgba(255, 95, 110, 0.48)', 'rgba(200, 40, 60, 0.15)', 'rgba(200, 40, 60, 0)']
      };
      for (const [key, stops] of Object.entries(specs)) {
        const c = document.createElement('canvas');
        c.width = 128;
        c.height = 128;
        const gctx = c.getContext('2d');
        const grad = gctx.createRadialGradient(64, 64, 4, 64, 64, 64);
        grad.addColorStop(0, stops[0]);
        grad.addColorStop(0.5, stops[1]);
        grad.addColorStop(1, stops[2]);
        gctx.fillStyle = grad;
        gctx.fillRect(0, 0, 128, 128);
        this.glows[key] = c;
      }
    }

    _initAmbientMotes() {
      this.ambientMotes = [];
      for (let i = 0; i < 42; i++) {
        this.ambientMotes.push({
          x: Math.random(),
          y: Math.random(),
          speed: 0.012 + Math.random() * 0.02,
          phase: Math.random() * Math.PI * 2,
          size: 1.5 + Math.random() * 2.2
        });
      }
    }

    drawGlow(ctx, key, x, y, radius, alpha = 1) {
      const sp = this.glows[key] || this.glows.amber;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.globalCompositeOperation = 'lighter';
      ctx.drawImage(sp, x - radius, y - radius, radius * 2, radius * 2);
      ctx.restore();
    }

    render(game, dt) {
      if (!this.ctx || !game.zone || !game.player) return;
      this.time += dt;

      const ctx = this.ctx;
      const w = this.canvas.width;
      const h = this.canvas.height;
      const zone = game.zone;
      const pal = BIOME_PALETTES[zone.theme] || BIOME_PALETTES.hub;
      const T = A.World.TILE_SIZE;

      // Background
      ctx.fillStyle = pal.bg;
      ctx.fillRect(0, 0, w, h);

      // Camera with micro screen shake
      let shakeX = 0;
      let shakeY = 0;
      if (game.rt.screenShake > 0.1) {
        shakeX = (Math.random() - 0.5) * game.rt.screenShake * 2;
        shakeY = (Math.random() - 0.5) * game.rt.screenShake * 2;
      }
      const camX = Math.round(game.rt.camX - w / 2 + shakeX);
      const camY = Math.round(game.rt.camY - h / 2 + shakeY);

      ctx.save();
      ctx.translate(-camX, -camY);

      // Visible tile bounds (frustum culling) & secret-room visibility mask
      const md = zone.mapData;
      const visMask = A.World.getVisibilityMask(zone, game.state);
      const minTx = Math.max(0, Math.floor(camX / T) - 1);
      const maxTx = Math.min(md.width - 1, Math.ceil((camX + w) / T) + 1);
      const minTy = Math.max(0, Math.floor(camY / T) - 1);
      const maxTy = Math.min(md.height - 1, Math.ceil((camY + h) / T) + 1);

      // 1. FLOOR & WATER LAYER
      for (let ty = minTy; ty <= maxTy; ty++) {
        for (let tx = minTx; tx <= maxTx; tx++) {
          if (!visMask[ty * md.width + tx]) continue;
          const tile = A.World.getEffectiveTile(zone, tx, ty, game.state);
          if (tile === A.World.TILE.VOID) continue;
          const px = tx * T;
          const py = ty * T;

          if (tile === A.World.TILE.WATER) {
            this._drawWaterOrVoid(ctx, px, py, tx, ty, T, pal, zone.theme);
          } else {
            const checker = (tx + ty) % 2 === 0;
            ctx.fillStyle = checker ? pal.floorA : pal.floorB;
            ctx.fillRect(px, py, T, T);

            // Subtle gothic stone seam
            ctx.strokeStyle = 'rgba(0,0,0,0.22)';
            ctx.lineWidth = 1;
            ctx.strokeRect(px + 0.5, py + 0.5, T - 1, T - 1);

            if (tile === A.World.TILE.PATH) {
              ctx.fillStyle = pal.path;
              ctx.fillRect(px + 3, py + 3, T - 6, T - 6);
              ctx.strokeStyle = pal.pathTrim;
              ctx.globalAlpha = 0.45;
              ctx.strokeRect(px + 4.5, py + 4.5, T - 9, T - 9);
              ctx.globalAlpha = 1;
            }
          }
        }
      }

      // 2. HUB DYNAMIC ACADEMY BUILDINGS (Visual Transformation!)
      if (zone.id === 'hub') {
        this._drawHubBuildings(ctx, game, T);
      }

      // 3. PORTALS, INSCRIPTIONS, LEVERS, CHESTS, BRAZIER, AETHER STAIN
      this._drawPortals(ctx, zone, game.state, T);
      this._drawInscriptions(ctx, zone, game.state, T);
      this._drawLevers(ctx, zone, game.state, T);
      this._drawChests(ctx, zone, game.state, T);
      this._drawBrazier(ctx, zone, game.state, T);
      this._drawAetherStain(ctx, game);

      // 4. TELEGRAPHS & HAZARDS (Floor level)
      this._drawHazards(ctx, game.rt.hazards);
      this._drawEnemyTelegraphs(ctx, game.rt.enemies);

      // 5. 2.5D WALLS, PILLARS, GATES, ILLUSORY WALLS, FOG GATES
      for (let ty = minTy; ty <= maxTy; ty++) {
        for (let tx = minTx; tx <= maxTx; tx++) {
          if (!visMask[ty * md.width + tx]) continue;
          const tile = A.World.getEffectiveTile(zone, tx, ty, game.state);
          const px = tx * T;
          const py = ty * T;

          if (tile === A.World.TILE.WALL) {
            this._drawWall25D(ctx, px, py, tx, ty, T, pal, zone.theme);
          } else if (tile === A.World.TILE.PILLAR) {
            this._drawPillar25D(ctx, px, py, tx, ty, T, pal, zone.theme);
          } else if (tile === A.World.TILE.ILLUSORY) {
            this._drawIllusoryWall(ctx, px, py, tx, ty, T, pal, zone.theme, game.stats.secretSense, game.player);
          } else if (tile === A.World.TILE.GATE) {
            this._drawGate(ctx, px, py, T, zone, tx, ty);
          } else if (tile === A.World.TILE.FOG) {
            this._drawBossFog(ctx, px, py, T, game.rt.bossActive);
          }
        }
      }

      // 6. MERCHANTS, ENEMIES, PLAYER (Y-sorted for 2.5D depth!)
      const drawables = [];
      for (const m of zone.merchants) {
        const mData = A.Data.MERCHANTS[m.id];
        if (mData && mData.secret && !A.World.isTileVisible(zone, game.state, m.tx, m.ty)) continue;
        const pos = A.World.tileCenter(m.tx, m.ty);
        drawables.push({ y: pos.y, fn: () => this._drawMerchant(ctx, m, pos.x, pos.y) });
      }
      for (const e of game.rt.enemies) {
        if (!e.dead) {
          drawables.push({ y: e.y, fn: () => this._drawEnemy(ctx, e) });
        }
      }
      drawables.push({ y: game.player.y, fn: () => this._drawPlayer(ctx, game) });
      drawables.sort((a, b) => a.y - b.y);
      for (const d of drawables) d.fn();

      // 7. PROJECTILES, EFFECTS, PARTICLES
      this._drawProjectiles(ctx, game.rt.projectiles);
      this._drawEffects(ctx, game.rt.effects);
      this._drawParticles(ctx, game.rt.particles);

      // 8. FLOATING HUB CANDLES (Harry Potter Great Hall atmosphere!)
      if (zone.id === 'hub') {
        this._drawFloatingCandles(ctx, T);
      }

      // 8.5 PORTAL LABELS (Drawn above 2.5D walls so walls never clip text!)
      this._drawPortalLabels(ctx, zone, game.state);

      // 9. FLOATING DAMAGE / COMBAT TEXT
      this._drawFloatingTexts(ctx, game.rt.floatingTexts);

      // 10. AIM RETICLE (World space)
      if (!game.ui.hasOpenModal() && !game.rt.dead) {
        this._drawAimReticle(ctx, game);
      }

      ctx.restore();

      // 11. SCREEN-SPACE AMBIENT MOTES (Fireflies / Dust / Starlight)
      this._drawAmbientMotes(ctx, w, h, zone.theme);

      // 12. MINIMAP
      this._drawMinimap(game);
    }

    _drawWaterOrVoid(ctx, px, py, tx, ty, T, pal, theme) {
      const wave = Math.sin(this.time * 2.2 + tx * 0.7 + ty * 0.5) * 0.5 + 0.5;
      ctx.fillStyle = wave > 0.5 ? pal.waterA : pal.waterB;
      ctx.fillRect(px, py, T, T);

      if (theme === 'eclipse') {
        // Twinkling cosmic stars in the tower abyss
        const h1 = A.Utils.tileHash(tx, ty, 7);
        if (h1 > 0.55) {
          const twinkle = 0.4 + 0.6 * Math.sin(this.time * 3 + h1 * 18);
          ctx.fillStyle = `rgba(255, 232, 170, ${twinkle})`;
          ctx.fillRect(px + h1 * 36 + 4, py + ((h1 * 97) % 36) + 4, 2.5, 2.5);
        }
      } else {
        ctx.strokeStyle = 'rgba(155, 235, 215, 0.16)';
        ctx.beginPath();
        ctx.moveTo(px + 8, py + 16 + wave * 6);
        ctx.lineTo(px + T - 10, py + 16 + wave * 6);
        ctx.stroke();
      }
    }

    _drawWall25D(ctx, px, py, tx, ty, T, pal, theme) {
      // Soft ground shadow below wall
      ctx.fillStyle = 'rgba(0,0,0,0.34)';
      ctx.fillRect(px, py + T, T, 9);

      // 2.5D Wall front facade
      ctx.fillStyle = pal.wallFront;
      ctx.fillRect(px, py + T - 16, T, 16);

      // Wall top cap (raised slightly upward for 2.5D depth)
      ctx.fillStyle = pal.wallTop;
      ctx.fillRect(px, py - 6, T, T - 10);

      // Top highlight ridge
      ctx.fillStyle = pal.wallEdge;
      ctx.fillRect(px, py - 6, T, 3);

      // Subtle brick detail
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.fillRect(px + 4, py + T - 10, T - 8, 2);

      // Occasional flickering wall torch sconce
      const h = A.Utils.tileHash(tx, ty, 31);
      if (h > 0.91 && (tx + ty) % 2 === 0) {
        const flick = 0.85 + Math.sin(this.time * 11 + tx * 3) * 0.15;
        const glowKey =
          theme === 'catacombs' || theme === 'forest' || theme === 'dark_forest'
            ? 'emerald'
            : theme === 'eclipse'
            ? 'violet'
            : theme === 'dungeon'
            ? 'crimson'
            : 'amber';
        this.drawGlow(ctx, glowKey, px + T / 2, py + T - 8, 52 * flick, 0.65);
        ctx.fillStyle =
          glowKey === 'emerald'
            ? '#7effbe'
            : glowKey === 'violet'
            ? '#d4a3ff'
            : glowKey === 'crimson'
            ? '#ff8578'
            : '#ffd275';
        ctx.beginPath();
        ctx.arc(px + T / 2, py + T - 10, 3.5 * flick, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    _drawPillar25D(ctx, px, py, tx, ty, T, pal, theme) {
      // Drop shadow
      ctx.fillStyle = 'rgba(0,0,0,0.38)';
      ctx.beginPath();
      ctx.ellipse(px + T / 2, py + T - 6, T * 0.44, T * 0.22, 0, 0, Math.PI * 2);
      ctx.fill();

      if (theme === 'library') {
        // Gothic Bookshelf with colored tiny book spines!
        ctx.fillStyle = '#382218';
        ctx.fillRect(px + 4, py - 8, T - 8, T + 2);
        ctx.fillStyle = '#523425';
        ctx.fillRect(px + 4, py - 10, T - 8, 8);
        const bookColors = ['#a8323e', '#2d5c94', '#2e7d57', '#c99738', '#6b3e8c'];
        for (let row = 0; row < 3; row++) {
          const sy = py + 4 + row * 12;
          ctx.fillStyle = '#1f120c';
          ctx.fillRect(px + 7, sy, T - 14, 9);
          for (let b = 0; b < 5; b++) {
            const idx = Math.floor(A.Utils.tileHash(tx + b, ty + row, 5) * bookColors.length);
            ctx.fillStyle = bookColors[idx];
            ctx.fillRect(px + 8 + b * 6, sy + 1, 5, 7);
          }
        }
      } else if (theme === 'forest' || theme === 'dark_forest') {
        // Ancient moonlit / cursed dark forest tree
        ctx.fillStyle = theme === 'dark_forest' ? '#241a18' : '#3d2c20';
        ctx.fillRect(px + T / 2 - 7, py + 12, 14, T - 16);
        ctx.fillStyle = theme === 'dark_forest' ? '#0e2926' : '#1a4231';
        ctx.beginPath();
        ctx.arc(px + T / 2, py + 10, 21, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = theme === 'dark_forest' ? '#19453e' : '#29634b';
        ctx.beginPath();
        ctx.arc(px + T / 2 - 5, py + 5, 13, 0, Math.PI * 2);
        ctx.fill();
      } else if (theme === 'dungeon') {
        // Iron-bound prison pillar with chains
        ctx.fillStyle = pal.wallFront;
        ctx.fillRect(px + 8, py - 6, T - 16, T);
        ctx.fillStyle = pal.wallTop;
        ctx.fillRect(px + 6, py - 10, T - 12, 12);
        ctx.fillStyle = '#6e4e4a';
        ctx.fillRect(px + 7, py + 8, T - 14, 4);
        ctx.fillRect(px + 7, py + 24, T - 14, 4);
      } else {
        // Ornate Gothic Column / Stained Pillar
        ctx.fillStyle = pal.wallFront;
        ctx.fillRect(px + 8, py - 6, T - 16, T);
        ctx.fillStyle = pal.wallTop;
        ctx.fillRect(px + 6, py - 10, T - 12, 12);
        ctx.fillStyle = pal.wallEdge;
        ctx.fillRect(px + 6, py - 10, T - 12, 3);
        ctx.fillRect(px + 7, py + T - 10, T - 14, 4);
      }
    }

    _drawIllusoryWall(ctx, px, py, tx, ty, T, pal, theme, secretSense, player) {
      // Looks identical to a normal wall of the current zone's theme — NO bright glow!
      this._drawWall25D(ctx, px, py, tx, ty, T, pal, theme);

      // Only an ultra-subtle static mortar shadow imperfection (hard to spot!)
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.28)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(px + 18, py + 12);
      ctx.lineTo(px + 22, py + 24);
      ctx.lineTo(px + 19, py + 34);
      ctx.stroke();

      // Secret Sense (Order of Serpent / Eye of Truth / Card) ONLY whispers very subtly at close range (< 96px)
      if (secretSense && player) {
        const d = A.Utils.dist(player.x, player.y, px + T / 2, py + T / 2);
        if (d < 96) {
          const proximity = 1 - d / 96;
          const pulse = 0.5 + 0.5 * Math.sin(this.time * 2.8 + tx + ty);
          ctx.strokeStyle = `rgba(205, 180, 235, ${(0.08 + pulse * 0.16) * proximity})`;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(px + 18, py + 12);
          ctx.lineTo(px + 22, py + 24);
          ctx.lineTo(px + 19, py + 34);
          ctx.stroke();
        }
      }
    }

    _drawGate(ctx, px, py, T, zone, tx, ty) {
      // Iron gothic portcullis or golden Seal Gate
      const isSealGate = zone.id === 'eclipse' && ty === 12;
      ctx.fillStyle = isSealGate ? '#2d1c47' : '#252330';
      ctx.fillRect(px, py - 4, T, T + 4);
      ctx.strokeStyle = isSealGate ? '#ffd980' : '#9c8a6b';
      ctx.lineWidth = 3;
      for (let i = 1; i <= 3; i++) {
        ctx.beginPath();
        ctx.moveTo(px + (T / 4) * i, py - 4);
        ctx.lineTo(px + (T / 4) * i, py + T);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(px, py + T / 2);
      ctx.lineTo(px + T, py + T / 2);
      ctx.stroke();
      if (isSealGate) {
        this.drawGlow(ctx, 'gold', px + T / 2, py + T / 2, 34, 0.45);
      }
    }

    _drawBossFog(ctx, px, py, T, bossActive) {
      const wave = 0.5 + 0.5 * Math.sin(this.time * 4 + px * 0.05);
      ctx.fillStyle = bossActive
        ? `rgba(180, 120, 255, ${0.42 + wave * 0.22})`
        : `rgba(228, 190, 115, ${0.18 + wave * 0.14})`;
      ctx.fillRect(px, py, T, T);
      ctx.strokeStyle = bossActive ? '#e3b8ff' : 'rgba(255, 224, 150, 0.4)';
      ctx.lineWidth = 2;
      ctx.strokeRect(px + 2, py + 2, T - 4, T - 4);
    }

    _drawHubBuildings(ctx, game, T) {
      for (const b of A.Data.BUILDINGS) {
        const cx = (b.hubSpot.tx + 0.5) * T;
        const cy = (b.hubSpot.ty + 0.5) * T;
        const built = !!game.state.builtBuildings[b.id];

        if (!built) {
          // Subtle unbuilt blueprint circle on the stone floor
          if (b.isWonder) continue;
          ctx.save();
          ctx.strokeStyle = 'rgba(228, 190, 115, 0.16)';
          ctx.setLineDash([5, 5]);
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(cx, cy, 24, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
          continue;
        }

        // Built Academy Wing — living visual transformation!
        const pulse = 0.5 + 0.5 * Math.sin(this.time * 2.8 + cx);
        if (b.id === 'alchemy_lab') {
          this.drawGlow(ctx, 'emerald', cx, cy, 64, 0.6);
          ctx.fillStyle = '#2d2638';
          ctx.beginPath();
          ctx.arc(cx, cy, 18, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#47e89d';
          ctx.beginPath();
          ctx.arc(cx, cy - 2, 11 + pulse * 1.5, 0, Math.PI * 2);
          ctx.fill();
        } else if (b.id === 'scriptorium') {
          this.drawGlow(ctx, 'cyan', cx, cy, 62, 0.55);
          ctx.fillStyle = '#473024';
          ctx.fillRect(cx - 18, cy - 10, 36, 20);
          // Levitating book
          const bob = Math.sin(this.time * 3.5) * 4;
          ctx.fillStyle = '#ffe59c';
          ctx.fillRect(cx - 9, cy - 20 + bob, 18, 12);
          ctx.fillStyle = '#62a4ff';
          ctx.fillRect(cx - 7, cy - 18 + bob, 14, 8);
        } else if (b.id === 'owlery') {
          this.drawGlow(ctx, 'amber', cx, cy, 56, 0.5);
          ctx.fillStyle = '#5c4b3a';
          ctx.fillRect(cx - 16, cy - 4, 32, 6);
          // Perched white owls
          for (const ox of [-9, 9]) {
            ctx.fillStyle = '#f2ede4';
            ctx.beginPath();
            ctx.ellipse(cx + ox, cy - 11, 6, 9, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#e6a83c';
            ctx.fillRect(cx + ox - 2, cy - 15, 1.5, 1.5);
            ctx.fillRect(cx + ox + 1, cy - 15, 1.5, 1.5);
          }
        } else if (b.id === 'wand_forge') {
          this.drawGlow(ctx, 'amber', cx, cy, 68, 0.65);
          ctx.fillStyle = '#3b374a';
          ctx.fillRect(cx - 16, cy - 8, 32, 16);
          ctx.fillStyle = '#ff9842';
          ctx.fillRect(cx - 10, cy - 4, 20, 6);
        } else if (b.id === 'observatory') {
          this.drawGlow(ctx, 'gold', cx, cy, 78, 0.65);
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(this.time * 0.7);
          ctx.strokeStyle = '#ffd980';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(0, 0, 22, 0, Math.PI * 2);
          ctx.stroke();
          ctx.beginPath();
          ctx.ellipse(0, 0, 22, 9, Math.PI / 4, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        } else if (b.id === 'sanctum_garden') {
          this.drawGlow(ctx, 'emerald', cx, cy, 66, 0.55);
          ctx.fillStyle = '#1f5940';
          ctx.beginPath();
          ctx.arc(cx, cy, 22, 0, Math.PI * 2);
          ctx.fill();
          for (let i = 0; i < 5; i++) {
            const a = (i / 5) * Math.PI * 2 + this.time * 0.3;
            ctx.fillStyle = '#aef7d8';
            ctx.beginPath();
            ctx.arc(cx + Math.cos(a) * 12, cy + Math.sin(a) * 12, 4, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (b.id === 'eclipse_spire') {
          // GRAND WONDER: Golden Astral Rune Halo around the Central Brazier!
          this.drawGlow(ctx, 'gold', cx, cy, 130, 0.5 + pulse * 0.2);
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(this.time * 0.25);
          ctx.strokeStyle = 'rgba(255, 220, 128, 0.7)';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(0, 0, 74, 0, Math.PI * 2);
          ctx.stroke();
          for (let i = 0; i < 8; i++) {
            const a = (i / 8) * Math.PI * 2;
            ctx.fillStyle = '#ffe399';
            ctx.beginPath();
            ctx.arc(Math.cos(a) * 74, Math.sin(a) * 74, 4, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }
      }
    }

    _drawFloatingCandles(ctx, T) {
      const spots = [
        [9, 6], [20, 6], [12, 11], [18, 11], [9, 15], [20, 15], [14.5, 8.5]
      ];
      for (let i = 0; i < spots.length; i++) {
        const cx = spots[i][0] * T;
        const cy = spots[i][1] * T - 26 + Math.sin(this.time * 1.8 + i * 1.3) * 5;
        this.drawGlow(ctx, 'amber', cx, cy - 5, 30, 0.42);
        ctx.fillStyle = '#f5ead6';
        ctx.fillRect(cx - 2, cy, 4, 11);
        ctx.fillStyle = '#ffd97a';
        ctx.beginPath();
        ctx.arc(cx, cy - 2, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    _drawPortals(ctx, zone, state, T) {
      for (const pt of zone.portals) {
        if (!A.World.isSecretEntityVisible(pt, zone, state)) continue;
        const pos = A.World.tileCenter(pt.tx, pt.ty);
        const locked = pt.requiresBossDefeated && !(state.defeatedBosses && state.defeatedBosses[pt.requiresBossDefeated]);
        const pulse = 0.65 + 0.35 * Math.sin(this.time * 3 + pos.x);
        this.drawGlow(ctx, locked ? 'crimson' : 'cyan', pos.x, pos.y, 44 * pulse, locked ? 0.38 : 0.5);
        ctx.strokeStyle = locked ? 'rgba(255, 110, 125, 0.72)' : 'rgba(145, 210, 255, 0.72)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, 16 + pulse * 3, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    _drawPortalLabels(ctx, zone, state) {
      ctx.font = 'bold 11px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';
      for (const pt of zone.portals) {
        if (!A.World.isSecretEntityVisible(pt, zone, state)) continue;
        const pos = A.World.tileCenter(pt.tx, pt.ty);
        const locked = pt.requiresBossDefeated && !(state.defeatedBosses && state.defeatedBosses[pt.requiresBossDefeated]);
        const label = locked ? `🔒 ${pt.label}` : pt.label;
        const tw = ctx.measureText(label).width;
        ctx.fillStyle = 'rgba(10, 8, 18, 0.8)';
        ctx.fillRect(pos.x - tw / 2 - 6, pos.y - 35, tw + 12, 16);
        ctx.fillStyle = locked ? '#ff9fa8' : '#f2e6cf';
        ctx.fillText(label, pos.x, pos.y - 23);
      }
    }

    _drawInscriptions(ctx, zone, state, T) {
      for (const ins of zone.inscriptions) {
        if (!A.World.isSecretEntityVisible(ins, zone, state)) continue;
        const pos = A.World.tileCenter(ins.tx, ins.ty);
        const read = !!state.readInscriptions[ins.id];
        const pulse = 0.6 + 0.4 * Math.sin(this.time * 3.2 + pos.y);
        this.drawGlow(ctx, read ? 'amber' : 'gold', pos.x, pos.y, 28, read ? 0.3 : 0.65 * pulse);
        ctx.fillStyle = read ? '#b59a69' : '#ffe394';
        ctx.font = '18px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(ins.icon || '✦', pos.x, pos.y);
      }
    }

    _drawLevers(ctx, zone, state, T) {
      for (const lv of zone.levers) {
        const pos = A.World.tileCenter(lv.tx, lv.ty);
        const pulled = !!state.pulledLevers[lv.id];
        ctx.fillStyle = '#3a3447';
        ctx.fillRect(pos.x - 10, pos.y - 5, 20, 12);
        ctx.strokeStyle = pulled ? '#5ce8a5' : '#ffd275';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(pos.x, pos.y);
        ctx.lineTo(pos.x + (pulled ? 12 : -12), pos.y - 14);
        ctx.stroke();
        this.drawGlow(ctx, pulled ? 'emerald' : 'amber', pos.x, pos.y - 8, 24, 0.45);
      }
    }

    _drawChests(ctx, zone, state, T) {
      for (const ch of zone.chests) {
        if (!A.World.isSecretEntityVisible(ch, zone, state)) continue;
        const pos = A.World.tileCenter(ch.tx, ch.ty);
        const opened = !!state.openedChests[ch.id];
        if (!opened) {
          this.drawGlow(ctx, ch.secretWallId || ch.secret ? 'violet' : 'gold', pos.x, pos.y, 34, 0.55);
        }
        ctx.fillStyle = opened ? '#362a24' : '#5e3c23';
        ctx.fillRect(pos.x - 14, pos.y - 10, 28, 20);
        ctx.strokeStyle = opened ? '#695c4b' : '#e8be66';
        ctx.lineWidth = 2;
        ctx.strokeRect(pos.x - 14, pos.y - 10, 28, 20);
        ctx.fillStyle = opened ? '#211815' : '#ffd97a';
        ctx.fillRect(pos.x - 3, pos.y - 2, 6, 5);
      }
    }

    _drawBrazier(ctx, zone, state, T) {
      const br = zone.brazier;
      if (!br) return;
      const pos = A.World.tileCenter(br.tx, br.ty);
      const lit = !!state.litBraziers[br.id];
      const flick = 0.85 + 0.15 * Math.sin(this.time * 9);

      // Stone basin
      ctx.fillStyle = '#2d2938';
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = lit ? '#ffd980' : '#6b637a';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Coiled Wand/Sword plunged into the brazier (Dark Souls homage!)
      ctx.strokeStyle = '#d9ccb2';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(pos.x + 2, pos.y + 4);
      ctx.lineTo(pos.x - 4, pos.y - 22);
      ctx.stroke();

      if (lit) {
        this.drawGlow(ctx, 'amber', pos.x, pos.y - 4, 88 * flick, 0.85);
        ctx.fillStyle = '#ff8a3d';
        ctx.beginPath();
        ctx.arc(pos.x, pos.y - 3, 11 * flick, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff0a6';
        ctx.beginPath();
        ctx.arc(pos.x, pos.y - 5, 6 * flick, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    _drawAetherStain(ctx, game) {
      const stain = game.state.aetherStain;
      if (!stain || stain.zoneId !== game.zone.id || stain.amount <= 0) return;
      const pulse = 0.75 + 0.25 * Math.sin(this.time * 5);
      this.drawGlow(ctx, 'violet', stain.x, stain.y, 48 * pulse, 0.85);
      ctx.strokeStyle = '#ffd980';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(stain.x, stain.y, 13 * pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#e5c2ff';
      ctx.beginPath();
      ctx.arc(stain.x, stain.y, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffd980';
      ctx.font = 'bold 11px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`✦ ${stain.amount} Эфира`, stain.x, stain.y - 20);
    }

    _drawMerchant(ctx, mRef, x, y) {
      const m = A.Data.MERCHANTS[mRef.id];
      const bob = Math.sin(this.time * 2.6 + x) * 2;
      this.drawGlow(ctx, m.secret ? 'violet' : 'gold', x, y, 42, 0.5);

      // Shadow
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.beginPath();
      ctx.ellipse(x, y + 13, 15, 7, 0, 0, Math.PI * 2);
      ctx.fill();

      // Robe body
      ctx.fillStyle = m.secret ? '#3b1d54' : m.id === 'corvus' ? '#2c294a' : m.id === 'morgana' ? '#1c4230' : '#214d43';
      ctx.beginPath();
      ctx.arc(x, y + bob, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#e4be73';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Icon
      ctx.font = '18px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(m.icon, x, y - 2 + bob);

      // Nameplate
      ctx.fillStyle = m.secret ? '#e5b8ff' : '#ffd98e';
      ctx.font = 'bold 11px "Segoe UI", sans-serif';
      ctx.fillText(m.name, x, y - 25 + bob);
    }

    _drawPlayer(ctx, game) {
      const p = game.player;
      const order = A.Data.ORDERS[game.state.orderId] || A.Data.ORDERS.phoenix;

      // Dodge afterimages
      for (const ai of p.afterimages) {
        ctx.save();
        ctx.globalAlpha = ai.life * 1.4;
        ctx.fillStyle = order.accent;
        ctx.beginPath();
        ctx.arc(ai.x, ai.y, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Ground shadow
      ctx.fillStyle = 'rgba(0,0,0,0.48)';
      ctx.beginPath();
      ctx.ellipse(p.x, p.y + 13, 14, 7, 0, 0, Math.PI * 2);
      ctx.fill();

      // Subtle directional aim indicator arc
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 224, 145, 0.48)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 24, p.facing - 0.35, p.facing + 0.35);
      ctx.stroke();
      ctx.restore();

      // Subtle warm torchlight around the wizard
      this.drawGlow(ctx, 'amber', p.x, p.y, 85, 0.35);

      const bob = p.rolling ? 0 : Math.sin(p.walkCycle * 10) * 2;
      const scaleY = p.rolling ? 0.72 : 1;

      ctx.save();
      ctx.translate(p.x, p.y + bob);
      ctx.scale(1, scaleY);

      if (p.invulnTimer > 0 && Math.floor(this.time * 24) % 2 === 0) {
        ctx.globalAlpha = 0.55;
      }

      // Wizard Robe
      ctx.fillStyle = p.hurtFlash > 0 ? '#ff6b7a' : order.robeColor;
      ctx.beginPath();
      ctx.arc(0, 2, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = order.trimColor;
      ctx.lineWidth = 2;
      ctx.stroke();

      // Wizard Pointed Hat
      ctx.fillStyle = '#1b1629';
      ctx.beginPath();
      ctx.ellipse(0, -7, 14, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-9, -8);
      ctx.lineTo(1, -24);
      ctx.lineTo(9, -8);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = order.trimColor;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Wand pointing toward aim
      const wx = Math.cos(p.facing) * 18;
      const wy = Math.sin(p.facing) * 18;
      ctx.strokeStyle = '#d9b06c';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(Math.cos(p.facing) * 7, Math.sin(p.facing) * 7);
      ctx.lineTo(wx, wy);
      ctx.stroke();

      const activeSpell = A.Data.SPELLS[game.state.equippedSpells[game.state.activeSpellSlot]];
      ctx.fillStyle = activeSpell ? activeSpell.color : '#ffe082';
      ctx.beginPath();
      ctx.arc(wx, wy, p.castAnimTimer > 0 ? 5.5 : 3.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();

      // Protego Shield / Perfect Parry Aura
      if (p.blocking) {
        const isParry = p.parryTimer > 0;
        this.drawGlow(ctx, isParry ? 'gold' : 'cyan', p.x, p.y, isParry ? 42 : 34, isParry ? 0.85 : 0.5);
        ctx.strokeStyle = isParry ? '#ffe891' : '#7ac2ff';
        ctx.lineWidth = isParry ? 3.5 : 2.2;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 22, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    _drawEnemyTelegraphs(ctx, enemies) {
      for (const e of enemies) {
        if (e.dead || !e.telegraph) continue;
        const tel = e.telegraph;
        ctx.save();
        if (tel.kind === 'circle') {
          ctx.fillStyle = 'rgba(255, 70, 90, 0.22)';
          ctx.strokeStyle = tel.color || '#ff6b7a';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(tel.x, tel.y, tel.radius, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        } else if (tel.kind === 'line') {
          ctx.strokeStyle = tel.color || '#ff9066';
          ctx.lineWidth = 10;
          ctx.globalAlpha = 0.35;
          ctx.beginPath();
          ctx.moveTo(e.x, e.y);
          ctx.lineTo(e.x + Math.cos(tel.angle) * tel.length, e.y + Math.sin(tel.angle) * tel.length);
          ctx.stroke();
        } else if (tel.kind === 'cone') {
          ctx.fillStyle = 'rgba(255, 80, 95, 0.25)';
          ctx.strokeStyle = '#ff7b8a';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(e.x, e.y);
          ctx.arc(e.x, e.y, tel.radius, tel.angle - 0.85, tel.angle + 0.85);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    _drawEnemy(ctx, e) {
      const t = e.tmpl;
      const bob = Math.sin(this.time * 4 + e.homeX) * 2.5;

      // Dodge-roll shadow afterimages (Dark Mage Duelists!)
      if (e.afterimages && e.afterimages.length > 0) {
        for (const ai of e.afterimages) {
          ctx.save();
          ctx.globalAlpha = Math.max(0, ai.life / 0.22) * 0.42;
          ctx.fillStyle = t.accent || '#d5a3ff';
          ctx.beginPath();
          ctx.arc(ai.x, ai.y, e.radius * 0.9, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      // Shadow
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.beginPath();
      ctx.ellipse(e.x, e.y + e.radius * 0.82, e.radius * 0.95, e.radius * 0.45, 0, 0, Math.PI * 2);
      ctx.fill();

      if (e.isBoss) {
        this.drawGlow(ctx, e.phase >= 2 ? 'crimson' : 'violet', e.x, e.y, e.radius * 2.5, e.phase === 3 ? 0.85 : 0.65);
      }

      // Dark Protego Parry Stance Aura
      if (e.parryStanceTimer > 0) {
        ctx.save();
        ctx.strokeStyle = '#f0a6ff';
        ctx.fillStyle = 'rgba(224, 140, 255, 0.22)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.radius + 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Main silhouette
      ctx.save();
      ctx.translate(e.x, e.y + bob);

      ctx.fillStyle = e.hurtFlash > 0 ? '#ffffff' : e.slowTimer > 0 ? '#6fc7f0' : t.color;
      ctx.strokeStyle = e.staggerTimer > 0 ? '#ffe082' : t.accent;
      ctx.lineWidth = e.isBoss ? 3.5 : 2;

      if (e.type === 'grimoire') {
        ctx.fillRect(-14, -10, 28, 20);
        ctx.strokeRect(-14, -10, 28, 20);
        ctx.fillStyle = '#f5e7c6';
        ctx.fillRect(-11, -7, 9, 14);
        ctx.fillRect(2, -7, 9, 14);
      } else if (e.type === 'boss_censor') {
        // Towering Hooded Censor with Golden Seal Halo
        ctx.beginPath();
        ctx.arc(0, 0, e.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = '#ffd573';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.rect(-14, -14, 28, 28);
        ctx.stroke();
        ctx.fillStyle = '#ffe59c';
        ctx.beginPath();
        ctx.arc(0, -4, 5, 0, Math.PI * 2);
        ctx.fill();
      } else if (e.type === 'boss_hunter') {
        // Feral Dusk Hunter with twin glowing eyes & cloak spikes
        ctx.beginPath();
        ctx.arc(0, 0, e.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#78ffcb';
        ctx.beginPath();
        ctx.moveTo(-16, -12);
        ctx.lineTo(-24, -26);
        ctx.lineTo(-6, -18);
        ctx.moveTo(16, -12);
        ctx.lineTo(24, -26);
        ctx.lineTo(6, -18);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(-7, -4, 3.5, 0, Math.PI * 2);
        ctx.arc(7, -4, 3.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (e.type === 'boss_stag') {
        ctx.beginPath();
        ctx.arc(0, 0, e.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Glowing Silver Antlers!
        ctx.strokeStyle = '#d9fff0';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(-10, -18);
        ctx.lineTo(-24, -36);
        ctx.moveTo(-16, -26);
        ctx.lineTo(-8, -36);
        ctx.moveTo(10, -18);
        ctx.lineTo(24, -36);
        ctx.moveTo(16, -26);
        ctx.lineTo(8, -36);
        ctx.stroke();
      } else if (e.type === 'boss_valrek' || e.type === 'boss_astrey') {
        // Armored Boss Knights with Horned Helm & Glowing Visor
        ctx.beginPath();
        ctx.arc(0, 0, e.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = t.accent;
        ctx.fillRect(-10, -7, 20, 5);
        ctx.beginPath();
        ctx.moveTo(-14, -18);
        ctx.lineTo(-18, -30);
        ctx.lineTo(-6, -22);
        ctx.moveTo(14, -18);
        ctx.lineTo(18, -30);
        ctx.lineTo(6, -22);
        ctx.fill();
      } else if (e.type === 'boss_seraphim') {
        // Six-winged Star Inquisitor
        ctx.strokeStyle = '#a8d1ff';
        ctx.lineWidth = 2.5;
        for (const dy of [-10, 0, 10]) {
          ctx.beginPath();
          ctx.moveTo(-e.radius - 14, dy - 6);
          ctx.lineTo(e.radius + 14, dy + 6);
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.arc(0, 0, e.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(0, -4, 6, 0, Math.PI * 2);
        ctx.fill();
      } else if (e.type === 'boss_basilisk') {
        // Coiled serpent segments
        ctx.beginPath();
        ctx.arc(-14, 10, 17, 0, Math.PI * 2);
        ctx.arc(14, 10, 17, 0, Math.PI * 2);
        ctx.arc(0, -4, e.radius * 0.9, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#e5ff54';
        ctx.beginPath();
        ctx.arc(-8, -10, 4.5, 0, Math.PI * 2);
        ctx.arc(8, -10, 4.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (e.type === 'dark_mage_duelist' || e.type === 'dark_mage_archon' || e.type === 'boss_vex') {
        // Pointed Dark Wizard Hat + Glowing Duelist Eyes + Wand glint
        ctx.beginPath();
        ctx.arc(0, 0, e.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = e.type === 'boss_vex' ? '#140821' : '#1b0f29';
        ctx.strokeStyle = t.accent;
        ctx.lineWidth = e.type === 'boss_vex' ? 2.5 : 1.5;
        ctx.beginPath();
        ctx.moveTo(-e.radius * 0.95, -e.radius * 0.45);
        ctx.lineTo(0, -e.radius * 1.95);
        ctx.lineTo(e.radius * 0.95, -e.radius * 0.45);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = t.accent;
        ctx.beginPath();
        ctx.arc(-5, -2, e.type === 'boss_vex' ? 3.5 : 2.5, 0, Math.PI * 2);
        ctx.arc(5, -2, e.type === 'boss_vex' ? 3.5 : 2.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (e.type === 'boss_malakor') {
        // Final Boss with 3-Phase Eclipse Halo!
        ctx.strokeStyle = e.phase === 3 ? '#ff5c6c' : e.phase === 2 ? '#ffcf66' : '#b782ff';
        ctx.lineWidth = e.phase === 3 ? 4 : 3;
        ctx.beginPath();
        ctx.arc(0, -6, e.radius + 10, 0, Math.PI * 2);
        ctx.stroke();
        if (e.phase === 3) {
          ctx.strokeStyle = '#ffcf66';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(0, -6, e.radius + 16, 0, Math.PI * 2);
          ctx.stroke();
        }

        ctx.fillStyle = e.hurtFlash > 0 ? '#fff' : '#181026';
        ctx.beginPath();
        ctx.arc(0, 0, e.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffcf66';
        ctx.stroke();

        // Crown & Glowing Eyes
        ctx.fillStyle = '#ffcf66';
        ctx.beginPath();
        ctx.moveTo(-14, -18);
        ctx.lineTo(-9, -30);
        ctx.lineTo(0, -22);
        ctx.lineTo(9, -30);
        ctx.lineTo(14, -18);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, e.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Eyes facing player
        const ex = Math.cos(e.facing) * (e.radius * 0.42);
        const ey = Math.sin(e.facing) * (e.radius * 0.42);
        ctx.fillStyle = t.accent;
        ctx.beginPath();
        ctx.arc(ex - 3, ey - 2, 2.5, 0, Math.PI * 2);
        ctx.arc(ex + 3, ey - 2, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Shield arc for Eclipse Knight
      if (t.shieldFront && e.staggerTimer <= 0) {
        ctx.strokeStyle = '#ffcf66';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, 0, e.radius + 5, e.facing - 0.9, e.facing + 0.9);
        ctx.stroke();
      }

      // Windup glint warning (parry cue!)
      if (e.state === 'windup') {
        ctx.strokeStyle = '#ffde7d';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, e.radius + 7, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Stagger stars
      if (e.staggerTimer > 0) {
        ctx.fillStyle = '#ffe082';
        ctx.font = 'bold 12px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('✦ ОГЛУШЁН ✦', 0, -e.radius - 12);
      }

      ctx.restore();

      // Burn flame indicator
      if (e.burnTimer > 0) {
        this.drawGlow(ctx, 'amber', e.x, e.y, 24, 0.55);
      }

      // Mini HP bar above normal enemies
      if (!e.isBoss && e.hp < e.maxHp) {
        const bw = 34;
        const bx = e.x - bw / 2;
        const by = e.y - e.radius - 12;
        ctx.fillStyle = 'rgba(0,0,0,0.72)';
        ctx.fillRect(bx, by, bw, 5);
        ctx.fillStyle = '#e04858';
        ctx.fillRect(bx + 1, by + 1, (bw - 2) * (e.hp / e.maxHp), 3);
      }
    }

    _drawHazards(ctx, hazards) {
      for (const h of hazards) {
        const progress = 1 - Math.max(0, h.timer / h.maxTimer);
        ctx.save();
        if (h.kind === 'venom_pool') {
          ctx.fillStyle = 'rgba(55, 200, 95, 0.34)';
          ctx.strokeStyle = 'rgba(130, 255, 140, 0.7)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(h.x, h.y, h.radius, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        } else if (h.kind === 'void_rift') {
          this.drawGlow(ctx, 'violet', h.x, h.y, h.radius * 0.9, 0.7);
          ctx.strokeStyle = '#c48aff';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(h.x, h.y, h.radius * (1 - progress * 0.55), 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = 'rgba(20, 8, 42, 0.75)';
          ctx.beginPath();
          ctx.arc(h.x, h.y, 18 + progress * 14, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Expanding telegraph ring for Solaris Meteor & Enemy Blasts
          ctx.fillStyle = h.fromPlayer ? 'rgba(255, 223, 107, 0.18)' : 'rgba(255, 70, 95, 0.2)';
          ctx.strokeStyle = h.color || '#ff7070';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(h.x, h.y, h.radius, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(h.x, h.y, h.radius * progress, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    _drawProjectiles(ctx, projectiles) {
      for (const pr of projectiles) {
        const key = pr.fromPlayer ? (pr.spellId === 'ignis' ? 'amber' : pr.spellId === 'glacius' ? 'cyan' : pr.spellId === 'umbra' ? 'violet' : 'gold') : 'crimson';
        this.drawGlow(ctx, key, pr.x, pr.y, pr.radius * 3.1, 0.65);
        ctx.fillStyle = pr.color || '#ffe082';
        ctx.beginPath();
        ctx.arc(pr.x, pr.y, pr.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(pr.x, pr.y, pr.radius * 0.45, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    _drawEffects(ctx, effects) {
      for (const ef of effects) {
        const t = 1 - ef.life / ef.maxLife;
        ctx.save();
        ctx.globalAlpha = Math.max(0, ef.life / ef.maxLife);
        if (ef.kind === 'ring') {
          const r = A.Utils.lerp(ef.radius, ef.maxRadius, t);
          ctx.strokeStyle = ef.color;
          ctx.lineWidth = 4 * (1 - t) + 1;
          ctx.beginPath();
          ctx.arc(ef.x, ef.y, r, 0, Math.PI * 2);
          ctx.stroke();
        } else if (ef.kind === 'slash') {
          ctx.strokeStyle = ef.color;
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.arc(ef.x, ef.y, ef.radius, ef.angle - 0.9, ef.angle + 0.9);
          ctx.stroke();
        } else if (ef.kind === 'lightning' && ef.points && ef.points.length >= 2) {
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.moveTo(ef.points[0].x, ef.points[0].y);
          for (let i = 1; i < ef.points.length; i++) {
            const p0 = ef.points[i - 1];
            const p1 = ef.points[i];
            const midX = (p0.x + p1.x) / 2 + (Math.random() - 0.5) * 24;
            const midY = (p0.y + p1.y) / 2 + (Math.random() - 0.5) * 24;
            ctx.lineTo(midX, midY);
            ctx.lineTo(p1.x, p1.y);
          }
          ctx.stroke();
          ctx.strokeStyle = ef.color;
          ctx.lineWidth = 7;
          ctx.globalAlpha *= 0.45;
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    _drawParticles(ctx, particles) {
      for (const pt of particles) {
        const ratio = Math.max(0, pt.life / pt.maxLife);
        ctx.globalAlpha = ratio;
        ctx.fillStyle = pt.color;
        const r = pt.shrink ? pt.size * ratio : pt.size;
        ctx.fillRect(pt.x - r, pt.y - r, r * 2, r * 2);
      }
      ctx.globalAlpha = 1;
    }

    _drawFloatingTexts(ctx, texts) {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (const ft of texts) {
        ctx.globalAlpha = Math.min(1, (ft.life / ft.maxLife) * 1.4);
        ctx.font = `bold ${ft.size}px "Segoe UI", sans-serif`;
        ctx.fillStyle = '#000';
        ctx.fillText(ft.text, ft.x + 1, ft.y + 1);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, ft.x, ft.y);
      }
      ctx.globalAlpha = 1;
    }

    _drawAimReticle(ctx, game) {
      const mx = game.input.mouseWorldX;
      const my = game.input.mouseWorldY;
      if (!game.input.mouseActive) return;
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 224, 145, 0.72)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(mx, my, 9, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(mx - 14, my);
      ctx.lineTo(mx - 5, my);
      ctx.moveTo(mx + 5, my);
      ctx.lineTo(mx + 14, my);
      ctx.moveTo(mx, my - 14);
      ctx.lineTo(mx, my - 5);
      ctx.moveTo(mx, my + 5);
      ctx.lineTo(mx, my + 14);
      ctx.stroke();
      ctx.restore();
    }

    _drawAmbientMotes(ctx, w, h, theme) {
      const color =
        theme === 'forest'
          ? '#8cffc7'
          : theme === 'dark_forest'
          ? '#5de0b8'
          : theme === 'catacombs'
          ? '#6ae8b0'
          : theme === 'dungeon'
          ? '#ff9078'
          : theme === 'eclipse'
          ? '#c8a6ff'
          : '#ffd98a';
      ctx.fillStyle = color;
      for (const m of this.ambientMotes) {
        const y = ((m.y - this.time * m.speed) % 1 + 1) % 1;
        const x = (m.x + Math.sin(this.time * 0.7 + m.phase) * 0.018 + 1) % 1;
        ctx.globalAlpha = 0.14 + 0.18 * (0.5 + 0.5 * Math.sin(this.time * 2 + m.phase));
        ctx.beginPath();
        ctx.arc(x * w, y * h, m.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    _drawMinimap(game) {
      if (!this.miniCtx || !game.zone) return;
      const mctx = this.miniCtx;
      const mw = this.miniCanvas.width;
      const mh = this.miniCanvas.height;
      const md = game.zone.mapData;
      const visMask = A.World.getVisibilityMask(game.zone, game.state);
      const sx = mw / md.width;
      const sy = mh / md.height;

      mctx.fillStyle = '#090810';
      mctx.fillRect(0, 0, mw, mh);

      for (let ty = 0; ty < md.height; ty++) {
        for (let tx = 0; tx < md.width; tx++) {
          if (!visMask[ty * md.width + tx]) continue;
          const t = A.World.getEffectiveTile(game.zone, tx, ty, game.state);
          if (t === A.World.TILE.FLOOR || t === A.World.TILE.PATH) {
            mctx.fillStyle = t === A.World.TILE.PATH ? '#54466b' : '#2a243b';
            mctx.fillRect(tx * sx, ty * sy, sx + 0.4, sy + 0.4);
          } else if (t === A.World.TILE.GATE) {
            mctx.fillStyle = '#d9a44c';
            mctx.fillRect(tx * sx, ty * sy, sx + 0.5, sy + 0.5);
          } else if (t === A.World.TILE.FOG) {
            mctx.fillStyle = '#b77aff';
            mctx.fillRect(tx * sx, ty * sy, sx + 0.5, sy + 0.5);
          }
        }
      }

      // Brazier dot
      if (game.zone.brazier) {
        const b = game.zone.brazier;
        mctx.fillStyle = game.state.litBraziers[b.id] ? '#ffae42' : '#7a728a';
        mctx.fillRect(b.tx * sx - 2, b.ty * sy - 2, 5, 5);
      }

      // Portals
      mctx.fillStyle = '#6ec6ff';
      for (const pt of game.zone.portals) {
        if (!A.World.isSecretEntityVisible(pt, game.zone, game.state)) continue;
        mctx.fillRect(pt.tx * sx - 2, pt.ty * sy - 2, 4, 4);
      }

      // Boss dot
      for (const e of game.rt.enemies) {
        if (!e.dead && e.isBoss) {
          mctx.fillStyle = '#ff4d63';
          mctx.fillRect((e.x / A.World.TILE_SIZE) * sx - 3, (e.y / A.World.TILE_SIZE) * sy - 3, 6, 6);
        }
      }

      // Aether stain dot
      if (game.state.aetherStain && game.state.aetherStain.zoneId === game.zone.id) {
        const st = game.state.aetherStain;
        mctx.fillStyle = '#e49cff';
        mctx.fillRect((st.x / A.World.TILE_SIZE) * sx - 2, (st.y / A.World.TILE_SIZE) * sy - 2, 5, 5);
      }

      // Player dot
      const ptx = (game.player.x / A.World.TILE_SIZE) * sx;
      const pty = (game.player.y / A.World.TILE_SIZE) * sy;
      mctx.fillStyle = '#ffe891';
      mctx.beginPath();
      mctx.arc(ptx, pty, 3, 0, Math.PI * 2);
      mctx.fill();
    }
  }

  A.Renderer = new Renderer();
})(window);
