/* ==========================================================================
   civ.js — Civilization Strategy Layer: Days/Turns, Era Tech Tree,
   Academy Wing Buildings, Council Decree Cards, and Unified Stat Aggregator
   ========================================================================== */
(function (global) {
  'use strict';

  const A = (global.ARCANUM = global.ARCANUM || {});

  function getCurrentEra(state) {
    const D = A.Data;
    let maxEra = 1;
    for (const tech of D.TECHS) {
      if (state.unlockedTechs[tech.id] && tech.era > maxEra) {
        maxEra = tech.era;
      }
    }
    return D.ERAS.find((e) => e.id === maxEra) || D.ERAS[0];
  }

  function getMaxCardSlots(state) {
    let slots = 2;
    for (const tech of A.Data.TECHS) {
      if (state.unlockedTechs[tech.id] && tech.mods && tech.mods.extraCardSlot) {
        slots += tech.mods.extraCardSlot;
      }
    }
    return Math.min(4, slots);
  }

  // Aggregates every passive modifier from Order, Difficulty, Gear, Techs, Buildings, Active Cards, Day Event & Elixir
  function computePlayerStats(state) {
    const D = A.Data;
    const order = D.ORDERS[state.orderId] || D.ORDERS.phoenix;
    const diff = D.DIFFICULTIES[state.difficultyId] || D.DIFFICULTIES.duelist;

    const stats = {
      maxHp: 95,
      maxMana: 90,
      maxStamina: 100,
      hpRegen: 0,
      manaRegen: 8.5,
      manaRegenMult: 1,
      staminaRegen: 25,
      moveSpeed: 202,
      spellPower: 1.0,
      ignisBonus: 0,
      critChance: 0.06,
      critDmg: 1.55,
      defense: 0,
      manaCostMult: 1.0,
      cooldownMult: 1.0,
      rollStaminaMult: diff.staminaCostMult,
      rollIFrames: diff.rollIFrames,
      parryWindow: diff.parryWindow,
      parryManaBonus: diff.parryManaBonus || 18,
      parryHeal: 0,
      parryReflectMult: 2.0,
      riposteBonus: 1.7,
      healOnKill: 0,
      bossDmgMult: 1.0,
      maxFlasks: (diff.baseFlasks || 3) + (state.extraFlaskShards || 0),
      flaskHeal: 42,
      knowledgeMult: 1.0,
      lootMult: diff.aetherRewardMult || 1.0,
      shopDiscount: 0,
      sellBonus: 0,
      secretSense: false,
      enemyDmgMult: diff.enemyDmgMult,
      turnGoldBonus: 0,
      turnAetherBonus: 0,
      turnKnowledgeBonus: 0,
      turnAllMult: 1.0,
      turnGoldMult: 1.0
    };

    const applyMods = (m) => {
      if (!m) return;
      if (m.maxHp) stats.maxHp += m.maxHp;
      if (m.maxHpFlat) stats.maxHp += m.maxHpFlat;
      if (m.maxMana) stats.maxMana += m.maxMana;
      if (m.maxManaFlat) stats.maxMana += m.maxManaFlat;
      if (m.maxStamina) stats.maxStamina += m.maxStamina;
      if (m.hpRegen) stats.hpRegen += m.hpRegen;
      if (m.manaRegen) stats.manaRegen += m.manaRegen;
      if (m.manaRegenMult) stats.manaRegenMult += m.manaRegenMult;
      if (m.staminaRegen) stats.staminaRegen += m.staminaRegen;
      if (m.moveSpeed) stats.moveSpeed += m.moveSpeed;
      if (m.spellPower) stats.spellPower += m.spellPower;
      if (m.spellDmgMult) stats.spellPower += m.spellDmgMult;
      if (m.ignisBonus) stats.ignisBonus += m.ignisBonus;
      if (m.critChance) stats.critChance += m.critChance;
      if (m.critDmg) stats.critDmg += m.critDmg;
      if (m.defense) stats.defense += m.defense;
      if (m.manaCostMult) stats.manaCostMult += m.manaCostMult;
      if (m.cooldownMult) stats.cooldownMult += m.cooldownMult;
      if (m.rollStaminaMult) stats.rollStaminaMult += m.rollStaminaMult;
      if (m.rollIFrames) stats.rollIFrames += m.rollIFrames;
      if (m.parryWindow) stats.parryWindow += m.parryWindow;
      if (m.parryWindowBonus) stats.parryWindow += m.parryWindowBonus;
      if (m.parryManaBonus) stats.parryManaBonus += m.parryManaBonus;
      if (m.parryHeal) stats.parryHeal += m.parryHeal;
      if (m.parryReflectMult) stats.parryReflectMult += m.parryReflectMult;
      if (m.riposteBonus) stats.riposteBonus += m.riposteBonus;
      if (m.healOnKill) stats.healOnKill += m.healOnKill;
      if (m.bossDmgMult) stats.bossDmgMult += m.bossDmgMult;
      if (m.extraFlask) stats.maxFlasks += m.extraFlask;
      if (m.flaskHealBonus) stats.flaskHeal += m.flaskHealBonus;
      if (m.knowledgeMult) stats.knowledgeMult += m.knowledgeMult;
      if (m.lootMult) stats.lootMult += m.lootMult;
      if (m.shopDiscount) stats.shopDiscount += m.shopDiscount;
      if (m.sellBonus) stats.sellBonus += m.sellBonus;
      if (m.secretSense) stats.secretSense = true;
      if (m.enemyDmgMult) stats.enemyDmgMult += m.enemyDmgMult;
      if (m.turnGold) stats.turnGoldBonus += m.turnGold;
      if (m.turnAether) stats.turnAetherBonus += m.turnAether;
      if (m.turnKnowledge) stats.turnKnowledgeBonus += m.turnKnowledge;
      if (m.turnAllMult) stats.turnAllMult += m.turnAllMult;
      if (m.turnGoldMult) stats.turnGoldMult += m.turnGoldMult;
    };

    // 1. Order
    applyMods(order.mods);

    // 2. Equipped Gear
    const eq = state.equipment || {};
    ['wand', 'robe', 'amulet', 'ring'].forEach((slot) => {
      const itemId = eq[slot];
      if (itemId && D.ITEMS[itemId]) {
        applyMods(D.ITEMS[itemId].stats);
      }
    });

    // 3. Unlocked Techs
    for (const tech of D.TECHS) {
      if (state.unlockedTechs[tech.id]) applyMods(tech.mods);
    }

    // 4. Built Academy Buildings
    for (const b of D.BUILDINGS) {
      if (state.builtBuildings[b.id]) applyMods(b.mods);
    }

    // 5. Active Council Decree Cards
    for (const cardId of state.activeCards || []) {
      const card = D.CARDS[cardId];
      if (card) applyMods(card.mods);
    }

    // 6. Active Day Event
    const evt = D.DAY_EVENTS.find((e) => e.id === state.currentEventId);
    if (evt) applyMods(evt.mods);

    // 7. Temporary Phoenix Elixir buff
    if (state.elixirTimer > 0) {
      stats.spellPower += 0.25;
      stats.hpRegen += 4.0;
    }

    // Safety clamps
    stats.defense = Math.min(0.5, Math.max(0, stats.defense));
    stats.manaCostMult = Math.max(0.5, stats.manaCostMult);
    stats.cooldownMult = Math.max(0.5, stats.cooldownMult);
    stats.rollStaminaMult = Math.max(0.45, stats.rollStaminaMult);
    stats.shopDiscount = Math.min(0.45, Math.max(0, stats.shopDiscount));
    stats.sellBonus = Math.min(0.4, Math.max(0, stats.sellBonus));
    stats.critChance = Math.min(0.75, Math.max(0.02, stats.critChance));
    stats.manaRegen = stats.manaRegen * stats.manaRegenMult;

    return stats;
  }

  const MIN_EXPEDITION_ACTIVITY = 3;

  function canAdvanceDay(state) {
    const progress = state.expeditionActivity || 0;
    if (progress < MIN_EXPEDITION_ACTIVITY) {
      return {
        ok: false,
        progress,
        required: MIN_EXPEDITION_ACTIVITY,
        reason: `Сначала совершите вылазку (${progress}/${MIN_EXPEDITION_ACTIVITY}): побеждайте врагов, открывайте сундуки или зажигайте Жаровни.`
      };
    }
    return { ok: true, progress, required: MIN_EXPEDITION_ACTIVITY };
  }

  function computeTurnYields(state) {
    const stats = computePlayerStats(state);
    let gold = 8 + stats.turnGoldBonus;
    let aether = 8 + stats.turnAetherBonus;
    let knowledge = 6 + stats.turnKnowledgeBonus;

    for (const b of A.Data.BUILDINGS) {
      if (state.builtBuildings[b.id]) {
        gold += b.yields.gold || 0;
        aether += b.yields.aether || 0;
        knowledge += b.yields.knowledge || 0;
      }
    }

    const progress = state.expeditionActivity || 0;
    const fullExpedition = progress >= MIN_EXPEDITION_ACTIVITY;

    gold = Math.max(2, Math.round(gold * stats.turnAllMult * stats.turnGoldMult));
    aether = Math.max(2, Math.round(aether * stats.turnAllMult));
    knowledge = Math.max(2, Math.round(knowledge * stats.turnAllMult * stats.knowledgeMult));

    return { gold, aether, knowledge, fullExpedition, progress, required: MIN_EXPEDITION_ACTIVITY };
  }

  function canUnlockTech(state, techId) {
    const tech = A.Data.TECHS.find((t) => t.id === techId);
    if (!tech) return { ok: false, reason: 'Неизвестная технология' };
    if (state.unlockedTechs[techId]) return { ok: false, reason: 'Уже изучено' };
    for (const req of tech.requires || []) {
      if (!state.unlockedTechs[req]) {
        const reqTech = A.Data.TECHS.find((t) => t.id === req);
        return { ok: false, reason: `Требуется: ${reqTech ? reqTech.name : req}` };
      }
    }
    if (tech.requiresSeals) {
      const sealsCount = Object.values(state.seals || {}).filter(Boolean).length;
      if (sealsCount < tech.requiresSeals) {
        return { ok: false, reason: `Требуется Великих Печатей: ${sealsCount}/${tech.requiresSeals}` };
      }
    }
    if (state.resources.knowledge < tech.cost) {
      return { ok: false, reason: `Не хватает Знаний (${state.resources.knowledge}/${tech.cost})` };
    }
    return { ok: true, tech };
  }

  function unlockTech(state, techId) {
    const check = canUnlockTech(state, techId);
    if (!check.ok) return check;
    const tech = check.tech;
    state.resources.knowledge -= tech.cost;
    state.unlockedTechs[tech.id] = true;

    const bonuses = [];
    if (tech.unlockSpell && !state.unlockedSpells.includes(tech.unlockSpell)) {
      state.unlockedSpells.push(tech.unlockSpell);
      const sp = A.Data.SPELLS[tech.unlockSpell];
      bonuses.push(`Заклинание «${sp.name}»`);
    }
    if (tech.unlockCard && !state.ownedCards.includes(tech.unlockCard)) {
      state.ownedCards.push(tech.unlockCard);
      const c = A.Data.CARDS[tech.unlockCard];
      bonuses.push(`Указ «${c.name}»`);
    }
    if (tech.unlockBuilding) {
      const b = A.Data.BUILDINGS.find((x) => x.id === tech.unlockBuilding);
      if (b) bonuses.push(`Чертеж «${b.name}»`);
    }
    return { ok: true, tech, bonuses };
  }

  function canBuildStructure(state, buildingId) {
    const b = A.Data.BUILDINGS.find((x) => x.id === buildingId);
    if (!b) return { ok: false, reason: 'Неизвестная постройка' };
    if (state.builtBuildings[buildingId]) return { ok: false, reason: 'Уже построено' };
    if (b.requiresTech && !state.unlockedTechs[b.requiresTech]) {
      const req = A.Data.TECHS.find((t) => t.id === b.requiresTech);
      return { ok: false, reason: `Изучите: ${req ? req.name : b.requiresTech}` };
    }
    if (state.resources.gold < b.costGold) {
      return { ok: false, reason: `Нужно ${b.costGold} Золота` };
    }
    if (state.resources.aether < b.costAether) {
      return { ok: false, reason: `Нужно ${b.costAether} Эфира` };
    }
    return { ok: true, building: b };
  }

  function buildStructure(state, buildingId) {
    const check = canBuildStructure(state, buildingId);
    if (!check.ok) return check;
    const b = check.building;
    state.resources.gold -= b.costGold;
    state.resources.aether -= b.costAether;
    state.builtBuildings[b.id] = true;
    return { ok: true, building: b };
  }

  function toggleCardSlot(state, cardId) {
    if (!state.ownedCards.includes(cardId)) return { ok: false, reason: 'Карточка не получена' };
    const idx = state.activeCards.indexOf(cardId);
    if (idx >= 0) {
      state.activeCards.splice(idx, 1);
      return { ok: true, equipped: false };
    }
    const maxSlots = getMaxCardSlots(state);
    if (state.activeCards.length >= maxSlots) {
      return { ok: false, reason: `Все ${maxSlots} слота заняты. Снимите другой указ.` };
    }
    state.activeCards.push(cardId);
    return { ok: true, equipped: true };
  }

  function advanceDay(state) {
    const check = canAdvanceDay(state);
    if (!check.ok) {
      return { ok: false, reason: check.reason, progress: check.progress, required: check.required };
    }
    const yields = computeTurnYields(state);
    state.day += 1;
    state.resources.gold += yields.gold;
    state.resources.aether += yields.aether;
    state.resources.knowledge += yields.knowledge;
    state.expeditionActivity = 0;

    // Pick a fresh Day Event (avoid immediate duplicate if possible)
    const pool = A.Data.DAY_EVENTS.filter((e) => e.id !== state.currentEventId);
    const evt = A.Utils.pickRandom(pool.length ? pool : A.Data.DAY_EVENTS);
    state.currentEventId = evt.id;

    let extraBonus = null;
    if (evt.instantBonus) {
      state.resources.knowledge += evt.instantBonus.knowledge || 0;
      state.resources.gold += evt.instantBonus.gold || 0;
      extraBonus = evt.instantBonus;
    }

    return { ok: true, day: state.day, yields, event: evt, extraBonus };
  }

  function getDiscountedPrice(state, basePrice) {
    const stats = computePlayerStats(state);
    return Math.max(10, Math.round(basePrice * (1 - stats.shopDiscount)));
  }

  function getSellPrice(state, itemId, merchantId) {
    const item = A.Data.ITEMS[itemId];
    if (!item || item.slot === 'key' || item.slot === 'upgrade') return 0;
    const stats = computePlayerStats(state);
    const m = A.Data.MERCHANTS[merchantId] || {};
    const bonusMult = 1 + (stats.sellBonus || 0);

    if (item.slot === 'treasure') {
      const mFactor = m.id === 'velvet' ? 1.2 : m.id === 'morgana' ? 1.08 : 1.0;
      return Math.max(5, Math.round((item.sellPrice || 20) * mFactor * bonusMult));
    }
    if (!item.price || item.price <= 0) return 0;
    const baseRate = m.sellMult || 0.45;
    const rawSell = Math.round(item.price * baseRate * bonusMult);
    // Cap non-treasure sell price strictly below current buy price to prevent buy/sell infinite gold arbitrage
    const curBuyPrice = getDiscountedPrice(state, item.price);
    const maxSafeSell = Math.max(1, Math.min(curBuyPrice - 4, Math.floor(curBuyPrice * 0.85)));
    return Math.max(5, Math.min(rawSell, maxSafeSell));
  }

  A.Civ = {
    getCurrentEra,
    getMaxCardSlots,
    computePlayerStats,
    computeTurnYields,
    canAdvanceDay,
    canUnlockTech,
    unlockTech,
    canBuildStructure,
    buildStructure,
    toggleCardSlot,
    advanceDay,
    getDiscountedPrice,
    getSellPrice
  };
})(window);
