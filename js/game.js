/* ==========================================================================
   game.js — Main Game Controller, Fixed-Step Loop, Input (RU/EN safe via e.code),
   Zone Transitions, Interactions, Death/Aether Stain, and Autosave
   ========================================================================== */
(function (global) {
  'use strict';

  const A = (global.ARCANUM = global.ARCANUM || {});

  class GameController {
    constructor() {
      this.state = null;
      this.stats = null;
      this.zone = null;
      this.player = null;
      this.ui = A.UI;
      this.rt = this._emptyRuntime();
      this.input = {
        keys: {},
        mouseX: 0,
        mouseY: 0,
        mouseWorldX: 0,
        mouseWorldY: 0,
        mouseActive: false,
        lastMouseMove: 0,
        lastKeyMove: 0,
        lmbDown: false,
        rmbDown: false
      };
      this.running = false;
      this.lastFrameTime = 0;
      this.hudTick = 0;
      this.currentInteract = null;
      this._endingTimer = null;
    }

    _emptyRuntime() {
      return {
        camX: 0,
        camY: 0,
        enemies: [],
        projectiles: [],
        hazards: [],
        effects: [],
        particles: [],
        floatingTexts: [],
        bossActive: false,
        screenShake: 0,
        hitstop: 0,
        portalCooldown: 0,
        dead: false,
        deathTimer: 0
      };
    }

    init() {
      const canvas = document.getElementById('gameCanvas');
      const mini = document.getElementById('minimapCanvas');
      A.Renderer.init(canvas, mini);
      this.ui.init(this);
      this._resizeCanvas();
      global.addEventListener('resize', () => this._resizeCanvas());
      this._bindInputs(canvas);

      // Keep main animation loop alive
      this.lastFrameTime = performance.now();
      const loop = (now) => {
        global.requestAnimationFrame(loop);
        const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrameTime) / 1000));
        this.lastFrameTime = now;
        this.update(dt);
        if (this.running && this.zone && this.player) {
          A.Renderer.render(this, dt);
        }
      };
      global.requestAnimationFrame(loop);
    }

    clearInputs(resetMouse = false) {
      this.input.keys = {};
      this.input.lmbDown = false;
      this.input.rmbDown = false;
      if (resetMouse) {
        this.input.mouseActive = false;
        this.input.lastMouseMove = 0;
      }
      if (this.player) {
        this.player.blocking = false;
      }
    }

    returnToTitle() {
      clearTimeout(this._endingTimer);
      this._endingTimer = null;
      this.saveGame();
      this.running = false;
      this.clearInputs(true);
      this.ui.clearTransientUI();
      this.ui.closeAllModals();
      this.ui.showTitleScreen();
    }

    _resizeCanvas() {
      const canvas = document.getElementById('gameCanvas');
      if (!canvas) return;
      canvas.width = global.innerWidth;
      canvas.height = global.innerHeight;
    }

    // ------------------------------------------------------------------------
    // NEW GAME / SAVE / LOAD
    // ------------------------------------------------------------------------
    createNewState(orderId, difficultyId) {
      const order = A.Data.ORDERS[orderId] || A.Data.ORDERS.phoenix;
      const starterCards = Array.from(new Set([order.starterCard, 'card_ancient_tomes']));
      return {
        version: 2,
        orderId: order.id,
        difficultyId: A.Data.DIFFICULTIES[difficultyId] ? difficultyId : 'duelist',
        day: 1,
        currentEventId: 'evt_calm',
        currentZoneId: 'hub',
        lastBrazierZoneId: 'hub',
        resources: { aether: 20, gold: 25, knowledge: 15 },
        equipment: {
          wand: 'wand_walnut',
          robe: 'robe_novice',
          amulet: null,
          ring: null
        },
        inventory: ['wand_walnut', 'robe_novice'],
        consumables: {
          cons_mana_potion: 1,
          cons_phoenix_elixir: 0
        },
        treasures: {},
        extraFlaskShards: 0,
        expeditionActivity: 0,
        talkedMerchants: {},
        unlockedSpells: ['lumen', 'ignis', 'glacius', 'ventus'],
        equippedSpells: ['lumen', 'ignis', 'glacius', 'ventus'],
        activeSpellSlot: 0,
        ownedCards: [...starterCards],
        activeCards: [...starterCards],
        unlockedTechs: {},
        builtBuildings: {},
        purchasedUnique: {},
        litBraziers: { brazier_hub: true },
        revealedWalls: {},
        openedGates: {},
        pulledLevers: {},
        openedChests: {},
        readInscriptions: {},
        defeatedBosses: {},
        seals: {},
        aetherStain: null,
        elixirTimer: 0,
        victoryShown: false,
        stats: { kills: 0, parries: 0, deaths: 0 }
      };
    }

    startNewGame(orderId, difficultyId) {
      clearTimeout(this._endingTimer);
      this._endingTimer = null;
      this.state = this.createNewState(orderId, difficultyId);
      this.player = null;
      this.clearInputs(true);
      this.ui.clearTransientUI();
      this.recalcStats(true);
      this.ui.hideTitleScreen();
      this.ui.closeAllModals();
      this.running = true;
      this.enterZone('hub', null, null, true);
      this.saveGame();
      const ord = A.Data.ORDERS[this.state.orderId];
      this.ui.showBanner('АКАДЕМИЯ АРКАНУМ', `${ord.name} — День 1`, 'gold', 2400);
      this.notify('Добро пожаловать! Поговорите с торговцами, откройте Совет [C] или ступайте в крылья Замка.', 'gold');
    }

    continueSavedGame() {
      clearTimeout(this._endingTimer);
      this._endingTimer = null;
      const saved = A.Utils.loadFromStorage();
      if (!saved) {
        this.startNewGame(this.ui.selectedOrder, this.ui.selectedDifficulty);
        return;
      }
      // Merge defensively with defaults so missing keys never break old saves
      const base = this.createNewState(saved.orderId, saved.difficultyId);
      this.state = Object.assign(base, saved);
      this.state.resources = Object.assign(base.resources, saved.resources || {});
      this.state.equipment = Object.assign(base.equipment, saved.equipment || {});
      this.state.consumables = Object.assign(base.consumables, saved.consumables || {});
      this.state.treasures = Object.assign({}, saved.treasures || {});
      this.state.talkedMerchants = Object.assign({}, saved.talkedMerchants || {});
      this.state.stats = Object.assign(base.stats, saved.stats || {});
      this.player = null;
      this.clearInputs(true);
      this.ui.clearTransientUI();
      this.recalcStats(true);
      this.ui.hideTitleScreen();
      this.ui.closeAllModals();
      this.running = true;
      const targetZone = A.World.ZONES[this.state.currentZoneId] ? this.state.currentZoneId : 'hub';
      const br = A.World.ZONES[targetZone].brazier;
      const spawnTx = br ? br.tx : A.World.ZONES[targetZone].spawnTile.tx;
      const spawnTy = br ? br.ty + 1.4 : A.World.ZONES[targetZone].spawnTile.ty;
      this.enterZone(targetZone, spawnTx, spawnTy, true);
      this.notify(`Хроника продолжена — День ${this.state.day}!`, 'good');
    }

    saveGame() {
      if (!this.state) return false;
      return A.Utils.saveToStorage(this.state);
    }

    recalcStats(fullRestore = false) {
      const prevMaxHp = this.stats ? this.stats.maxHp : 110;
      const prevMaxMana = this.stats ? this.stats.maxMana : 100;
      const prevMaxFlasks = this.stats ? this.stats.maxFlasks : 3;
      this.stats = A.Civ.computePlayerStats(this.state);
      if (this.player) {
        if (fullRestore) {
          this.player.hp = this.stats.maxHp;
          this.player.mana = this.stats.maxMana;
          this.player.stamina = this.stats.maxStamina;
          this.player.flasks = this.stats.maxFlasks;
        } else {
          if (this.stats.maxHp > prevMaxHp) this.player.hp += this.stats.maxHp - prevMaxHp;
          if (this.stats.maxMana > prevMaxMana) this.player.mana += this.stats.maxMana - prevMaxMana;
          if (this.stats.maxFlasks > prevMaxFlasks) this.player.flasks += this.stats.maxFlasks - prevMaxFlasks;
          this.player.hp = Math.min(this.player.hp, this.stats.maxHp);
          this.player.mana = Math.min(this.player.mana, this.stats.maxMana);
          this.player.stamina = Math.min(this.player.stamina, this.stats.maxStamina);
          this.player.flasks = Math.min(this.player.flasks, this.stats.maxFlasks);
        }
      }
    }

    // ------------------------------------------------------------------------
    // ZONE LOADING & ENEMY SPAWNING
    // ------------------------------------------------------------------------
    enterZone(zoneId, spawnTx = null, spawnTy = null, preserveVitals = false) {
      const z = A.World.ZONES[zoneId];
      if (!z) return;
      this.zone = z;
      this.state.currentZoneId = zoneId;
      this.rt = this._emptyRuntime();
      this.rt.portalCooldown = 0.65;

      const stx = spawnTx !== null ? spawnTx : z.spawnTile.tx;
      const sty = spawnTy !== null ? spawnTy : z.spawnTile.ty;
      const pos = A.World.tileCenter(stx, sty);

      if (!this.player) {
        this.player = A.Entities.createPlayer(pos.x, pos.y, this.stats);
      } else {
        this.player.x = pos.x;
        this.player.y = pos.y;
        this.player.rolling = false;
        this.player.blocking = false;
        this.player.afterimages = [];
        if (!preserveVitals) {
          // Keep current HP/Mana across normal room transitions!
        }
      }

      this.rt.camX = this.player.x;
      this.rt.camY = this.player.y;

      this._spawnZoneEnemies();
      this.ui.showZoneBanner(z.name, z.subtitle);
      this.ui.updateHUD(this);
      this.saveGame();
    }

    _spawnZoneEnemies() {
      const diff = A.Data.DIFFICULTIES[this.state.difficultyId] || A.Data.DIFFICULTIES.duelist;
      this.rt.enemies = [];
      for (const sp of this.zone.enemySpawns || []) {
        this.rt.enemies.push(A.Entities.createEnemy(sp, diff));
      }
      if (this.zone.bossSpawn && !this.state.defeatedBosses[this.zone.bossSpawn.type]) {
        this.rt.enemies.push(A.Entities.createEnemy(this.zone.bossSpawn, diff));
      }
    }

    // ------------------------------------------------------------------------
    // INPUT BINDING (e.code — works identically on Russian & English layouts!)
    // ------------------------------------------------------------------------
    _bindInputs(canvas) {
      global.addEventListener('keydown', (e) => {
        if (!this.running) return;
        A.Audio.init();

        // Escape closes any open modal or opens Pause
        if (e.code === 'Escape') {
          e.preventDefault();
          if (this.ui.hasOpenModal()) {
            this.ui.closeAllModals();
          } else {
            this.ui.openPause();
          }
          return;
        }

        // Prevent Tab from shifting browser focus
        if (e.code === 'Tab') {
          e.preventDefault();
          if (this.ui.el.inventoryModal.classList.contains('hidden')) {
            this.ui.openInventory('gear');
          } else {
            this.ui.closeModal('inventoryModal');
          }
          return;
        }

        // Modal toggle hotkeys
        if (e.code === 'KeyI') {
          if (this.ui.el.inventoryModal.classList.contains('hidden')) this.ui.openInventory('gear');
          else this.ui.closeModal('inventoryModal');
          return;
        }
        if (e.code === 'KeyC' || e.code === 'KeyT') {
          if (this.ui.el.councilModal.classList.contains('hidden')) this.ui.openCouncil('overview');
          else this.ui.closeModal('councilModal');
          return;
        }
        if (e.code === 'KeyM') {
          if (this.ui.el.mapModal.classList.contains('hidden')) this.ui.openWorldMap();
          else this.ui.closeModal('mapModal');
          return;
        }

        // Ignore gameplay inputs when a modal is open
        if (this.ui.hasOpenModal()) return;

        if (e.code === 'Space') e.preventDefault();

        const wasDown = !!this.input.keys[e.code];
        this.input.keys[e.code] = true;

        if (!wasDown) {
          if (e.code === 'Digit1') this.selectSpellSlot(0);
          else if (e.code === 'Digit2') this.selectSpellSlot(1);
          else if (e.code === 'Digit3') this.selectSpellSlot(2);
          else if (e.code === 'Digit4') this.selectSpellSlot(3);
          else if (e.code === 'Space' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') this.triggerRoll();
          else if (e.code === 'KeyQ') this.startBlockOrParry();
          else if (e.code === 'KeyF' || e.code === 'KeyR') this.useFlask();
          else if (e.code === 'KeyG') this.useManaPotion();
          else if (e.code === 'KeyE') this.triggerInteract();
          else if (e.code === 'Enter') {
            e.preventDefault();
            this.tryCastActiveSpell('enter');
          }
        }
      });

      global.addEventListener('keyup', (e) => {
        this.input.keys[e.code] = false;
        if (e.code === 'KeyQ' && this.player && !this.input.rmbDown) {
          this.player.blocking = false;
        }
      });

      global.addEventListener('blur', () => {
        this.input.keys = {};
        this.input.lmbDown = false;
        this.input.rmbDown = false;
        if (this.player) this.player.blocking = false;
      });

      canvas.addEventListener('mousemove', (e) => {
        const rect = canvas.getBoundingClientRect();
        this.input.mouseX = e.clientX - rect.left;
        this.input.mouseY = e.clientY - rect.top;
        this.input.mouseActive = true;
        this.input.lastMouseMove = performance.now();
      });

      canvas.addEventListener('mousedown', (e) => {
        if (!this.running || this.ui.hasOpenModal()) return;
        A.Audio.init();
        if (e.button === 0) {
          this.input.lmbDown = true;
          this.tryCastActiveSpell('mouse');
        } else if (e.button === 2) {
          this.input.rmbDown = true;
          this.startBlockOrParry();
        }
      });

      global.addEventListener('mouseup', (e) => {
        if (e.button === 0) this.input.lmbDown = false;
        if (e.button === 2) {
          this.input.rmbDown = false;
          if (this.player && !this.input.keys.KeyQ) this.player.blocking = false;
        }
      });

      canvas.addEventListener('contextmenu', (e) => e.preventDefault());

      canvas.addEventListener('wheel', (e) => {
        if (!this.running || this.ui.hasOpenModal()) return;
        const dir = e.deltaY > 0 ? 1 : -1;
        const next = (this.state.activeSpellSlot + dir + 4) % 4;
        this.selectSpellSlot(next);
      });
    }

    // ------------------------------------------------------------------------
    // PLAYER ACTIONS
    // ------------------------------------------------------------------------
    selectSpellSlot(idx) {
      if (!this.state) return;
      this.state.activeSpellSlot = A.Utils.clamp(idx, 0, 3);
      A.Audio.playUiClick();
      this.ui.updateHUD(this);
    }

    getAimInfo(source) {
      const p = this.player;
      const now = performance.now();
      const useMouse =
        this.input.mouseActive &&
        (source === 'mouse' || (this.input.lastMouseMove >= this.input.lastKeyMove && now - this.input.lastMouseMove < 2500));
      if (useMouse) {
        const ang = A.Utils.angleBetween(p.x, p.y, this.input.mouseWorldX, this.input.mouseWorldY);
        return { angle: ang, tx: this.input.mouseWorldX, ty: this.input.mouseWorldY };
      }
      // Keyboard-only Enter aim with gentle cone aim-assist toward nearest foe in front!
      let ang = p.facing;
      let bestTarget = null;
      let bestScore = Infinity;
      for (const e of this.rt.enemies) {
        if (e.dead || (e.isBoss && !this.rt.bossActive)) continue;
        const d = A.Utils.dist(p.x, p.y, e.x, e.y);
        if (d > 480) continue;
        const ea = A.Utils.angleBetween(p.x, p.y, e.x, e.y);
        const diff = Math.abs(A.Utils.normalizeAngle(ea - p.facing));
        if (diff < 0.42 && d < bestScore) {
          bestScore = d;
          bestTarget = e;
        }
      }
      if (bestTarget) {
        ang = A.Utils.angleBetween(p.x, p.y, bestTarget.x, bestTarget.y);
        return { angle: ang, tx: bestTarget.x, ty: bestTarget.y };
      }
      return { angle: ang, tx: p.x + Math.cos(ang) * 260, ty: p.y + Math.sin(ang) * 260 };
    }

    tryCastActiveSpell(source = 'mouse') {
      if (!this.player || this.rt.dead || this.ui.hasOpenModal()) return false;
      const aim = this.getAimInfo(source);
      return A.Entities.castPlayerSpell(this, this.state.activeSpellSlot, aim.angle, aim.tx, aim.ty);
    }

    triggerRoll() {
      const p = this.player;
      if (!p || p.rolling || p.rollCooldown > 0 || this.rt.dead) return;
      const cost = 24 * this.stats.rollStaminaMult;
      if (p.stamina < cost) {
        A.Entities.addFloatingText(this.rt, p.x, p.y - 20, 'Нет выносливости!', '#9ee6c0', 11);
        return;
      }
      p.stamina -= cost;
      p.rolling = true;
      p.blocking = false;
      p.rollTimer = p.rollDuration;
      p.rollCooldown = 0.46;
      p.invulnTimer = Math.max(p.invulnTimer, this.stats.rollIFrames);

      const mv = this._getMoveVector();
      if (mv.x !== 0 || mv.y !== 0) {
        p.rollDirX = mv.x;
        p.rollDirY = mv.y;
      } else {
        p.rollDirX = Math.cos(p.facing);
        p.rollDirY = Math.sin(p.facing);
      }
      A.Audio.playRoll();
    }

    startBlockOrParry() {
      const p = this.player;
      if (!p || p.rolling || this.rt.dead) return;
      if (p.stamina < 8) return;
      p.blocking = true;
      if (p.parryCooldown <= 0) {
        p.parryTimer = this.stats.parryWindow;
        p.parryCooldown = 0.55;
        A.Audio.playShieldRaise();
      }
    }

    useFlask() {
      const p = this.player;
      if (!p || this.rt.dead) return;
      if (p.flasks <= 0) {
        A.Entities.addFloatingText(this.rt, p.x, p.y - 18, 'Фляга пуста!', '#ff9aa3', 12);
        return;
      }
      if (p.hp >= this.stats.maxHp) {
        this.notify('Здоровье уже на максимуме.', 'gold');
        return;
      }
      p.flasks -= 1;
      const heal = Math.round(this.stats.flaskHeal);
      p.hp = Math.min(this.stats.maxHp, p.hp + heal);
      A.Audio.playHeal();
      A.Entities.burstParticles(this.rt, p.x, p.y, '#69f0ae', 16, 130, 4, 0.5);
      A.Entities.addFloatingText(this.rt, p.x, p.y - 20, `+${heal} HP`, '#69f0ae', 15);
      this.ui.updateHUD(this);
    }

    useManaPotion() {
      const p = this.player;
      if (!p || this.rt.dead) return;
      const count = this.state.consumables.cons_mana_potion || 0;
      if (count <= 0) {
        A.Entities.addFloatingText(this.rt, p.x, p.y - 18, 'Нет зелий маны!', '#8cbaff', 12);
        return;
      }
      if (p.mana >= this.stats.maxMana - 0.5) {
        this.notify('Мана уже на максимуме.', 'gold');
        return;
      }
      this.state.consumables.cons_mana_potion = count - 1;
      p.mana = Math.min(this.stats.maxMana, p.mana + 60);
      A.Audio.playHeal();
      A.Entities.burstParticles(this.rt, p.x, p.y, '#6eb8ff', 14, 120, 4, 0.45);
      A.Entities.addFloatingText(this.rt, p.x, p.y - 20, '+60 Маны', '#7cc0ff', 14);
      this.saveGame();
      this.ui.updateHUD(this);
    }

    usePhoenixElixir() {
      const count = this.state.consumables.cons_phoenix_elixir || 0;
      if (count <= 0) return;
      this.state.consumables.cons_phoenix_elixir = count - 1;
      this.state.elixirTimer = 25;
      this.recalcStats(false);
      A.Audio.playBrazier();
      A.Entities.burstParticles(this.rt, this.player.x, this.player.y, '#ffaa4d', 20, 150, 5, 0.55);
      this.notify('Эликсир Феникса активен (25с): +25% урон и +4 HP/сек!', 'good');
      this.saveGame();
    }

    // ------------------------------------------------------------------------
    // MAIN FIXED-STEP UPDATE LOOP
    // ------------------------------------------------------------------------
    update(dt) {
      if (!this.running || !this.zone || !this.player) return;

      // Pause world simulation while modal is open
      if (this.ui.hasOpenModal()) return;

      if (this.rt.screenShake > 0) {
        this.rt.screenShake = Math.max(0, this.rt.screenShake - dt * 28);
      }

      if (this.rt.hitstop > 0) {
        this.rt.hitstop -= dt;
        return;
      }

      if (this.rt.dead) {
        this.rt.deathTimer -= dt;
        A.Entities.updateParticlesAndEffects(this.rt, dt);
        if (this.rt.deathTimer <= 0) {
          this._respawnAfterDeath();
        }
        return;
      }

      if (this.rt.portalCooldown > 0) this.rt.portalCooldown -= dt;

      // Elixir timer
      if (this.state.elixirTimer > 0) {
        this.state.elixirTimer -= dt;
        if (this.state.elixirTimer <= 0) {
          this.state.elixirTimer = 0;
          this.recalcStats(false);
        }
      }

      this._updatePlayer(dt);
      A.Entities.updateProjectiles(this, dt);
      A.Entities.updateHazards(this, dt);
      A.Entities.updateEnemies(this, dt);
      A.Entities.updateParticlesAndEffects(this.rt, dt);

      // Update camera smoothly
      const canvas = document.getElementById('gameCanvas');
      this.rt.camX = A.Utils.lerp(this.rt.camX, this.player.x, Math.min(1, dt * 8.5));
      this.rt.camY = A.Utils.lerp(this.rt.camY, this.player.y, Math.min(1, dt * 8.5));
      this.input.mouseWorldX = this.rt.camX - canvas.width / 2 + this.input.mouseX;
      this.input.mouseWorldY = this.rt.camY - canvas.height / 2 + this.input.mouseY;

      this._checkBossArenaEntry();
      this._checkAutoPickupsAndPortals();
      this._refreshNearbyInteractable();

      this.hudTick += dt;
      if (this.hudTick >= 0.06) {
        this.hudTick = 0;
        this.ui.updateHUD(this);
      }
    }

    _getMoveVector() {
      let mx = 0;
      let my = 0;
      const k = this.input.keys;
      if (k.KeyW || k.ArrowUp) my -= 1;
      if (k.KeyS || k.ArrowDown) my += 1;
      if (k.KeyA || k.ArrowLeft) mx -= 1;
      if (k.KeyD || k.ArrowRight) mx += 1;
      const len = Math.hypot(mx, my);
      if (len > 0) {
        mx /= len;
        my /= len;
      }
      return { x: mx, y: my };
    }

    _updatePlayer(dt) {
      const p = this.player;
      const st = this.stats;

      // Timers
      if (p.invulnTimer > 0) p.invulnTimer -= dt;
      if (p.rollCooldown > 0) p.rollCooldown -= dt;
      if (p.parryTimer > 0) p.parryTimer -= dt;
      if (p.parryCooldown > 0) p.parryCooldown -= dt;
      if (p.castAnimTimer > 0) p.castAnimTimer -= dt;
      if (p.hurtFlash > 0) p.hurtFlash -= dt;
      for (let i = 0; i < 4; i++) {
        if (p.castCooldowns[i] > 0) p.castCooldowns[i] = Math.max(0, p.castCooldowns[i] - dt);
      }

      // Afterimages decay
      for (let i = p.afterimages.length - 1; i >= 0; i--) {
        p.afterimages[i].life -= dt;
        if (p.afterimages[i].life <= 0) p.afterimages.splice(i, 1);
      }

      // Passive Regeneration
      if (st.hpRegen > 0 && p.hp < st.maxHp) {
        p.hp = Math.min(st.maxHp, p.hp + st.hpRegen * dt);
      }
      p.mana = Math.min(st.maxMana, p.mana + st.manaRegen * dt);
      if (!p.rolling && !p.blocking) {
        p.stamina = Math.min(st.maxStamina, p.stamina + st.staminaRegen * dt);
      } else if (p.blocking) {
        p.stamina = Math.max(0, p.stamina - 6 * dt);
        if (p.stamina <= 0) p.blocking = false;
      }

      // Movement or Dodge Roll
      if (p.rolling) {
        p.rollTimer -= dt;
        const rollSpeed = st.moveSpeed * 2.15;
        const moved = A.World.moveWithCollision(
          this.zone,
          this.state,
          p.x,
          p.y,
          p.rollDirX * rollSpeed * dt,
          p.rollDirY * rollSpeed * dt,
          p.radius,
          this.rt.bossActive
        );
        p.x = moved.x;
        p.y = moved.y;
        // Rolling into an illusory wall reveals it (Dark Souls / Platform 9 3/4 homage!)
        if (moved.hit && moved.hit.tile === A.World.TILE.ILLUSORY) {
          this.revealIllusoryWallAt(moved.hit.tx, moved.hit.ty);
        }
        p.afterimages.push({ x: p.x, y: p.y, life: 0.18 });
        if (p.rollTimer <= 0) p.rolling = false;
      } else {
        const mv = this._getMoveVector();
        const spd = st.moveSpeed * (p.blocking ? 0.55 : 1);
        if (mv.x !== 0 || mv.y !== 0) {
          this.input.lastKeyMove = performance.now();
          const moved = A.World.moveWithCollision(
            this.zone,
            this.state,
            p.x,
            p.y,
            mv.x * spd * dt,
            mv.y * spd * dt,
            p.radius,
            this.rt.bossActive
          );
          p.x = moved.x;
          p.y = moved.y;
          p.walkCycle += dt;
          if (!this.input.mouseActive || this.input.lastKeyMove > this.input.lastMouseMove || performance.now() - this.input.lastMouseMove >= 2500) {
            p.facing = Math.atan2(mv.y, mv.x);
          }
        }
        if (this.input.mouseActive && this.input.lastMouseMove >= this.input.lastKeyMove && performance.now() - this.input.lastMouseMove < 2500) {
          p.facing = A.Utils.angleBetween(p.x, p.y, this.input.mouseWorldX, this.input.mouseWorldY);
        }
      }

      // Hold-to-cast support for LMB or Enter
      if (this.input.lmbDown) {
        this.tryCastActiveSpell('mouse');
      } else if (this.input.keys.Enter) {
        this.tryCastActiveSpell('enter');
      }
    }

    // ------------------------------------------------------------------------
    // SECRETS, BOSS ARENA, PORTALS & INTERACTIONS
    // ------------------------------------------------------------------------
    revealIllusoryWallAt(tx, ty) {
      const wall = A.World.findIllusoryWallAt(this.zone, tx, ty);
      if (!wall || this.state.revealedWalls[wall.id]) return false;
      this.state.revealedWalls[wall.id] = true;
      this.state.expeditionActivity = (this.state.expeditionActivity || 0) + 2;
      const bonusKnowledge = Math.round(25 * this.stats.knowledgeMult);
      this.state.resources.knowledge += bonusKnowledge;
      A.Audio.playSecret();
      for (const t of wall.tiles) {
        const pos = A.World.tileCenter(t.tx, t.ty);
        A.Entities.burstParticles(this.rt, pos.x, pos.y, '#d6a3ff', 18, 170, 5, 0.65);
      }
      this.ui.showBanner('ТАЙНАЯ КОМНАТА ОТКРЫТА', wall.secretName, 'gold', 2600);
      this.notify(`Иллюзия рассеялась! +${bonusKnowledge} Знаний`, 'secret');
      this.saveGame();
      return true;
    }

    checkIllusoryWallsInRadius(x, y, radius) {
      for (const wall of this.zone.illusoryWalls || []) {
        if (this.state.revealedWalls[wall.id]) continue;
        for (const t of wall.tiles) {
          const pos = A.World.tileCenter(t.tx, t.ty);
          if (A.Utils.dist(x, y, pos.x, pos.y) <= radius + A.World.TILE_SIZE * 0.5) {
            this.revealIllusoryWallAt(t.tx, t.ty);
            break;
          }
        }
      }
    }

    _checkBossArenaEntry() {
      if (this.rt.bossActive || !this.zone.bossArena || !this.zone.bossSpawn) return;
      const boss = this.rt.enemies.find((e) => e.isBoss && !e.dead);
      if (!boss) return;
      const ar = this.zone.bossArena;
      const pt = A.World.worldToTile(this.player.x, this.player.y);
      if (pt.tx >= ar.x1 && pt.tx <= ar.x2 && pt.ty >= ar.y1 && pt.ty <= ar.y2) {
        // Wait until player's entire collision circle has cleared the Fog Gate so sealing never traps them!
        if (A.World.isCircleOverlappingTileType(this.zone, this.state, this.player.x, this.player.y, this.player.radius + 3, A.World.TILE.FOG)) {
          return;
        }
        this.rt.bossActive = true;
        boss.aggro = true;
        A.Audio.playBrazier();
        this.ui.showBanner(boss.name, boss.subtitle, 'gold', 2400);
      }
    }

    _checkAutoPickupsAndPortals() {
      const p = this.player;

      // Reclaim Aether Stain automatically on touch!
      const stain = this.state.aetherStain;
      if (stain && stain.zoneId === this.zone.id && A.Utils.dist(p.x, p.y, stain.x, stain.y) <= 34) {
        this.state.resources.aether += stain.amount;
        A.Audio.playSecret();
        A.Entities.burstParticles(this.rt, stain.x, stain.y, '#ffd980', 22, 160, 5, 0.55);
        this.notify(`Пятно Эфира возвращено! +${stain.amount} Эфира`, 'good');
        this.state.aetherStain = null;
        this.saveGame();
      }

      // Seamless zone portals (if not locked in boss fight)
      if (!this.rt.bossActive && this.rt.portalCooldown <= 0) {
        for (const pt of this.zone.portals || []) {
          if (!A.World.isSecretEntityVisible(pt, this.zone, this.state)) continue;
          const pos = A.World.tileCenter(pt.tx, pt.ty);
          if (A.Utils.dist(p.x, p.y, pos.x, pos.y) <= (pt.radius || 32)) {
            if (pt.requiresBossDefeated && !this.state.defeatedBosses[pt.requiresBossDefeated]) {
              const bossData = A.Data.ENEMIES[pt.requiresBossDefeated];
              const bName = bossData ? bossData.name : 'Стража этажа';
              this.notify(`Проход запечатан! Сначала повергните: ${bName}.`, 'danger');
              this.rt.portalCooldown = 1.4;
              return;
            }
            A.Audio.playUiClick();
            this.enterZone(pt.targetZone, pt.targetTx, pt.targetTy, true);
            return;
          }
        }
      }
    }

    _refreshNearbyInteractable() {
      const p = this.player;
      let best = null;
      let bestD = 76;

      const consider = (x, y, label, action) => {
        const d = A.Utils.dist(p.x, p.y, x, y);
        if (d < bestD) {
          bestD = d;
          best = { label, action };
        }
      };

      // Brazier
      if (this.zone.brazier) {
        const br = this.zone.brazier;
        const pos = A.World.tileCenter(br.tx, br.ty);
        const lit = !!this.state.litBraziers[br.id];
        consider(pos.x, pos.y, lit ? `Отдохнуть у «${br.name}» и открыть Совет` : `Зажечь «${br.name}»`, () => this._interactBrazier(br));
      }

      // Merchants
      for (const mRef of this.zone.merchants || []) {
        const m = A.Data.MERCHANTS[mRef.id];
        if (m.secret && !A.World.isTileVisible(this.zone, this.state, mRef.tx, mRef.ty)) continue;
        const pos = A.World.tileCenter(mRef.tx, mRef.ty);
        consider(pos.x, pos.y, `Торговать: ${m.name}`, () => this.ui.openMerchant(mRef.id));
      }

      // Chests
      for (const ch of this.zone.chests || []) {
        if (this.state.openedChests[ch.id]) continue;
        if (!A.World.isSecretEntityVisible(ch, this.zone, this.state)) continue;
        const pos = A.World.tileCenter(ch.tx, ch.ty);
        consider(pos.x, pos.y, ch.secretWallId || ch.secret ? 'Открыть Тайный Сундук' : 'Открыть Сундук', () => this._openChest(ch));
      }

      // Levers
      for (const lv of this.zone.levers || []) {
        if (this.state.pulledLevers[lv.id]) continue;
        const pos = A.World.tileCenter(lv.tx, lv.ty);
        consider(pos.x, pos.y, `Дёрнуть: ${lv.label}`, () => this._pullLever(lv));
      }

      // Locked Gates
      for (const gate of this.zone.gates || []) {
        if (this.state.openedGates[gate.id]) continue;
        for (const t of gate.tiles) {
          const pos = A.World.tileCenter(t.tx, t.ty);
          consider(pos.x, pos.y, `Осмотреть: ${gate.label}`, () => this._interactGate(gate));
        }
      }

      // Inscriptions / Lore & Easter Eggs
      for (const ins of this.zone.inscriptions || []) {
        if (!A.World.isSecretEntityVisible(ins, this.zone, this.state)) continue;
        const pos = A.World.tileCenter(ins.tx, ins.ty);
        consider(pos.x, pos.y, `Прочесть: ${ins.title}`, () => this._readInscription(ins));
      }

      // NOTE: Illusory walls intentionally do NOT show an [E] prompt — players must discover them via spells, Ventus, or dodge-rolling!

      this.currentInteract = best;
      this.ui.setInteractPrompt(best ? best.label : null);
    }

    triggerInteract() {
      if (this.currentInteract && typeof this.currentInteract.action === 'function') {
        this.currentInteract.action();
      }
    }

    _interactBrazier(br) {
      const wasLit = !!this.state.litBraziers[br.id];
      this.state.litBraziers[br.id] = true;
      this.state.lastBrazierZoneId = this.zone.id;
      this.player.hp = this.stats.maxHp;
      this.player.mana = this.stats.maxMana;
      this.player.stamina = this.stats.maxStamina;
      this.player.flasks = this.stats.maxFlasks;
      A.Audio.playBrazier();
      const pos = A.World.tileCenter(br.tx, br.ty);
      A.Entities.burstParticles(this.rt, pos.x, pos.y, '#ffd275', 24, 150, 5, 0.7);
      if (!wasLit) {
        const know = Math.round(14 * this.stats.knowledgeMult);
        this.state.resources.knowledge += know;
        this.state.expeditionActivity = (this.state.expeditionActivity || 0) + 2;
        this.saveGame();
        this.ui.updateHUD(this);
        this.ui.showBanner('ЖАРОВНЯ ЗАЖЖЕНА', `${br.name} (+${know} Знаний)`, 'gold', 2400);
      } else {
        this.saveGame();
        this.ui.updateHUD(this);
        this.notify('Вы восстановили силы и Фляги у Жаровни.', 'good');
        this.ui.openCouncil('overview');
      }
    }

    _openChest(ch) {
      this.state.openedChests[ch.id] = true;
      this.state.expeditionActivity = (this.state.expeditionActivity || 0) + 2;
      const g = Math.round((ch.gold || 0) * this.stats.lootMult);
      const ae = Math.round((ch.aether || 0) * this.stats.lootMult);
      const kn = Math.round((ch.knowledge || 0) * this.stats.knowledgeMult);
      this.state.resources.gold += g;
      this.state.resources.aether += ae;
      this.state.resources.knowledge += kn;

      const got = [];
      if (g) got.push(`+${g} Золота`);
      if (ae) got.push(`+${ae} Эфира`);
      if (kn) got.push(`+${kn} Знаний`);

      for (const tid of ch.treasures || []) {
        const tr = A.Data.ITEMS[tid];
        if (!tr) continue;
        this.state.treasures[tid] = (this.state.treasures[tid] || 0) + 1;
        got.push(`${tr.icon} ${tr.name}`);
      }

      for (const itemId of ch.items || []) {
        const it = A.Data.ITEMS[itemId];
        if (!it) continue;
        if (it.slot === 'consumable') {
          this.state.consumables[itemId] = (this.state.consumables[itemId] || 0) + 1;
        } else if (it.slot === 'treasure') {
          this.state.treasures[itemId] = (this.state.treasures[itemId] || 0) + 1;
        } else if (!this.state.inventory.includes(itemId)) {
          this.state.inventory.push(itemId);
          if (['wand', 'robe', 'amulet', 'ring'].includes(it.slot) && !this.state.equipment[it.slot]) {
            this.state.equipment[it.slot] = itemId;
          }
        }
        got.push(it.name);
      }

      if (ch.card) {
        if (!this.state.ownedCards.includes(ch.card)) {
          this.state.ownedCards.push(ch.card);
          got.push(`Указ «${A.Data.CARDS[ch.card].name}»`);
        } else {
          this.state.resources.knowledge += 25;
          got.push('+25 Знаний (дубликат указа)');
        }
      }

      this.recalcStats(false);
      A.Audio.playChest();
      const pos = A.World.tileCenter(ch.tx, ch.ty);
      A.Entities.burstParticles(this.rt, pos.x, pos.y, '#ffd980', 22, 160, 5, 0.6);
      this.notify(`${ch.note || 'Сундук открыт!'} (${got.join(', ')})`, ch.secretWallId || ch.secret ? 'secret' : 'gold');
      this.saveGame();
      this.ui.updateHUD(this);
    }

    _pullLever(lv) {
      this.state.pulledLevers[lv.id] = true;
      if (lv.opensGate) {
        this.state.openedGates[lv.opensGate] = true;
      }
      A.Audio.playLever();
      this.notify(`Рычаг сработал! Короткий путь открыт навсегда.`, 'good');
      this.saveGame();
    }

    _interactGate(gate) {
      if (gate.requiresKey) {
        if (this.state.inventory.includes(gate.requiresKey)) {
          this.state.openedGates[gate.id] = true;
          A.Audio.playLever();
          this.notify(`Врата отперты ключом «${A.Data.ITEMS[gate.requiresKey].name}»!`, 'good');
          this.saveGame();
        } else {
          const kName = A.Data.ITEMS[gate.requiresKey] ? A.Data.ITEMS[gate.requiresKey].name : gate.requiresKey;
          this.notify(`Заперто! Требуется: ${kName} (ищите у торговцев).`, 'danger');
        }
        return;
      }

      if (gate.requiresSeals) {
        const missing = gate.requiresSeals.filter((sid) => !this.state.seals[sid]);
        if (missing.length === 0) {
          this.state.openedGates[gate.id] = true;
          A.Audio.playBossVictory();
          this.ui.showBanner('ВРАТА ЗАТМЕНИЯ ОТКРЫТЫ', 'Три Великие Печати отворили восхождение на Башню Затмения', 'gold', 2800);
          this.saveGame();
        } else {
          const names = {
            sealLibrary: 'Печать Знания (Библиотека, Этаж II)',
            sealForest: 'Печать Природы (Глубокий Тёмный Лес)',
            sealCatacombs: 'Печать Глубин (Глубинное Подземелье, Ярус II)'
          };
          this.notify(`Врата запечатаны! Не хватает: ${missing.map((m) => names[m]).join(', ')}`, 'danger');
        }
        return;
      }

      if (gate.requiresLever) {
        this.notify('Эта решётка открывается рычагом с обратной стороны (короткий путь).', 'gold');
      }
    }

    _readInscription(ins) {
      const first = !this.state.readInscriptions[ins.id];
      this.state.readInscriptions[ins.id] = true;
      A.Audio.playUiClick();
      if (first && ins.knowledge) {
        const kn = Math.round(ins.knowledge * this.stats.knowledgeMult);
        this.state.resources.knowledge += kn;
        this.notify(`Запись внесена в Летопись (+${kn} Знаний)`, 'secret');
        this.saveGame();
      }
      this.ui.openLore(ins.title, ins.text, ins.quote || '');
    }

    // ------------------------------------------------------------------------
    // COMBAT OUTCOMES: KILL & DEATH
    // ------------------------------------------------------------------------
    onEnemyKilled(enemy) {
      const t = enemy.tmpl;
      const aetherGain = Math.round(t.aether * this.stats.lootMult);
      const goldGain = Math.round(t.gold * this.stats.lootMult);
      const knowGain = Math.round(t.knowledge * this.stats.knowledgeMult);

      this.state.resources.aether += aetherGain;
      this.state.resources.gold += goldGain;
      this.state.resources.knowledge += knowGain;
      this.state.stats.kills = (this.state.stats.kills || 0) + 1;
      this.state.expeditionActivity = (this.state.expeditionActivity || 0) + (enemy.isBoss ? 5 : 1);

      if (this.stats.healOnKill > 0) {
        this.player.hp = Math.min(this.stats.maxHp, this.player.hp + this.stats.healOnKill);
      }

      A.Entities.burstParticles(this.rt, enemy.x, enemy.y, t.accent, enemy.isBoss ? 38 : 16, enemy.isBoss ? 240 : 150, enemy.isBoss ? 6 : 4, 0.6);

      if (enemy.isBoss) {
        this.rt.bossActive = false;
        this.rt.projectiles = this.rt.projectiles.filter((pr) => pr.fromPlayer);
        this.rt.hazards = this.rt.hazards.filter((h) => h.fromPlayer);
        this.state.defeatedBosses[enemy.type] = true;
        if (t.sealId) this.state.seals[t.sealId] = true;

        const extras = [];
        if (t.treasureDrop && A.Data.ITEMS[t.treasureDrop]) {
          this.state.treasures[t.treasureDrop] = (this.state.treasures[t.treasureDrop] || 0) + 1;
          extras.push(`${A.Data.ITEMS[t.treasureDrop].icon} ${A.Data.ITEMS[t.treasureDrop].name}`);
        }
        if (t.rewardItem && !this.state.inventory.includes(t.rewardItem)) {
          this.state.inventory.push(t.rewardItem);
          const it = A.Data.ITEMS[t.rewardItem];
          if (it && ['wand', 'robe', 'amulet', 'ring'].includes(it.slot) && !this.state.equipment[it.slot]) {
            this.state.equipment[it.slot] = it.id;
          }
          if (it) extras.push(it.name);
        }
        if (t.rewardCard) {
          if (!this.state.ownedCards.includes(t.rewardCard)) {
            this.state.ownedCards.push(t.rewardCard);
            extras.push(`Указ «${A.Data.CARDS[t.rewardCard].name}»`);
          } else {
            this.state.resources.knowledge += 35;
            extras.push('+35 Знаний');
          }
        }

        this.recalcStats(false);
        A.Audio.playBossVictory();
        if (t.sealId) {
          this.ui.showBanner('ПЕЧАТЬ ПОЛУЧЕНА', `${t.sealName} — ${enemy.name} повержен!`, 'gold', 3200);
        } else {
          this.ui.showBanner('СТРАЖ ПОВЕРЖЕН', `${enemy.name} пал — путь дальше открыт!`, 'gold', 3000);
        }
        this.notify(
          `Босс повержен! +${aetherGain} Эфира, +${goldGain} Золота, +${knowGain} Знаний${extras.length ? ', ' + extras.join(', ') : ''}. Запись добавлена в Летопись!`,
          'good'
        );
        this.saveGame();
        this.ui.updateHUD(this);

        if (enemy.isFinalBoss && !this.state.victoryShown) {
          this.state.victoryShown = true;
          this.saveGame();
          clearTimeout(this._endingTimer);
          this._endingTimer = setTimeout(() => {
            this._endingTimer = null;
            if (this.running && this.state && this.state.victoryShown) {
              this.ui.openEnding(this);
            }
          }, 1900);
        }
      } else {
        A.Audio.playEnemyDie();
        A.Entities.addFloatingText(this.rt, enemy.x, enemy.y - 16, `+${aetherGain}✦ +${goldGain}◈`, '#ffd98e', 12);
        // Scarce treasure trophy drop chance (~16%) for selling to merchants
        if (t.lootPool && t.lootPool.length && Math.random() < 0.16) {
          const tid = A.Utils.pickRandom(t.lootPool);
          const tr = A.Data.ITEMS[tid];
          if (tr) {
            this.state.treasures[tid] = (this.state.treasures[tid] || 0) + 1;
            A.Entities.addFloatingText(this.rt, enemy.x, enemy.y - 34, `${tr.icon} ${tr.name}`, '#e5c2ff', 12);
            this.notify(`Найден трофей: ${tr.icon} ${tr.name} (можно продать торговцу)`, 'secret');
          }
        }
      }
    }

    onPlayerDeath() {
      if (this.rt.dead) return;
      this.rt.dead = true;
      this.rt.deathTimer = 2.0;
      this.rt.bossActive = false;
      this.state.stats.deaths = (this.state.stats.deaths || 0) + 1;

      const diff = A.Data.DIFFICULTIES[this.state.difficultyId] || A.Data.DIFFICULTIES.duelist;
      const lossRatio = diff.aetherLossRatio || 0;
      const lostAether = Math.floor(this.state.resources.aether * lossRatio);
      const oldStainAmt = this.state.aetherStain && this.state.aetherStain.amount > 0 ? this.state.aetherStain.amount : 0;

      let sub = 'Вы возвращаетесь к последней Жаровне Эфира. Артефакты и секреты сохранены.';
      if (lossRatio > 0) {
        if (lostAether > 0) {
          this.state.resources.aether -= lostAether;
          this.state.aetherStain = {
            zoneId: this.zone.id,
            x: this.player.x,
            y: this.player.y,
            amount: lostAether
          };
          sub = oldStainAmt > 0
            ? `Прошлое Пятно (${oldStainAmt} ✦) сгорело! На месте гибели осталось ${lostAether} Эфира.`
            : `Пятно Эфира (${lostAether} ✦) ждёт возвращения на месте гибели.`;
        } else if (oldStainAmt > 0) {
          // Second death with 0 Aether still burns the previous uncollected stain!
          this.state.aetherStain = null;
          sub = `Прошлое Пятно Эфира (${oldStainAmt} ✦) сгорело! Артефакты и секреты сохранены.`;
        }
      }

      A.Audio.playDeath();
      A.Entities.burstParticles(this.rt, this.player.x, this.player.y, '#d93848', 28, 180, 5, 0.7);
      this.ui.showBanner('ВЫ ПОГИБЛИ', sub, 'death', 2200);
      this.saveGame();
    }

    _respawnAfterDeath() {
      const targetZone = A.World.ZONES[this.state.lastBrazierZoneId] ? this.state.lastBrazierZoneId : 'hub';
      const br = A.World.ZONES[targetZone].brazier;
      this.recalcStats(true);
      this.enterZone(targetZone, br ? br.tx : null, br ? br.ty + 1.4 : null, true);
      this.notify('Силы и Фляги восстановлены у Жаровни.', 'gold');
    }

    // ------------------------------------------------------------------------
    // CIVILIZATION & SHOP ACTIONS
    // ------------------------------------------------------------------------
    isNearBrazierOrHub() {
      if (!this.zone || !this.player || this.rt.bossActive) return false;
      if (this.zone.id === 'hub') return true;
      if (this.zone.brazier && this.state.litBraziers[this.zone.brazier.id]) {
        const pos = A.World.tileCenter(this.zone.brazier.tx, this.zone.brazier.ty);
        return A.Utils.dist(this.player.x, this.player.y, pos.x, pos.y) <= 130;
      }
      return false;
    }

    performAdvanceDay() {
      if (this.rt.bossActive) {
        this.notify('Нельзя завершить День во время боя с боссом!', 'danger');
        return;
      }
      const res = A.Civ.advanceDay(this.state);
      if (!res.ok) {
        this.notify(res.reason, 'danger');
        return;
      }
      this.recalcStats(true);
      this._spawnZoneEnemies();
      A.Audio.playTurnAdvance();
      this.ui.showBanner(`ДЕНЬ ${res.day}`, `Событие: ${res.event.name}`, 'gold', 2400);
      this.notify(
        `Доход Академии: +${res.yields.gold} Золота, +${res.yields.aether} Эфира, +${res.yields.knowledge} Знаний!`,
        'good'
      );
      if (res.extraBonus) {
        this.notify(`Дар дня: +${res.extraBonus.knowledge || 0} Знаний, +${res.extraBonus.gold || 0} Золота!`, 'gold');
      }
      this.saveGame();
      this.ui.updateHUD(this);
    }

    performUnlockTech(techId) {
      const res = A.Civ.unlockTech(this.state, techId);
      if (!res.ok) {
        this.notify(res.reason, 'danger');
        return;
      }
      this.recalcStats(false);
      A.Audio.playTechUnlock();
      const extra = res.bonuses.length ? ` Открыто: ${res.bonuses.join(', ')}` : '';
      this.notify(`Технология «${res.tech.name}» изучена!${extra}`, 'good');
      this.saveGame();
      this.ui.updateHUD(this);
    }

    performBuildStructure(buildingId) {
      const res = A.Civ.buildStructure(this.state, buildingId);
      if (!res.ok) {
        this.notify(res.reason, 'danger');
        return;
      }
      this.recalcStats(false);
      if (res.building.isWonder) {
        A.Audio.playBossVictory();
        this.ui.showBanner('ЧУДО СВЕТА ВОЗВЕДЕНО', res.building.name, 'gold', 3000);
        this.notify(res.building.wonderQuote || 'Великое чудо украсило Академию!', 'secret');
      } else {
        A.Audio.playTechUnlock();
        this.notify(`Построено в Академии: ${res.building.name}!`, 'good');
      }
      this.saveGame();
      this.ui.updateHUD(this);
    }

    performToggleCard(cardId) {
      const res = A.Civ.toggleCardSlot(this.state, cardId);
      if (!res.ok) {
        this.notify(res.reason, 'danger');
        return;
      }
      A.Audio.playUiClick();
      this.recalcStats(false);
      this.saveGame();
      this.ui.updateHUD(this);
    }

    fastTravelToBrazier(zoneId) {
      const z = A.World.ZONES[zoneId];
      if (!z || !z.brazier || !this.state.litBraziers[z.brazier.id]) return;
      if (this.rt.bossActive) {
        this.notify('Нельзя телепортироваться во время боя с боссом!', 'danger');
        return;
      }
      this.state.lastBrazierZoneId = zoneId;
      this.recalcStats(true);
      A.Audio.playBrazier();
      this.enterZone(zoneId, z.brazier.tx, z.brazier.ty + 1.4, true);
      this.notify(`Переход к «${z.brazier.name}». Силы восстановлены.`, 'good');
    }

    equipItem(itemId) {
      const it = A.Data.ITEMS[itemId];
      if (!it || !this.state.inventory.includes(itemId)) return;
      this.state.equipment[it.slot] = itemId;
      A.Audio.playUiClick();
      this.recalcStats(false);
      this.notify(`Надето: ${it.name}`, 'gold');
      this.saveGame();
      this.ui.updateHUD(this);
    }

    unequipItem(slot) {
      if (!['wand', 'robe', 'amulet', 'ring'].includes(slot)) return;
      const cur = this.state.equipment[slot];
      if (!cur) return;
      if (slot === 'wand' && cur === 'wand_walnut') return;
      if (slot === 'robe' && cur === 'robe_novice') return;
      this.state.equipment[slot] = slot === 'wand' ? 'wand_walnut' : slot === 'robe' ? 'robe_novice' : null;
      A.Audio.playUiClick();
      this.recalcStats(false);
      this.notify(`Снято: ${A.Data.ITEMS[cur] ? A.Data.ITEMS[cur].name : cur}`, 'gold');
      this.saveGame();
      this.ui.updateHUD(this);
    }

    sellTreasureItem(merchantId, treasureId) {
      const count = this.state.treasures[treasureId] || 0;
      if (count <= 0) return false;
      const price = A.Civ.getSellPrice(this.state, treasureId, merchantId);
      if (price <= 0) return false;
      this.state.treasures[treasureId] = count - 1;
      if (this.state.treasures[treasureId] <= 0) delete this.state.treasures[treasureId];
      this.state.resources.gold += price;
      A.Audio.playChest();
      const it = A.Data.ITEMS[treasureId];
      this.notify(`Продано: ${it ? it.name : treasureId} (+${price} Золота)`, 'gold');
      this.saveGame();
      this.ui.updateHUD(this);
      return true;
    }

    sellAllTreasures(merchantId) {
      let totalGold = 0;
      let totalCount = 0;
      for (const [tid, count] of Object.entries(this.state.treasures || {})) {
        if (count <= 0) continue;
        const unit = A.Civ.getSellPrice(this.state, tid, merchantId);
        if (unit > 0) {
          totalGold += unit * count;
          totalCount += count;
          delete this.state.treasures[tid];
        }
      }
      if (totalCount <= 0) return false;
      this.state.resources.gold += totalGold;
      A.Audio.playChest();
      this.notify(`Продано трофеев (${totalCount} шт.) на +${totalGold} Золота!`, 'good');
      this.saveGame();
      this.ui.updateHUD(this);
      return true;
    }

    sellGearItem(merchantId, itemId) {
      const it = A.Data.ITEMS[itemId];
      if (!it || !['wand', 'robe', 'amulet', 'ring'].includes(it.slot)) return false;
      if (!this.state.inventory.includes(itemId)) return false;
      if (this.state.equipment[it.slot] === itemId) {
        this.notify('Сначала снимите предмет в Инвентаре, прежде чем продавать его!', 'danger');
        return false;
      }
      const price = A.Civ.getSellPrice(this.state, itemId, merchantId);
      if (price <= 0) {
        this.notify('Этот базовый предмет нельзя продать.', 'danger');
        return false;
      }
      const idx = this.state.inventory.indexOf(itemId);
      if (idx >= 0) this.state.inventory.splice(idx, 1);
      this.state.resources.gold += price;
      A.Audio.playChest();
      this.notify(`Продано снаряжение: ${it.name} (+${price} Золота)`, 'gold');
      this.saveGame();
      this.ui.updateHUD(this);
      return true;
    }

    sellConsumableItem(merchantId, itemId) {
      const count = this.state.consumables[itemId] || 0;
      if (count <= 0) return false;
      const price = A.Civ.getSellPrice(this.state, itemId, merchantId);
      if (price <= 0) return false;
      this.state.consumables[itemId] = count - 1;
      this.state.resources.gold += price;
      A.Audio.playChest();
      const it = A.Data.ITEMS[itemId];
      this.notify(`Продано: ${it ? it.name : itemId} (+${price} Золота)`, 'gold');
      this.saveGame();
      this.ui.updateHUD(this);
      return true;
    }

    askMerchantLore(merchantId) {
      const m = A.Data.MERCHANTS[merchantId];
      if (!m || !m.loreText) return;
      const first = !this.state.talkedMerchants[merchantId];
      this.state.talkedMerchants[merchantId] = true;
      A.Audio.playUiClick();
      if (first) {
        const kn = Math.round(8 * this.stats.knowledgeMult);
        this.state.resources.knowledge += kn;
        this.notify(`Новая запись из беседы с ${m.name} (+${kn} Знаний)`, 'secret');
        this.saveGame();
        this.ui.updateHUD(this);
      }
      this.ui.openLore(m.loreTitle || m.name, m.loreText, m.quote);
    }

    assignSpellToSlot(spellId, slotIndex) {
      if (!this.state.unlockedSpells.includes(spellId)) return;
      if (slotIndex < 0 || slotIndex > 3) return;
      const existing = this.state.equippedSpells.indexOf(spellId);
      if (existing >= 0) {
        // Swap cleanly so no duplicate spell in 2 slots
        const prev = this.state.equippedSpells[slotIndex];
        this.state.equippedSpells[slotIndex] = spellId;
        this.state.equippedSpells[existing] = prev;
      } else {
        this.state.equippedSpells[slotIndex] = spellId;
      }
      A.Audio.playUiClick();
      this.saveGame();
      this.ui.updateHUD(this);
    }

    buyFromMerchant(merchantId, stockIdx) {
      const m = A.Data.MERCHANTS[merchantId];
      if (!m || !m.stock[stockIdx]) return;
      const entry = m.stock[stockIdx];
      let basePrice = entry.price || 50;
      let label = '';

      if (entry.type === 'item') {
        const it = A.Data.ITEMS[entry.id];
        if (!it) return;
        basePrice = it.price;
        label = it.name;
        const price = A.Civ.getDiscountedPrice(this.state, basePrice);
        if (this.state.resources.gold < price) {
          this.notify('Недостаточно Золота!', 'danger');
          return;
        }
        if (entry.unique && it.slot === 'upgrade' && this.state.purchasedUnique[`${m.id}_${entry.id}`]) return;
        if (entry.unique && it.slot !== 'upgrade' && this.state.inventory.includes(entry.id)) return;

        this.state.resources.gold -= price;
        if (it.slot === 'consumable') {
          this.state.consumables[it.id] = (this.state.consumables[it.id] || 0) + 1;
        } else if (it.slot === 'upgrade') {
          this.state.extraFlaskShards = (this.state.extraFlaskShards || 0) + 1;
          this.state.purchasedUnique[`${m.id}_${entry.id}`] = true;
          this.recalcStats(false);
          this.player.flasks = this.stats.maxFlasks;
        } else {
          this.state.inventory.push(it.id);
          if (['wand', 'robe', 'amulet', 'ring'].includes(it.slot) && !this.state.equipment[it.slot]) {
            this.state.equipment[it.slot] = it.id;
          }
          this.recalcStats(false);
        }
      } else if (entry.type === 'card') {
        const c = A.Data.CARDS[entry.id];
        if (!c || this.state.ownedCards.includes(c.id)) return;
        const price = A.Civ.getDiscountedPrice(this.state, basePrice);
        if (this.state.resources.gold < price) {
          this.notify('Недостаточно Золота!', 'danger');
          return;
        }
        this.state.resources.gold -= price;
        this.state.ownedCards.push(c.id);
        label = `Указ «${c.name}»`;
      }

      A.Audio.playChest();
      this.notify(`Куплено: ${label}!`, 'good');
      this.saveGame();
      this.ui.updateHUD(this);
    }

    notify(text, type = 'gold') {
      this.ui.toast(text, type);
    }
  }

  A.Game = new GameController();

  // Boot cleanly once DOM is ready
  global.addEventListener('DOMContentLoaded', () => {
    A.Game.init();
  });
})(window);
