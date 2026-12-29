/* ==========================================================================
   entities.js — Real-Time Action-RPG Entities, Combat, Spells, AI & Bosses
   ========================================================================== */
(function (global) {
  'use strict';

  const A = (global.ARCANUM = global.ARCANUM || {});

  const MAX_PARTICLES = 240;

  function createPlayer(x, y, stats) {
    return {
      x,
      y,
      vx: 0,
      vy: 0,
      radius: 14,
      facing: 0,
      hp: stats.maxHp,
      mana: stats.maxMana,
      stamina: stats.maxStamina,
      flasks: stats.maxFlasks,
      // Combat state
      rolling: false,
      rollTimer: 0,
      rollDuration: 0.34,
      rollCooldown: 0,
      rollDirX: 1,
      rollDirY: 0,
      invulnTimer: 0,
      blocking: false,
      parryTimer: 0,
      parryCooldown: 0,
      castCooldowns: [0, 0, 0, 0],
      castAnimTimer: 0,
      hurtFlash: 0,
      walkCycle: 0,
      afterimages: []
    };
  }

  function createEnemy(spawn, diff) {
    const tmpl = A.Data.ENEMIES[spawn.type];
    const pos = A.World.tileCenter(spawn.tx, spawn.ty);
    const maxHp = Math.round(tmpl.hp * (diff.enemyHpMult || 1));
    return {
      id: `${spawn.type}_${spawn.tx}_${spawn.ty}`,
      type: spawn.type,
      tmpl,
      name: tmpl.name,
      subtitle: tmpl.subtitle || '',
      isBoss: !!tmpl.isBoss,
      isFinalBoss: !!tmpl.isFinalBoss,
      x: pos.x,
      y: pos.y,
      homeX: pos.x,
      homeY: pos.y,
      vx: 0,
      vy: 0,
      radius: tmpl.radius,
      hp: maxHp,
      maxHp,
      facing: Math.PI / 2,
      state: 'idle', // idle, chase, windup, attack, recover, staggered
      stateTimer: 0,
      attackCd: A.Utils.randRange(0.4, 1.0),
      attackPattern: 0,
      phase: 1,
      aggro: false,
      // Telegraphs
      telegraph: null,
      // Status effects
      burnTimer: 0,
      burnDps: 0,
      burnTick: 0,
      slowTimer: 0,
      slowFactor: 1,
      staggerTimer: 0,
      spellStaggerImmunity: 0,
      invulnTimer: 0,
      rollCd: tmpl.canRoll ? A.Utils.randRange(1.2, 2.2) : 0,
      parryStanceTimer: 0,
      parryCd: tmpl.canParry ? A.Utils.randRange(2.4, 3.8) : 0,
      afterimages: [],
      hurtFlash: 0,
      dead: false
    };
  }

  function spawnParticle(rt, p) {
    if (rt.particles.length >= MAX_PARTICLES) {
      rt.particles.shift();
    }
    rt.particles.push({
      x: p.x,
      y: p.y,
      vx: p.vx || 0,
      vy: p.vy || 0,
      size: p.size || 4,
      color: p.color || '#ffe082',
      life: p.life || 0.45,
      maxLife: p.life || 0.45,
      gravity: p.gravity || 0,
      shrink: p.shrink !== false
    });
  }

  function burstParticles(rt, x, y, color, count, speed = 130, size = 4, life = 0.45) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = A.Utils.randRange(speed * 0.3, speed);
      spawnParticle(rt, {
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: A.Utils.randRange(size * 0.6, size * 1.2),
        color,
        life: A.Utils.randRange(life * 0.6, life)
      });
    }
  }

  function addFloatingText(rt, x, y, text, color = '#fff', size = 14) {
    rt.floatingTexts.push({
      x: x + A.Utils.randRange(-10, 10),
      y: y - 14,
      vy: -42,
      text,
      color,
      size,
      life: 0.95,
      maxLife: 0.95
    });
  }

  function calculateSpellDamage(spell, stats, target, isRiposte = false) {
    let dmg = spell.damage * stats.spellPower;
    if (spell.id === 'ignis' && stats.ignisBonus) {
      dmg *= 1 + stats.ignisBonus;
    }
    if (target && (target.isBoss || (target.tmpl && target.tmpl.undead))) {
      dmg *= stats.bossDmgMult;
    }
    let crit = false;
    if (Math.random() < stats.critChance) {
      dmg *= stats.critDmg;
      crit = true;
    }
    if (isRiposte || (target && target.staggerTimer > 0)) {
      dmg *= stats.riposteBonus;
      crit = true;
    }
    return { dmg: Math.max(1, Math.round(dmg)), crit };
  }

  function damageEnemy(game, enemy, amount, crit, sourceColor, knockDirX = 0, knockDirY = 0, knockForce = 0) {
    if (enemy.dead) return;
    if (enemy.isBoss && !game.rt.bossActive) return;
    enemy.hp -= amount;
    enemy.hurtFlash = 0.14;
    enemy.aggro = true;
    addFloatingText(
      game.rt,
      enemy.x,
      enemy.y - enemy.radius,
      crit ? `${amount}!` : `${amount}`,
      crit ? '#ffd966' : sourceColor || '#fff2d6',
      crit ? 17 : 13
    );
    burstParticles(game.rt, enemy.x, enemy.y, sourceColor || enemy.tmpl.accent, crit ? 10 : 5, 140, 4, 0.35);
    A.Audio.playHit(crit);

    if (knockForce > 0 && !enemy.isBoss) {
      const moved = A.World.moveWithCollision(
        game.zone,
        game.state,
        enemy.x,
        enemy.y,
        knockDirX * knockForce * 0.08,
        knockDirY * knockForce * 0.08,
        enemy.radius,
        game.rt.bossActive
      );
      enemy.x = moved.x;
      enemy.y = moved.y;
    }

    // Boss Phase transitions (Final Boss Malakor has 3 Phases; all other bosses have 2!)
    if (enemy.isBoss && enemy.hp > 0) {
      if (enemy.isFinalBoss) {
        if (enemy.phase === 1 && enemy.hp <= enemy.maxHp * 0.65) {
          enemy.phase = 2;
          enemy.staggerTimer = 0;
          game.rt.screenShake = Math.max(game.rt.screenShake, 10);
          burstParticles(game.rt, enemy.x, enemy.y, '#c388ff', 30, 230, 6, 0.75);
          A.Audio.playBrazier();
          game.notify('Лорд Малакор вступает в Фазу II — «Печать Сумерек»!', 'danger');
        }
        if (enemy.phase === 2 && enemy.hp <= enemy.maxHp * 0.3) {
          enemy.phase = 3;
          enemy.staggerTimer = 0;
          game.rt.screenShake = Math.max(game.rt.screenShake, 13);
          burstParticles(game.rt, enemy.x, enemy.y, '#ffcf66', 40, 260, 7, 0.85);
          A.Audio.playBossVictory();
          game.notify('Лорд Малакор пробуждает Фазу III — «Апофеоз Затмения»!', 'danger');
        }
      } else if (enemy.phase === 1 && enemy.hp <= enemy.maxHp * 0.5) {
        enemy.phase = 2;
        enemy.staggerTimer = 0;
        game.rt.screenShake = Math.max(game.rt.screenShake, 10);
        burstParticles(game.rt, enemy.x, enemy.y, enemy.tmpl.accent, 28, 220, 6, 0.75);
        A.Audio.playBrazier();
        game.notify(`${enemy.name} впадает в ярость! (Фаза II)`, 'danger');
      }
    }

    if (enemy.hp <= 0) {
      enemy.hp = 0;
      enemy.dead = true;
      game.onEnemyKilled(enemy);
    }
  }

  function damagePlayer(game, rawDmg, attacker, isProjectile = false, proj = null, canParry = true) {
    const p = game.player;
    const stats = game.stats;
    if (p.invulnTimer > 0 || game.rt.dead) return 'dodged';

    // Check Perfect Parry!
    if (canParry && p.blocking && p.parryTimer > 0) {
      p.parryTimer = 0;
      p.invulnTimer = 0.25;
      p.mana = Math.min(stats.maxMana, p.mana + stats.parryManaBonus);
      game.state.stats.parries = (game.state.stats.parries || 0) + 1;
      if (stats.parryHeal > 0) {
        p.hp = Math.min(stats.maxHp, p.hp + stats.parryHeal);
        addFloatingText(game.rt, p.x, p.y - 26, `+${stats.parryHeal} HP`, '#63f2a8', 13);
      }
      game.rt.hitstop = 0.055;
      game.rt.screenShake = Math.max(game.rt.screenShake, 7);
      A.Audio.playParry();
      burstParticles(game.rt, p.x, p.y, '#ffe082', 18, 190, 5, 0.45);
      addFloatingText(game.rt, p.x, p.y - 18, 'ПАРИРОВАНИЕ!', '#ffe082', 16);

      if (isProjectile && proj) {
        // Reflect projectile right back at attacker!
        proj.fromPlayer = true;
        proj.vx = -proj.vx * 1.45;
        proj.vy = -proj.vy * 1.45;
        proj.damage = Math.max(15, Math.round(rawDmg * stats.parryReflectMult));
        proj.color = '#ffe082';
        proj.life = 1.6;
        proj.reflected = true;
        proj.hitIds = {};
        proj.pierceLeft = 1;
        return 'parried_proj';
      }

      if (attacker && !attacker.dead) {
        attacker.staggerTimer = attacker.isBoss ? 1.6 : 2.3;
        attacker.state = 'staggered';
        attacker.telegraph = null;
        attacker.chainNextDash = false;
        attacker.dashChainLeft = 0;
        addFloatingText(game.rt, attacker.x, attacker.y - 26, 'ОГЛУШЁН!', '#7fe7ff', 14);
      }
      return 'parried';
    }

    // Regular Shield Block
    let dmg = rawDmg * stats.enemyDmgMult;
    if (p.blocking && p.stamina >= 12) {
      p.stamina = Math.max(0, p.stamina - 18 * stats.rollStaminaMult);
      dmg *= 0.3;
      A.Audio.playBlock();
      burstParticles(game.rt, p.x, p.y, '#9bc9ff', 8, 110, 3, 0.3);
      addFloatingText(game.rt, p.x, p.y - 18, `БЛОК -${Math.max(1, Math.round(dmg))}`, '#9bc9ff', 12);
    } else {
      A.Audio.playPlayerHurt();
      p.hurtFlash = 0.25;
      game.rt.screenShake = Math.max(game.rt.screenShake, 8);
    }

    dmg = Math.max(1, Math.round(dmg * (1 - stats.defense)));
    p.hp = Math.max(0, p.hp - dmg);
    p.invulnTimer = 0.42;
    if (!p.blocking) {
      addFloatingText(game.rt, p.x, p.y - 18, `-${dmg}`, '#ff5c6c', 15);
    }

    if (p.hp <= 0) {
      game.onPlayerDeath();
    }
    return 'hit';
  }

  // ==========================================================================
  // PLAYER SPELL CASTING (All 8 Original Spells)
  // ==========================================================================
  function castPlayerSpell(game, slotIndex, aimAngle, targetWorldX, targetWorldY) {
    const state = game.state;
    const p = game.player;
    const stats = game.stats;
    if (p.rolling || game.rt.dead) return false;

    const spellId = state.equippedSpells[slotIndex];
    const spell = A.Data.SPELLS[spellId];
    if (!spell) return false;

    if (p.castCooldowns[slotIndex] > 0) return false;
    const cost = Math.max(1, Math.round(spell.manaCost * stats.manaCostMult));
    if (p.mana < cost) {
      addFloatingText(game.rt, p.x, p.y - 20, 'Мало маны!', '#7fb3ff', 12);
      return false;
    }

    p.mana -= cost;
    p.castCooldowns[slotIndex] = spell.cooldown * stats.cooldownMult;
    p.castAnimTimer = 0.22;
    p.facing = aimAngle;
    A.Audio.playSpell(spell.id);

    const muzzleX = p.x + Math.cos(aimAngle) * 18;
    const muzzleY = p.y + Math.sin(aimAngle) * 18;
    burstParticles(game.rt, muzzleX, muzzleY, spell.color, 6, 90, 3.5, 0.25);

    switch (spell.kind) {
      case 'projectile':
      case 'fireball':
      case 'pierce': {
        game.rt.projectiles.push({
          fromPlayer: true,
          spellId: spell.id,
          spell,
          x: muzzleX,
          y: muzzleY,
          vx: Math.cos(aimAngle) * spell.speed,
          vy: Math.sin(aimAngle) * spell.speed,
          radius: spell.radius,
          color: spell.color,
          life: spell.range / spell.speed,
          pierceLeft: spell.pierce || 1,
          hitIds: {},
          ignoreShield: !!spell.ignoreShield
        });
        break;
      }

      case 'pulse': {
        // Ventus Wave — knockback ring + projectile deflection + illusory wall reveal!
        game.rt.effects.push({
          kind: 'ring',
          x: p.x,
          y: p.y,
          radius: 12,
          maxRadius: spell.waveRadius,
          color: spell.color,
          life: 0.28,
          maxLife: 0.28
        });
        // Check nearby illusory walls
        game.checkIllusoryWallsInRadius(p.x, p.y, spell.waveRadius + 16);
        // Deflect enemy projectiles
        for (const pr of game.rt.projectiles) {
          if (!pr.fromPlayer && A.Utils.dist(p.x, p.y, pr.x, pr.y) <= spell.waveRadius) {
            pr.fromPlayer = true;
            pr.vx = -pr.vx * 1.25;
            pr.vy = -pr.vy * 1.25;
            pr.color = spell.color;
            pr.life = 1.2;
            pr.reflected = true;
            pr.damage = Math.max(12, Math.round((pr.damage || spell.damage) * 1.4));
            pr.hitIds = {};
            pr.pierceLeft = 1;
          }
        }
        // Hit & push enemies
        for (const e of game.rt.enemies) {
          if (e.dead || (e.isBoss && !game.rt.bossActive)) continue;
          const d = A.Utils.dist(p.x, p.y, e.x, e.y);
          if (d <= spell.waveRadius + e.radius) {
            const ang = A.Utils.angleBetween(p.x, p.y, e.x, e.y);
            const res = calculateSpellDamage(spell, stats, e);
            damageEnemy(game, e, res.dmg, res.crit, spell.color, Math.cos(ang), Math.sin(ang), spell.knockback);
          }
        }
        break;
      }

      case 'chain': {
        // Fulgur Chain Lightning
        const hitSet = new Set();
        let curX = p.x;
        let curY = p.y;
        let bestFirst = null;
        let bestScore = Infinity;

        for (const e of game.rt.enemies) {
          if (e.dead || (e.isBoss && !game.rt.bossActive)) continue;
          const d = A.Utils.dist(p.x, p.y, e.x, e.y);
          if (d > spell.range) continue;
          const angDiff = Math.abs(A.Utils.normalizeAngle(A.Utils.angleBetween(p.x, p.y, e.x, e.y) - aimAngle));
          const score = d + angDiff * 140;
          if (score < bestScore) {
            bestScore = score;
            bestFirst = e;
          }
        }

        if (!bestFirst) {
          // Decorative lightning arc along aim + break illusory wall if hit
          const endX = p.x + Math.cos(aimAngle) * 200;
          const endY = p.y + Math.sin(aimAngle) * 200;
          game.rt.effects.push({ kind: 'lightning', points: [{ x: muzzleX, y: muzzleY }, { x: endX, y: endY }], color: spell.color, life: 0.24, maxLife: 0.24 });
          game.checkIllusoryWallsInRadius(endX, endY, 44);
          break;
        }

        const points = [{ x: muzzleX, y: muzzleY }];
        let target = bestFirst;
        for (let hop = 0; hop < spell.chainCount && target; hop++) {
          hitSet.add(target);
          points.push({ x: target.x, y: target.y });
          const res = calculateSpellDamage(spell, stats, target);
          const hopDmg = Math.round(res.dmg * Math.pow(0.88, hop));
          damageEnemy(game, target, hopDmg, res.crit, spell.color);
          curX = target.x;
          curY = target.y;

          let next = null;
          let nextDist = spell.chainRange;
          for (const cand of game.rt.enemies) {
            if (cand.dead || (cand.isBoss && !game.rt.bossActive) || hitSet.has(cand)) continue;
            const d = A.Utils.dist(curX, curY, cand.x, cand.y);
            if (d < nextDist) {
              nextDist = d;
              next = cand;
            }
          }
          target = next;
        }
        game.rt.effects.push({ kind: 'lightning', points, color: spell.color, life: 0.28, maxLife: 0.28 });
        break;
      }

      case 'homing_burst': {
        const count = spell.projectileCount || 3;
        for (let i = 0; i < count; i++) {
          const spread = (i - (count - 1) / 2) * 0.22;
          const a = aimAngle + spread;
          game.rt.projectiles.push({
            fromPlayer: true,
            spellId: spell.id,
            spell,
            x: muzzleX,
            y: muzzleY,
            vx: Math.cos(a) * spell.speed,
            vy: Math.sin(a) * spell.speed,
            radius: spell.radius,
            color: spell.color,
            life: spell.range / spell.speed,
            pierceLeft: 1,
            hitIds: {},
            homing: spell.homing,
            ignoreShield: true
          });
        }
        break;
      }

      case 'meteor': {
        // Solaris Comet at aimed location clamped to range
        const rawDist = A.Utils.dist(p.x, p.y, targetWorldX, targetWorldY);
        const clampedD = Math.min(spell.range, Math.max(40, rawDist));
        const tx = p.x + Math.cos(aimAngle) * clampedD;
        const ty = p.y + Math.sin(aimAngle) * clampedD;
        game.rt.hazards.push({
          kind: 'solaris_meteor',
          fromPlayer: true,
          spell,
          x: tx,
          y: ty,
          radius: spell.splashRadius,
          timer: 0.42,
          maxTimer: 0.42,
          color: spell.color
        });
        break;
      }

      case 'void_rift': {
        const rawDist = A.Utils.dist(p.x, p.y, targetWorldX, targetWorldY);
        const clampedD = Math.min(spell.range, Math.max(48, rawDist));
        const tx = p.x + Math.cos(aimAngle) * clampedD;
        const ty = p.y + Math.sin(aimAngle) * clampedD;
        game.rt.hazards.push({
          kind: 'void_rift',
          fromPlayer: true,
          spell,
          x: tx,
          y: ty,
          radius: spell.pullRadius,
          timer: spell.duration,
          maxTimer: spell.duration,
          tickTimer: 0,
          color: spell.color
        });
        break;
      }
    }

    return true;
  }

  // ==========================================================================
  // UPDATE PROJECTILES, HAZARDS, ENEMIES & BOSSES
  // ==========================================================================
  function updateProjectiles(game, dt) {
    const rt = game.rt;
    const p = game.player;
    const stats = game.stats;

    for (let i = rt.projectiles.length - 1; i >= 0; i--) {
      const pr = rt.projectiles[i];
      pr.life -= dt;
      if (pr.life <= 0) {
        rt.projectiles.splice(i, 1);
        continue;
      }

      // Homing steering (Umbra Blades)
      if (pr.fromPlayer && pr.homing) {
        if (!pr.hitIds) pr.hitIds = {};
        let nearest = null;
        let bestD = 320;
        for (const e of rt.enemies) {
          if (e.dead || (e.isBoss && !rt.bossActive) || pr.hitIds[e.id]) continue;
          const d = A.Utils.dist(pr.x, pr.y, e.x, e.y);
          if (d < bestD) {
            bestD = d;
            nearest = e;
          }
        }
        if (nearest) {
          const desired = A.Utils.angleBetween(pr.x, pr.y, nearest.x, nearest.y);
          const cur = Math.atan2(pr.vy, pr.vx);
          const spd = Math.hypot(pr.vx, pr.vy);
          const diff = A.Utils.normalizeAngle(desired - cur);
          const next = cur + A.Utils.clamp(diff, -pr.homing * dt, pr.homing * dt);
          pr.vx = Math.cos(next) * spd;
          pr.vy = Math.sin(next) * spd;
        }
      }

      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;

      if (Math.random() < 0.45) {
        spawnParticle(rt, { x: pr.x, y: pr.y, size: pr.radius * 0.45, color: pr.color, life: 0.18 });
      }

      // Tile collision
      const tc = A.World.worldToTile(pr.x, pr.y);
      const tile = A.World.getEffectiveTile(game.zone, tc.tx, tc.ty, game.state);
      if (A.World.isTileSolidForProjectile(tile, rt.bossActive)) {
        if (pr.fromPlayer && tile === A.World.TILE.ILLUSORY) {
          game.revealIllusoryWallAt(tc.tx, tc.ty);
        }
        if (pr.spell && pr.spell.kind === 'fireball') {
          explodeFireball(game, pr);
        } else {
          burstParticles(rt, pr.x, pr.y, pr.color, 6, 95, 3, 0.25);
        }
        rt.projectiles.splice(i, 1);
        continue;
      }

      // Entity collision
      if (pr.fromPlayer) {
        if (!pr.hitIds) pr.hitIds = {};
        if (pr.pierceLeft === undefined) pr.pierceLeft = 1;
        let consumed = false;
        for (const e of rt.enemies) {
          if (e.dead || (e.isBoss && !rt.bossActive) || pr.hitIds[e.id]) continue;
          const d = A.Utils.dist(pr.x, pr.y, e.x, e.y);
          if (d <= pr.radius + e.radius) {
            pr.hitIds[e.id] = true;

            // Enemy Dodge Roll i-frames (Dark Mage Duelists!)
            if (e.invulnTimer > 0) {
              addFloatingText(rt, e.x, e.y - 24, 'УКЛОНЕНИЕ!', '#d5b8ff', 12);
              continue;
            }

            // Enemy Perfect Parry (Dark Mage Duelists reflect player spells back!)
            if (e.parryStanceTimer > 0 && !pr.reflected && !pr.ignoreShield) {
              e.parryStanceTimer = 0;
              e.invulnTimer = 0.2;
              pr.fromPlayer = false;
              pr.owner = e;
              pr.vx = -pr.vx * 1.18;
              pr.vy = -pr.vy * 1.18;
              pr.damage = Math.max(18, Math.round((e.tmpl.damage || 30) * 1.05));
              pr.color = '#f0a6ff';
              pr.life = 1.8;
              pr.reflected = false;
              pr.reflectedByEnemy = true;
              pr.hitIds = {};
              A.Audio.playParry();
              burstParticles(rt, e.x, e.y, '#e89eff', 16, 175, 4.5, 0.4);
              addFloatingText(rt, e.x, e.y - 26, 'ПАРИРОВАНИЕ!', '#f0a6ff', 14);
              consumed = false;
              break;
            }

            // Check Eclipse Knight front shield reduction (unless staggered or ignoreShield)
            let shieldBlocked = false;
            if (e.tmpl.shieldFront && !pr.ignoreShield && e.staggerTimer <= 0) {
              const incomingAngle = Math.atan2(-pr.vy, -pr.vx);
              const facingDiff = Math.abs(A.Utils.normalizeAngle(incomingAngle - e.facing));
              if (facingDiff < 1.05) {
                shieldBlocked = true;
              }
            }

            if (pr.spell && pr.spell.kind === 'fireball') {
              explodeFireball(game, pr);
              consumed = true;
              break;
            }

            let dmg;
            let crit = false;
            if (pr.reflected || !pr.spell) {
              dmg = Math.max(1, Math.round(pr.damage || 18));
              crit = !!pr.reflected;
            } else {
              const res = calculateSpellDamage(pr.spell, stats, e);
              dmg = res.dmg;
              crit = res.crit;
            }

            if (shieldBlocked) {
              dmg = Math.max(2, Math.round(dmg * 0.3));
              addFloatingText(rt, e.x, e.y - 26, 'ЩИТ', '#b0c8ff', 11);
            }

            const spd = Math.hypot(pr.vx, pr.vy) || 1;
            damageEnemy(game, e, dmg, crit, pr.color, pr.vx / spd, pr.vy / spd, 70);

            // Frost slow
            if (pr.spell && pr.spell.slowFactor) {
              e.slowFactor = pr.spell.slowFactor;
              e.slowTimer = pr.spell.slowDuration;
            }

            pr.pierceLeft -= 1;
            if (pr.pierceLeft <= 0) {
              consumed = true;
              break;
            }
          }
        }
        if (consumed) {
          rt.projectiles.splice(i, 1);
        }
      } else {
        // Enemy projectile hitting player
        const d = A.Utils.dist(pr.x, pr.y, p.x, p.y);
        if (d <= pr.radius + p.radius) {
          const outcome = damagePlayer(game, pr.damage, pr.owner, true, pr);
          if (outcome !== 'parried_proj' && outcome !== 'dodged') {
            burstParticles(rt, pr.x, pr.y, pr.color, 7, 110, 3.5, 0.3);
            rt.projectiles.splice(i, 1);
          }
        }
      }
    }
  }

  function explodeFireball(game, pr) {
    const sp = pr.spell;
    const rt = game.rt;
    rt.effects.push({
      kind: 'ring',
      x: pr.x,
      y: pr.y,
      radius: 10,
      maxRadius: sp.splashRadius,
      color: sp.color,
      life: 0.3,
      maxLife: 0.3
    });
    burstParticles(rt, pr.x, pr.y, '#ff9852', 16, 175, 5, 0.45);
    game.checkIllusoryWallsInRadius(pr.x, pr.y, sp.splashRadius);
    rt.screenShake = Math.max(rt.screenShake, 4.5);

    for (const e of rt.enemies) {
      if (e.dead || (e.isBoss && !rt.bossActive)) continue;
      if (A.Utils.dist(pr.x, pr.y, e.x, e.y) <= sp.splashRadius + e.radius) {
        const res = calculateSpellDamage(sp, game.stats, e);
        damageEnemy(game, e, res.dmg, res.crit, '#ff8f52');
        e.burnTimer = sp.burnDuration;
        e.burnDps = Math.round(sp.burnDamage * game.stats.spellPower);
      }
    }
  }

  function updateHazards(game, dt) {
    const rt = game.rt;
    const p = game.player;

    for (let i = rt.hazards.length - 1; i >= 0; i--) {
      const h = rt.hazards[i];
      h.timer -= dt;

      if (h.kind === 'solaris_meteor') {
        if (h.timer <= 0) {
          rt.effects.push({ kind: 'ring', x: h.x, y: h.y, radius: 14, maxRadius: h.radius, color: h.color, life: 0.36, maxLife: 0.36 });
          burstParticles(rt, h.x, h.y, '#ffdf6b', 24, 210, 6, 0.55);
          rt.screenShake = Math.max(rt.screenShake, 7);
          A.Audio.playHit(true);
          game.checkIllusoryWallsInRadius(h.x, h.y, h.radius);
          for (const e of rt.enemies) {
            if (e.dead || (e.isBoss && !rt.bossActive)) continue;
            if (A.Utils.dist(h.x, h.y, e.x, e.y) <= h.radius + e.radius) {
              const res = calculateSpellDamage(h.spell, game.stats, e);
              const bossResist = e.isBoss ? 0.75 : 1.0;
              damageEnemy(game, e, Math.max(1, Math.round(res.dmg * bossResist)), res.crit, '#ffdf6b');
              if (e.isBoss) {
                if ((e.spellStaggerImmunity || 0) <= 0 && e.staggerTimer <= 0) {
                  e.staggerTimer = 0.35;
                  e.spellStaggerImmunity = 6.0;
                }
              } else {
                e.staggerTimer = Math.max(e.staggerTimer, h.spell.staggerDuration);
              }
            }
          }
          rt.hazards.splice(i, 1);
        }
      } else if (h.kind === 'void_rift') {
        // Pull enemies gently toward rift center
        for (const e of rt.enemies) {
          if (e.dead || (e.isBoss && !rt.bossActive)) continue;
          const d = A.Utils.dist(h.x, h.y, e.x, e.y);
          if (d < h.radius && d > 12) {
            const ang = A.Utils.angleBetween(e.x, e.y, h.x, h.y);
            const pull = (e.isBoss ? 55 : 145) * dt;
            const moved = A.World.moveWithCollision(game.zone, game.state, e.x, e.y, Math.cos(ang) * pull, Math.sin(ang) * pull, e.radius, rt.bossActive);
            e.x = moved.x;
            e.y = moved.y;
          }
        }
        if (Math.random() < 0.6) {
          const ang = Math.random() * Math.PI * 2;
          spawnParticle(rt, {
            x: h.x + Math.cos(ang) * h.radius * 0.7,
            y: h.y + Math.sin(ang) * h.radius * 0.7,
            vx: -Math.cos(ang) * 90,
            vy: -Math.sin(ang) * 90,
            color: '#c48aff',
            size: 4,
            life: 0.35
          });
        }
        if (h.timer <= 0) {
          rt.effects.push({ kind: 'ring', x: h.x, y: h.y, radius: 14, maxRadius: h.radius, color: '#b478ff', life: 0.4, maxLife: 0.4 });
          burstParticles(rt, h.x, h.y, '#b478ff', 28, 220, 6, 0.6);
          rt.screenShake = Math.max(rt.screenShake, 8);
          A.Audio.playHit(true);
          game.checkIllusoryWallsInRadius(h.x, h.y, h.radius);
          for (const e of rt.enemies) {
            if (e.dead || (e.isBoss && !rt.bossActive)) continue;
            if (A.Utils.dist(h.x, h.y, e.x, e.y) <= h.radius + e.radius) {
              const res = calculateSpellDamage(h.spell, game.stats, e);
              const bossResist = e.isBoss ? 0.75 : 1.0;
              damageEnemy(game, e, Math.max(1, Math.round(res.dmg * bossResist)), res.crit, '#d5a8ff');
            }
          }
          rt.hazards.splice(i, 1);
        }
      } else if (h.kind === 'enemy_blast') {
        if (h.timer <= 0) {
          rt.effects.push({ kind: 'ring', x: h.x, y: h.y, radius: 10, maxRadius: h.radius, color: h.color, life: 0.32, maxLife: 0.32 });
          burstParticles(rt, h.x, h.y, h.color, 16, 160, 4.5, 0.4);
          A.Audio.playHit(false);
          if (A.Utils.dist(h.x, h.y, p.x, p.y) <= h.radius + p.radius * 0.6) {
            damagePlayer(game, h.damage, h.owner, false);
          }
          rt.hazards.splice(i, 1);
        }
      } else if (h.kind === 'venom_pool') {
        h.tickTimer = (h.tickTimer || 0) - dt;
        if (h.tickTimer <= 0) {
          h.tickTimer = 0.55;
          if (A.Utils.dist(h.x, h.y, p.x, p.y) <= h.radius) {
            damagePlayer(game, h.damage, null, false, null, false);
          }
        }
        if (h.timer <= 0) {
          rt.hazards.splice(i, 1);
        }
      }
    }
  }

  function fireEnemyProj(game, enemy, angle, speed, damage, color, radius = 8) {
    game.rt.projectiles.push({
      fromPlayer: false,
      owner: enemy,
      x: enemy.x + Math.cos(angle) * (enemy.radius + 6),
      y: enemy.y + Math.sin(angle) * (enemy.radius + 6),
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      radius,
      damage,
      color: color || enemy.tmpl.projColor || '#ff7a8a',
      life: 2.3
    });
  }

  function updateEnemies(game, dt) {
    const rt = game.rt;
    const p = game.player;
    const diff = A.Data.DIFFICULTIES[game.state.difficultyId] || A.Data.DIFFICULTIES.duelist;
    const spdMult = diff.enemySpeedMult || 1;

    for (const e of rt.enemies) {
      if (e.dead) continue;
      if (e.hurtFlash > 0) e.hurtFlash -= dt;

      // Burn DoT
      if (e.burnTimer > 0) {
        e.burnTimer -= dt;
        e.burnTick -= dt;
        if (e.burnTick <= 0) {
          e.burnTick = 0.65;
          damageEnemy(game, e, Math.max(2, e.burnDps), false, '#ff8b4d');
          if (e.dead) continue;
        }
      }

      // Frost Slow
      if (e.slowTimer > 0) {
        e.slowTimer -= dt;
        if (e.slowTimer <= 0) e.slowFactor = 1;
      }

      // Duelist timers & afterimages
      if (e.spellStaggerImmunity > 0) e.spellStaggerImmunity -= dt;
      if (e.invulnTimer > 0) e.invulnTimer -= dt;
      if (e.rollCd > 0) e.rollCd -= dt;
      if (e.parryStanceTimer > 0) e.parryStanceTimer -= dt;
      if (e.parryCd > 0) e.parryCd -= dt;
      if (e.afterimages && e.afterimages.length > 0) {
        for (let ai = e.afterimages.length - 1; ai >= 0; ai--) {
          e.afterimages[ai].life -= dt;
          if (e.afterimages[ai].life <= 0) e.afterimages.splice(ai, 1);
        }
      }

      // Staggered (after parry or Solaris)
      if (e.staggerTimer > 0) {
        e.staggerTimer -= dt;
        e.telegraph = null;
        e.chainNextDash = false;
        e.dashChainLeft = 0;
        e.parryStanceTimer = 0;
        if (e.staggerTimer <= 0) {
          e.state = 'chase';
          e.attackCd = 0.5;
        }
        continue;
      }

      // Boss activation strictly waits until player enters arena
      if (e.isBoss && !rt.bossActive) {
        continue;
      }

      const dToPlayer = A.Utils.dist(e.x, e.y, p.x, p.y);
      const angToPlayer = A.Utils.angleBetween(e.x, e.y, p.x, p.y);

      if (!e.aggro) {
        if (
          dToPlayer < (e.isBoss ? 580 : 300) &&
          (e.isBoss || A.World.hasLineOfSight(game.zone, game.state, e.x, e.y, p.x, p.y, rt.bossActive))
        ) {
          e.aggro = true;
          e.state = 'chase';
        } else {
          continue;
        }
      }

      const phaseCdMult = e.phase === 3 ? 1.42 : e.phase === 2 ? 1.24 : 1;
      if (e.attackCd > 0) e.attackCd -= dt * phaseCdMult;

      // Enemy Dodge Roll state (Dark Mage Duelists!)
      if (e.state === 'rolling') {
        e.stateTimer -= dt;
        const moved = A.World.moveWithCollision(game.zone, game.state, e.x, e.y, e.vx * dt, e.vy * dt, e.radius, rt.bossActive);
        e.x = moved.x;
        e.y = moved.y;
        e.afterimages.push({ x: e.x, y: e.y, life: 0.22 });
        if (e.stateTimer <= 0) {
          e.state = 'chase';
          e.attackCd = Math.min(e.attackCd, 0.35);
        }
        continue;
      }

      // Reactive Dodge Roll / Parry stance against incoming player projectiles
      if ((e.tmpl.canRoll || e.tmpl.canParry) && e.parryStanceTimer <= 0 && e.state !== 'dashing' && e.state !== 'windup') {
        let threat = null;
        for (const pr of rt.projectiles) {
          if (!pr.fromPlayer) continue;
          const distToPr = A.Utils.dist(pr.x, pr.y, e.x, e.y);
          if (distToPr > 195 || distToPr < 22) continue;
          const toEnemyX = e.x - pr.x;
          const toEnemyY = e.y - pr.y;
          const pSpd = Math.hypot(pr.vx, pr.vy) || 1;
          const dot = (toEnemyX * pr.vx + toEnemyY * pr.vy) / (distToPr * pSpd);
          if (dot > 0.72) {
            threat = pr;
            break;
          }
        }
        if (threat) {
          if (e.tmpl.canRoll && e.rollCd <= 0 && (e.parryCd > 0 || Math.random() < 0.62)) {
            const pAng = Math.atan2(threat.vy, threat.vx);
            const side = Math.random() < 0.5 ? Math.PI / 2 : -Math.PI / 2;
            const rAng = pAng + side;
            e.state = 'rolling';
            e.stateTimer = 0.26;
            e.invulnTimer = 0.28;
            e.rollCd = (e.tmpl.rollCd || 3.2) * (e.phase === 2 ? 0.8 : 1);
            e.vx = Math.cos(rAng) * 390;
            e.vy = Math.sin(rAng) * 390;
            A.Audio.playRoll();
            burstParticles(rt, e.x, e.y, e.tmpl.accent, 6, 90, 3, 0.25);
            continue;
          } else if (e.tmpl.canParry && e.parryCd <= 0) {
            e.parryStanceTimer = 0.56;
            e.parryCd = (e.tmpl.parryCd || 5.0) * (e.phase === 2 ? 0.82 : 1);
            burstParticles(rt, e.x, e.y, '#e89eff', 8, 95, 3, 0.3);
          }
        }
      }

      // Boss & Normal AI state machine
      if (e.state === 'windup') {
        e.stateTimer -= dt;
        if (e.stateTimer <= 0) {
          executeEnemyAttack(game, e);
        }
        continue;
      }

      if (e.state === 'dashing') {
        e.stateTimer -= dt;
        const moved = A.World.moveWithCollision(game.zone, game.state, e.x, e.y, e.vx * dt, e.vy * dt, e.radius, rt.bossActive);
        e.x = moved.x;
        e.y = moved.y;
        if (Math.random() < 0.55) {
          spawnParticle(rt, { x: e.x, y: e.y, color: e.tmpl.accent, size: 5, life: 0.25 });
        }
        if (A.Utils.dist(e.x, e.y, p.x, p.y) <= e.radius + p.radius + 6) {
          const res = damagePlayer(game, e.tmpl.damage, e, false);
          if (res === 'parried') {
            e.state = 'staggered';
            e.dashChainLeft = 0;
            continue;
          }
          if (res !== 'dodged') {
            e.stateTimer = 0;
          }
        }
        if (e.stateTimer <= 0 || moved.hit) {
          if (e.dashChainLeft && e.dashChainLeft > 0) {
            e.dashChainLeft -= 1;
            const nextAng = A.Utils.angleBetween(e.x, e.y, p.x, p.y);
            e.facing = nextAng;
            e.state = 'windup';
            e.stateTimer = 0.28;
            e.chainNextDash = true;
            e.telegraph = { kind: 'line', angle: nextAng, length: 220, color: e.tmpl.accent };
          } else {
            e.state = 'recover';
            e.stateTimer = e.isBoss ? (e.phase >= 2 ? 0.34 : 0.42) : 0.48;
          }
        }
        continue;
      }

      if (e.state === 'recover') {
        e.stateTimer -= dt;
        if (e.stateTimer <= 0) {
          e.state = 'chase';
        }
        continue;
      }

      // CHASE & ATTACK SELECTION
      e.facing = angToPlayer;
      const phaseSpd = e.phase === 3 ? 1.24 : e.phase === 2 ? 1.14 : 1;
      const moveSpd = e.tmpl.speed * spdMult * e.slowFactor * phaseSpd;

      if (e.attackCd <= 0 && dToPlayer <= e.tmpl.range) {
        const isRangedAi =
          e.tmpl.ai === 'ranged' ||
          e.tmpl.ai === 'ranged_burst' ||
          e.tmpl.ai === 'curse_caster' ||
          e.tmpl.ai === 'duelist_mage' ||
          e.tmpl.ai === 'duelist_archon';
        if (!isRangedAi || A.World.hasLineOfSight(game.zone, game.state, e.x, e.y, p.x, p.y, rt.bossActive)) {
          beginEnemyWindup(game, e, angToPlayer);
          continue;
        }
      }

      // Ranged enemies keep a comfortable distance
      const isRangedKeep =
        e.tmpl.ai === 'ranged' ||
        e.tmpl.ai === 'ranged_burst' ||
        e.tmpl.ai === 'curse_caster' ||
        e.tmpl.ai === 'duelist_mage' ||
        e.tmpl.ai === 'duelist_archon';
      const keepDist = isRangedKeep ? 165 : 34;
      if (dToPlayer > keepDist) {
        const moved = A.World.moveWithCollision(
          game.zone,
          game.state,
          e.x,
          e.y,
          Math.cos(angToPlayer) * moveSpd * dt,
          Math.sin(angToPlayer) * moveSpd * dt,
          e.radius,
          rt.bossActive
        );
        e.x = moved.x;
        e.y = moved.y;
      } else if (isRangedKeep && dToPlayer < 110) {
        const moved = A.World.moveWithCollision(
          game.zone,
          game.state,
          e.x,
          e.y,
          -Math.cos(angToPlayer) * moveSpd * 0.6 * dt,
          -Math.sin(angToPlayer) * moveSpd * 0.6 * dt,
          e.radius,
          rt.bossActive
        );
        e.x = moved.x;
        e.y = moved.y;
      }
    }
  }

  function beginEnemyWindup(game, e, ang) {
    e.state = 'windup';
    e.facing = ang;
    const phaseWindup = e.phase === 3 ? 0.78 : e.phase === 2 ? 0.86 : 1;
    e.stateTimer = e.tmpl.windup * phaseWindup;

    if (e.isBoss) {
      e.attackPattern = (e.attackPattern + 1) % 3;
      const pat = e.attackPattern;
      const dashBosses = ['boss_censor', 'boss_hunter', 'boss_forest', 'boss_valrek', 'boss_astrey', 'boss_eclipse', 'boss_vex'];
      if (dashBosses.includes(e.tmpl.ai) && pat === 0) {
        e.telegraph = { kind: 'line', angle: ang, length: 245, color: e.tmpl.accent };
      } else if (pat === 2) {
        e.telegraph = { kind: 'circle', x: e.x, y: e.y, radius: 122, color: e.tmpl.accent };
      } else {
        e.telegraph = { kind: 'cast', color: e.tmpl.accent };
      }
      return;
    }

    if (e.tmpl.ai === 'slam' || e.tmpl.ai === 'slam_venom') {
      e.telegraph = { kind: 'circle', x: e.x, y: e.y, radius: e.tmpl.range + 18, color: e.tmpl.ai === 'slam_venom' ? '#7eff70' : '#ff7066' };
    } else if (e.tmpl.ai === 'dasher') {
      e.telegraph = { kind: 'line', angle: ang, length: 170, color: '#ff9066' };
    } else if (e.tmpl.ai === 'melee' || e.tmpl.ai === 'shield_knight') {
      e.telegraph = { kind: 'cone', angle: ang, radius: e.tmpl.range + 16, color: '#ff6b6b' };
    } else {
      e.telegraph = { kind: 'cast', color: e.tmpl.projColor || '#d49eff' };
    }
  }

  function executeEnemyAttack(game, e) {
    const p = game.player;
    const rt = game.rt;
    const t = e.tmpl;
    e.telegraph = null;

    // Follow-up dash in a multi-dash boss combo!
    if (e.chainNextDash) {
      e.chainNextDash = false;
      e.state = 'dashing';
      e.stateTimer = 0.34;
      const spd = t.ai === 'boss_eclipse' ? 560 : 510;
      e.vx = Math.cos(e.facing) * spd;
      e.vy = Math.sin(e.facing) * spd;
      return;
    }

    const phaseCd = e.phase === 3 ? 0.72 : e.phase === 2 ? 0.84 : 1;
    e.attackCd = t.attackCd * phaseCd;

    if (e.isBoss) {
      executeBossAttack(game, e);
      return;
    }

    const ang = e.facing;
    if (t.ai === 'ranged') {
      fireEnemyProj(game, e, ang, t.projSpeed, t.damage, t.projColor);
      e.state = 'recover';
      e.stateTimer = 0.35;
    } else if (t.ai === 'ranged_burst') {
      for (const spread of [-0.22, 0, 0.22]) {
        fireEnemyProj(game, e, ang + spread, t.projSpeed, t.damage, t.projColor);
      }
      e.state = 'recover';
      e.stateTimer = 0.42;
    } else if (t.ai === 'duelist_mage') {
      // Dark Mage Duelist: snappy 2-shot fan + occasional shadow wave
      for (const sp of [-0.12, 0.12]) {
        fireEnemyProj(game, e, ang + sp, t.projSpeed, t.damage, t.projColor, 8);
      }
      e.state = 'recover';
      e.stateTimer = 0.34;
    } else if (t.ai === 'duelist_archon') {
      // Dark Coven Archon: 3-shot burst + delayed curse blast under player
      for (const sp of [-0.24, 0, 0.24]) {
        fireEnemyProj(game, e, ang + sp, t.projSpeed, t.damage, t.projColor, 9);
      }
      rt.hazards.push({
        kind: 'enemy_blast',
        owner: e,
        x: p.x,
        y: p.y,
        radius: 58,
        damage: t.damage * 1.05,
        timer: 0.8,
        maxTimer: 0.8,
        color: '#ff85d0'
      });
      e.state = 'recover';
      e.stateTimer = 0.42;
    } else if (t.ai === 'curse_caster') {
      // Fires 2 bolts + drops a delayed curse blast under player!
      for (const spread of [-0.16, 0.16]) {
        fireEnemyProj(game, e, ang + spread, t.projSpeed, t.damage * 0.9, t.projColor, 8);
      }
      rt.hazards.push({
        kind: 'enemy_blast',
        owner: e,
        x: p.x,
        y: p.y,
        radius: 54,
        damage: t.damage,
        timer: 0.85,
        maxTimer: 0.85,
        color: t.projColor || '#c388ff'
      });
      e.state = 'recover';
      e.stateTimer = 0.48;
    } else if (t.ai === 'dasher') {
      e.state = 'dashing';
      e.stateTimer = 0.28;
      e.vx = Math.cos(ang) * 450;
      e.vy = Math.sin(ang) * 450;
    } else if (t.ai === 'slam' || t.ai === 'slam_venom') {
      rt.effects.push({ kind: 'ring', x: e.x, y: e.y, radius: 14, maxRadius: t.range + 18, color: t.ai === 'slam_venom' ? '#70f580' : '#ff7b66', life: 0.3, maxLife: 0.3 });
      rt.screenShake = Math.max(rt.screenShake, 4.5);
      if (A.Utils.dist(e.x, e.y, p.x, p.y) <= t.range + 18 + p.radius * 0.5) {
        damagePlayer(game, t.damage, e, false);
      }
      if (t.ai === 'slam_venom') {
        rt.hazards.push({
          kind: 'venom_pool',
          owner: e,
          x: e.x,
          y: e.y,
          radius: 56,
          damage: 9,
          timer: 3.4,
          maxTimer: 3.4,
          tickTimer: 0.4,
          color: '#57e87a'
        });
      }
      e.state = 'recover';
      e.stateTimer = 0.52;
    } else {
      // Melee / Shield Knight slash
      rt.effects.push({ kind: 'slash', x: e.x, y: e.y, angle: ang, radius: t.range + 14, color: t.accent, life: 0.2, maxLife: 0.2 });
      const d = A.Utils.dist(e.x, e.y, p.x, p.y);
      const adiff = Math.abs(A.Utils.normalizeAngle(A.Utils.angleBetween(e.x, e.y, p.x, p.y) - ang));
      if (d <= t.range + 18 + p.radius && adiff < 1.15) {
        const res = damagePlayer(game, t.damage, e, false);
        if (res === 'parried') return;
      }
      e.state = 'recover';
      e.stateTimer = 0.38;
    }
  }

  function executeBossAttack(game, e) {
    const p = game.player;
    const rt = game.rt;
    const t = e.tmpl;
    const ang = A.Utils.angleBetween(e.x, e.y, p.x, p.y);
    const pat = e.attackPattern;

    if (t.ai === 'boss_censor') {
      // Censor of Silence (Library Floor I)
      if (pat === 0) {
        e.state = 'dashing';
        e.stateTimer = 0.36;
        e.vx = Math.cos(e.facing) * 470;
        e.vy = Math.sin(e.facing) * 470;
        return;
      } else if (pat === 1) {
        const count = e.phase === 2 ? 5 : 3;
        for (let i = 0; i < count; i++) {
          const sp = (i - (count - 1) / 2) * 0.2;
          fireEnemyProj(game, e, ang + sp, t.projSpeed, t.damage, t.projColor, 9);
        }
        rt.hazards.push({
          kind: 'enemy_blast',
          owner: e,
          x: p.x,
          y: p.y,
          radius: 60,
          damage: t.damage * 1.1,
          timer: 0.78,
          maxTimer: 0.78,
          color: '#ffd573'
        });
      } else {
        rt.effects.push({ kind: 'ring', x: e.x, y: e.y, radius: 16, maxRadius: 122, color: '#ffd573', life: 0.34, maxLife: 0.34 });
        if (A.Utils.dist(e.x, e.y, p.x, p.y) <= 125) damagePlayer(game, t.damage * 1.05, e, false);
        const n = e.phase === 2 ? 10 : 7;
        for (let i = 0; i < n; i++) {
          fireEnemyProj(game, e, (i / n) * Math.PI * 2, t.projSpeed * 0.82, t.damage * 0.9, '#cfa6ff', 8);
        }
      }
      e.state = 'recover';
      e.stateTimer = 0.4;
    } else if (t.ai === 'boss_library') {
      // Archivist Foliant (Library Floor II — Seal of Knowledge)
      if (pat === 0) {
        const count = e.phase === 2 ? 9 : 6;
        for (let i = 0; i < count; i++) {
          const sp = (i - (count - 1) / 2) * 0.17;
          fireEnemyProj(game, e, ang + sp, t.projSpeed, t.damage, t.projColor, 9);
        }
      } else if (pat === 1) {
        const blasts = e.phase === 2 ? 4 : 3;
        for (let i = 0; i < blasts; i++) {
          rt.hazards.push({
            kind: 'enemy_blast',
            owner: e,
            x: p.x + (i === 0 ? 0 : A.Utils.randRange(-100, 100)),
            y: p.y + (i === 0 ? 0 : A.Utils.randRange(-100, 100)),
            radius: 64,
            damage: t.damage * 1.15,
            timer: 0.75 + i * 0.22,
            maxTimer: 0.75 + i * 0.22,
            color: '#d49eff'
          });
        }
      } else {
        const n = e.phase === 2 ? 14 : 10;
        for (let i = 0; i < n; i++) {
          fireEnemyProj(game, e, (i / n) * Math.PI * 2 + (e.phase === 2 ? 0.2 : 0), t.projSpeed * 0.85, t.damage, i % 2 ? '#ffe082' : '#e2a3ff', 8);
        }
      }
      e.state = 'recover';
      e.stateTimer = 0.38;
    } else if (t.ai === 'boss_hunter') {
      // Dusk Hunter (Forest Outskirts Boss)
      if (pat === 0) {
        e.state = 'dashing';
        e.stateTimer = 0.38;
        e.dashChainLeft = e.phase === 2 ? 1 : 0;
        e.vx = Math.cos(e.facing) * 530;
        e.vy = Math.sin(e.facing) * 530;
        return;
      } else if (pat === 1) {
        const count = e.phase === 2 ? 7 : 5;
        for (let i = 0; i < count; i++) {
          const sp = (i - (count - 1) / 2) * 0.18;
          fireEnemyProj(game, e, ang + sp, t.projSpeed, t.damage, '#78ffcb', 8);
        }
      } else {
        rt.effects.push({ kind: 'ring', x: e.x, y: e.y, radius: 16, maxRadius: 126, color: '#78ffcb', life: 0.34, maxLife: 0.34 });
        if (A.Utils.dist(e.x, e.y, p.x, p.y) <= 130) damagePlayer(game, t.damage * 1.1, e, false);
        const blasts = e.phase === 2 ? 3 : 2;
        for (let i = 0; i < blasts; i++) {
          rt.hazards.push({
            kind: 'enemy_blast',
            owner: e,
            x: p.x + (i === 0 ? 0 : A.Utils.randRange(-90, 90)),
            y: p.y + (i === 0 ? 0 : A.Utils.randRange(-90, 90)),
            radius: 58,
            damage: t.damage,
            timer: 0.72 + i * 0.2,
            maxTimer: 0.72 + i * 0.2,
            color: '#78ffcb'
          });
        }
      }
      e.state = 'recover';
      e.stateTimer = 0.36;
    } else if (t.ai === 'boss_forest') {
      // Horned Patron Stag (Deep Dark Forest — Seal of Nature)
      if (pat === 0) {
        e.state = 'dashing';
        e.stateTimer = 0.42;
        e.dashChainLeft = e.phase === 2 ? 1 : 0;
        e.vx = Math.cos(e.facing) * 520;
        e.vy = Math.sin(e.facing) * 520;
        rt.hazards.push({
          kind: 'enemy_blast',
          owner: e,
          x: e.x,
          y: e.y,
          radius: 66,
          damage: t.damage,
          timer: 0.7,
          maxTimer: 0.7,
          color: '#8affcf'
        });
        return;
      } else if (pat === 1) {
        const count = e.phase === 2 ? 7 : 5;
        for (let i = 0; i < count; i++) {
          const sp = (i - (count - 1) / 2) * 0.22;
          fireEnemyProj(game, e, ang + sp, t.projSpeed, t.damage, '#8affcf', 9);
        }
        rt.hazards.push({
          kind: 'enemy_blast',
          owner: e,
          x: p.x,
          y: p.y,
          radius: 64,
          damage: t.damage * 1.1,
          timer: 0.76,
          maxTimer: 0.76,
          color: '#b6ffe2'
        });
      } else {
        rt.effects.push({ kind: 'ring', x: e.x, y: e.y, radius: 16, maxRadius: 132, color: '#9dffda', life: 0.35, maxLife: 0.35 });
        if (A.Utils.dist(e.x, e.y, p.x, p.y) <= 135) {
          damagePlayer(game, t.damage * 1.15, e, false);
        }
        const n = e.phase === 2 ? 12 : 8;
        for (let i = 0; i < n; i++) {
          fireEnemyProj(game, e, (i / n) * Math.PI * 2, t.projSpeed * 0.8, t.damage * 0.9, '#b6ffe2', 8);
        }
      }
      e.state = 'recover';
      e.stateTimer = 0.38;
    } else if (t.ai === 'boss_valrek') {
      // Bonebreaker Knight Valrek (Catacombs Tier I — Shielded Undead Boss)
      if (pat === 0) {
        e.state = 'dashing';
        e.stateTimer = 0.38;
        e.vx = Math.cos(e.facing) * 490;
        e.vy = Math.sin(e.facing) * 490;
        return;
      } else if (pat === 1) {
        const count = e.phase === 2 ? 6 : 4;
        for (let i = 0; i < count; i++) {
          const sp = (i - (count - 1) / 2) * 0.22;
          fireEnemyProj(game, e, ang + sp, t.projSpeed, t.damage, '#86ffc0', 9);
        }
        const blasts = e.phase === 2 ? 3 : 2;
        for (let i = 0; i < blasts; i++) {
          rt.hazards.push({
            kind: 'enemy_blast',
            owner: e,
            x: p.x + (i === 0 ? 0 : A.Utils.randRange(-95, 95)),
            y: p.y + (i === 0 ? 0 : A.Utils.randRange(-95, 95)),
            radius: 66,
            damage: t.damage * 1.15,
            timer: 0.78 + i * 0.22,
            maxTimer: 0.78 + i * 0.22,
            color: '#7ef7b2'
          });
        }
      } else {
        rt.effects.push({ kind: 'ring', x: e.x, y: e.y, radius: 18, maxRadius: 134, color: '#7ef7b2', life: 0.36, maxLife: 0.36 });
        rt.screenShake = Math.max(rt.screenShake, 7);
        if (A.Utils.dist(e.x, e.y, p.x, p.y) <= 138) damagePlayer(game, t.damage * 1.2, e, false);
        const n = e.phase === 2 ? 10 : 6;
        for (let i = 0; i < n; i++) {
          fireEnemyProj(game, e, (i / n) * Math.PI * 2, t.projSpeed * 0.78, t.damage * 0.9, '#b5ffd6', 8);
        }
      }
      e.state = 'recover';
      e.stateTimer = 0.4;
    } else if (t.ai === 'boss_catacombs') {
      // Basilisk of the Depths (Deep Dungeon Tier II — Seal of the Depths)
      if (pat === 0) {
        const count = e.phase === 2 ? 7 : 5;
        for (let i = 0; i < count; i++) {
          const sp = (i - (count - 1) / 2) * 0.16;
          fireEnemyProj(game, e, ang + sp, t.projSpeed, t.damage, '#7cff66', 10);
        }
      } else if (pat === 1) {
        const pools = e.phase === 2 ? 4 : 3;
        for (let i = 0; i < pools; i++) {
          rt.hazards.push({
            kind: 'venom_pool',
            owner: e,
            x: p.x + A.Utils.randRange(-85, 85),
            y: p.y + A.Utils.randRange(-85, 85),
            radius: 58,
            damage: 13,
            timer: 5.0,
            maxTimer: 5.0,
            tickTimer: 0.35,
            color: '#4de870'
          });
        }
      } else {
        rt.effects.push({ kind: 'ring', x: e.x, y: e.y, radius: 18, maxRadius: 128, color: '#9dff70', life: 0.35, maxLife: 0.35 });
        if (A.Utils.dist(e.x, e.y, p.x, p.y) <= 132) {
          damagePlayer(game, t.damage * 1.18, e, false);
        }
        const blasts = e.phase === 2 ? 3 : 2;
        for (let i = 0; i < blasts; i++) {
          rt.hazards.push({
            kind: 'enemy_blast',
            owner: e,
            x: p.x + (i === 0 ? 0 : A.Utils.randRange(-90, 90)),
            y: p.y + (i === 0 ? 0 : A.Utils.randRange(-90, 90)),
            radius: 68,
            damage: t.damage * 1.2,
            timer: 0.72 + i * 0.22,
            maxTimer: 0.72 + i * 0.22,
            color: '#b6ff5e'
          });
        }
      }
      e.state = 'recover';
      e.stateTimer = 0.4;
    } else if (t.ai === 'boss_astrey') {
      // Threshold Warden Astrey (Eclipse Tower Floor I — Shielded Duelist Boss)
      if (pat === 0) {
        e.state = 'dashing';
        e.stateTimer = 0.35;
        e.dashChainLeft = e.phase === 2 ? 1 : 0;
        e.vx = Math.cos(e.facing) * 540;
        e.vy = Math.sin(e.facing) * 540;
        return;
      } else if (pat === 1) {
        const count = e.phase === 2 ? 7 : 5;
        for (let i = 0; i < count; i++) {
          const sp = (i - (count - 1) / 2) * 0.17;
          fireEnemyProj(game, e, ang + sp, t.projSpeed, t.damage, '#ffe082', 9);
        }
        const blasts = e.phase === 2 ? 3 : 2;
        for (let i = 0; i < blasts; i++) {
          rt.hazards.push({
            kind: 'enemy_blast',
            owner: e,
            x: p.x + (i === 0 ? 0 : A.Utils.randRange(-95, 95)),
            y: p.y + (i === 0 ? 0 : A.Utils.randRange(-95, 95)),
            radius: 66,
            damage: t.damage * 1.15,
            timer: 0.74 + i * 0.2,
            maxTimer: 0.74 + i * 0.2,
            color: '#ffd06b'
          });
        }
      } else {
        rt.effects.push({ kind: 'ring', x: e.x, y: e.y, radius: 18, maxRadius: 132, color: '#ffd06b', life: 0.36, maxLife: 0.36 });
        if (A.Utils.dist(e.x, e.y, p.x, p.y) <= 136) damagePlayer(game, t.damage * 1.15, e, false);
        const n = e.phase === 2 ? 14 : 10;
        for (let i = 0; i < n; i++) {
          fireEnemyProj(game, e, (i / n) * Math.PI * 2, t.projSpeed * 0.85, t.damage * 0.9, '#ffd06b', 8);
        }
      }
      e.state = 'recover';
      e.stateTimer = 0.35;
    } else if (t.ai === 'boss_seraphim') {
      // Astral Inquisitor Seraphim (Eclipse Tower Floor II)
      if (pat === 0) {
        const count = e.phase === 2 ? 7 : 5;
        for (let i = 0; i < count; i++) {
          const sp = (i - (count - 1) / 2) * 0.16;
          fireEnemyProj(game, e, ang + sp, t.projSpeed, t.damage, '#a8d1ff', 9);
        }
      } else if (pat === 1) {
        const blasts = e.phase === 2 ? 5 : 3;
        for (let i = 0; i < blasts; i++) {
          rt.hazards.push({
            kind: 'enemy_blast',
            owner: e,
            x: p.x + (i === 0 ? 0 : A.Utils.randRange(-125, 125)),
            y: p.y + (i === 0 ? 0 : A.Utils.randRange(-125, 125)),
            radius: 70,
            damage: t.damage * 1.18,
            timer: 0.72 + i * 0.18,
            maxTimer: 0.72 + i * 0.18,
            color: '#a8d1ff'
          });
        }
      } else {
        rt.effects.push({ kind: 'ring', x: e.x, y: e.y, radius: 18, maxRadius: 132, color: '#c39eff', life: 0.36, maxLife: 0.36 });
        if (A.Utils.dist(e.x, e.y, p.x, p.y) <= 134) damagePlayer(game, t.damage, e, false);
        const n = e.phase === 2 ? 16 : 11;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2;
          fireEnemyProj(game, e, a, t.projSpeed * 0.85, t.damage * 0.92, i % 2 ? '#a8d1ff' : '#c39eff', 9);
        }
      }
      e.state = 'recover';
      e.stateTimer = e.phase === 2 ? 0.3 : 0.38;
    } else if (t.ai === 'boss_eclipse') {
      // Lord Malakor — 3-Phase Final Boss!
      if (pat === 0) {
        e.state = 'dashing';
        e.stateTimer = 0.35;
        e.dashChainLeft = e.phase === 3 ? 2 : e.phase === 2 ? 1 : 0;
        e.vx = Math.cos(e.facing) * 550;
        e.vy = Math.sin(e.facing) * 550;
        return;
      } else if (pat === 1) {
        const blasts = e.phase === 3 ? 5 : e.phase === 2 ? 4 : 3;
        for (let i = 0; i < blasts; i++) {
          rt.hazards.push({
            kind: 'enemy_blast',
            owner: e,
            x: p.x + (i === 0 ? 0 : A.Utils.randRange(-120, 120)),
            y: p.y + (i === 0 ? 0 : A.Utils.randRange(-120, 120)),
            radius: 70,
            damage: t.damage * 1.15,
            timer: 0.72 + i * 0.18,
            maxTimer: 0.72 + i * 0.18,
            color: '#ffd06b'
          });
        }
        const fan = e.phase === 3 ? [-0.36, -0.18, 0, 0.18, 0.36] : [-0.24, 0, 0.24];
        for (const sp of fan) {
          fireEnemyProj(game, e, ang + sp, t.projSpeed, t.damage, '#c388ff', 9);
        }
      } else {
        rt.effects.push({ kind: 'ring', x: e.x, y: e.y, radius: 18, maxRadius: 136, color: '#ffcf66', life: 0.38, maxLife: 0.38 });
        if (A.Utils.dist(e.x, e.y, p.x, p.y) <= 138) {
          damagePlayer(game, t.damage * 1.1, e, false);
        }
        const n = e.phase === 3 ? 18 : e.phase === 2 ? 14 : 10;
        for (let i = 0; i < n; i++) {
          fireEnemyProj(
            game,
            e,
            (i / n) * Math.PI * 2 + (e.phase >= 2 ? 0.14 : 0),
            t.projSpeed * 0.86,
            t.damage * 0.95,
            i % 2 ? '#ffcf66' : '#b782ff',
            9
          );
        }
      }
      e.state = 'recover';
      e.stateTimer = e.phase === 3 ? 0.26 : e.phase === 2 ? 0.32 : 0.4;
    } else if (t.ai === 'boss_vex') {
      // High Duelist Vex — rolls, parries, multi-dash & mirror fans!
      if (pat === 0) {
        e.state = 'dashing';
        e.stateTimer = 0.34;
        e.dashChainLeft = e.phase === 2 ? 2 : 1;
        e.vx = Math.cos(e.facing) * 560;
        e.vy = Math.sin(e.facing) * 560;
        return;
      } else if (pat === 1) {
        const count = e.phase === 2 ? 7 : 5;
        for (let i = 0; i < count; i++) {
          const sp = (i - (count - 1) / 2) * 0.16;
          fireEnemyProj(game, e, ang + sp, t.projSpeed, t.damage, i % 2 ? '#ff85d0' : '#c97aff', 9);
        }
        // Vex also briefly raises parry stance after a burst in phase 2
        if (e.phase === 2 && e.parryCd <= 0) {
          e.parryStanceTimer = 0.55;
          e.parryCd = t.parryCd;
        }
      } else {
        rt.effects.push({ kind: 'ring', x: e.x, y: e.y, radius: 16, maxRadius: 128, color: '#e08cff', life: 0.34, maxLife: 0.34 });
        if (A.Utils.dist(e.x, e.y, p.x, p.y) <= 130) {
          damagePlayer(game, t.damage * 1.1, e, false);
        }
        const n = e.phase === 2 ? 12 : 8;
        for (let i = 0; i < n; i++) {
          fireEnemyProj(game, e, (i / n) * Math.PI * 2, t.projSpeed * 0.88, t.damage * 0.9, '#e08cff', 8);
        }
      }
      e.state = 'recover';
      e.stateTimer = e.phase === 2 ? 0.28 : 0.36;
    }
  }

  function updateParticlesAndEffects(rt, dt) {
    for (let i = rt.particles.length - 1; i >= 0; i--) {
      const pt = rt.particles[i];
      pt.life -= dt;
      if (pt.life <= 0) {
        rt.particles.splice(i, 1);
        continue;
      }
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += pt.gravity * dt;
      pt.vx *= 0.96;
      pt.vy *= 0.96;
    }

    for (let i = rt.effects.length - 1; i >= 0; i--) {
      const ef = rt.effects[i];
      ef.life -= dt;
      if (ef.life <= 0) rt.effects.splice(i, 1);
    }

    for (let i = rt.floatingTexts.length - 1; i >= 0; i--) {
      const ft = rt.floatingTexts[i];
      ft.life -= dt;
      ft.y += ft.vy * dt;
      ft.vy *= 0.95;
      if (ft.life <= 0) rt.floatingTexts.splice(i, 1);
    }
  }

  A.Entities = {
    createPlayer,
    createEnemy,
    spawnParticle,
    burstParticles,
    addFloatingText,
    castPlayerSpell,
    damagePlayer,
    damageEnemy,
    updateProjectiles,
    updateHazards,
    updateEnemies,
    updateParticlesAndEffects
  };
})(window);
