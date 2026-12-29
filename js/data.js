/* ==========================================================================
   data.js — Full Game Database: Orders, Difficulties, Spells, Items,
   Council Decree Cards (18), Era Tech Tree (16), Academy Wings (7),
   Merchants (3), Day Events (10), Enemies & Bosses (16)
   ========================================================================== */
(function (global) {
  'use strict';

  const A = (global.ARCANUM = global.ARCANUM || {});

  // --------------------------------------------------------------------------
  // 4 ORDERS (ФАКУЛЬТЕТЫ / ОРДЕНЫ)
  // --------------------------------------------------------------------------
  const ORDERS = {
    phoenix: {
      id: 'phoenix',
      name: 'Орден Алого Феникса',
      motto: '«Из пепла рождается пламя дуэли»',
      icon: '🔥',
      color: '#d94452',
      accent: '#ffd074',
      robeColor: '#8f2230',
      trimColor: '#e8bc62',
      desc: 'Мастера боевой магии и бесстрашного натиска. Пламя их палочек сметает тьму.',
      bonusText: '+15% урон заклинаний • Старт с «Указом Пылкой Дуэли» • +25% урон Игнис',
      starterCard: 'card_ardent_duel',
      mods: { spellDmgMult: 0.15, ignisBonus: 0.25 }
    },
    owl: {
      id: 'owl',
      name: 'Орден Лазурной Совы',
      motto: '«Знание — вечный свет над бездной»',
      icon: '🦉',
      color: '#5293ff',
      accent: '#c7e0ff',
      robeColor: '#1f3e78',
      trimColor: '#b7d4f5',
      desc: 'Хранители звёздных архивов и тайных эпох. Быстрее всех открывают Древо Эпох.',
      bonusText: '+25 макс. Маны • +20% Знаний • Старт с «Указом Ночного Чтения»',
      starterCard: 'card_night_study',
      mods: { maxManaFlat: 25, knowledgeMult: 0.2 }
    },
    serpent: {
      id: 'serpent',
      name: 'Орден Изумрудного Змея',
      motto: '«Тень открывает двери, закрытые для света»',
      icon: '🐍',
      color: '#34b57e',
      accent: '#9cf2c6',
      robeColor: '#18543d',
      trimColor: '#7be0b2',
      desc: 'Искатели запретных секретов, редких артефактов и смертельных критических ударов.',
      bonusText: '+15% шанс крита • +20% Эфира и Золота • Чуткость к иллюзорным стенам',
      starterCard: 'card_shadow_deals',
      mods: { critChance: 0.15, lootMult: 0.2, secretSense: true }
    },
    stag: {
      id: 'stag',
      name: 'Орден Золотого Оленя',
      motto: '«Непоколебимый щит хранит Академию»',
      icon: '🦌',
      color: '#e6a845',
      accent: '#ffdf9e',
      robeColor: '#6b4c1d',
      trimColor: '#f2ca79',
      desc: 'Стойкие защитники и искусные мастера Протего-парирования.',
      bonusText: '+30 макс. HP • +1 заряд Фляги • Шире окно парирования • «Указ Крепких Стен»',
      starterCard: 'card_bastion_walls',
      mods: { maxHpFlat: 30, extraFlask: 1, parryWindowBonus: 0.07 }
    }
  };

  // --------------------------------------------------------------------------
  // 4 DIFFICULTIES (включая «Дуэлянт Затмения» между Soulslike-lite и Хардкором)
  // --------------------------------------------------------------------------
  const DIFFICULTIES = {
    apprentice: {
      id: 'apprentice',
      name: 'Ученик',
      subtitle: 'Умеренное испытание',
      icon: '🕯',
      badge: 'Комфортный',
      desc: 'Спокойное исследование замка, Тёмного Леса и подземелий без потери Эфира при гибели.',
      details: 'Урон врагов 85% • HP врагов 95% • 3 Фляги • При гибели Эфир сохраняется (100%)',
      enemyDmgMult: 0.85,
      enemyHpMult: 0.95,
      enemySpeedMult: 0.96,
      parryWindow: 0.30,
      rollIFrames: 0.32,
      staminaCostMult: 0.85,
      aetherLossRatio: 0.0,
      aetherRewardMult: 0.95,
      baseFlasks: 3
    },
    keeper: {
      id: 'keeper',
      name: 'Хранитель',
      subtitle: 'Суровый Soulslike-lite',
      icon: '⚔',
      badge: 'Баланс',
      desc: 'Требовательные тактические дуэли и скудные припасы. Половина Эфира остаётся в Пятне Эфира.',
      details: 'Урон врагов 115% • HP врагов 115% • 50% Эфира в Пятне Эфира • Артефакты сохраняются',
      enemyDmgMult: 1.15,
      enemyHpMult: 1.15,
      enemySpeedMult: 1.04,
      parryWindow: 0.24,
      rollIFrames: 0.28,
      staminaCostMult: 1.05,
      aetherLossRatio: 0.5,
      aetherRewardMult: 1.0,
      baseFlasks: 3
    },
    duelist: {
      id: 'duelist',
      name: 'Дуэлянт Затмения',
      subtitle: 'Между Soulslike-lite и Хардкором',
      icon: '☽',
      badge: 'Рекомендуется',
      desc: 'Острые, беспощадные поединки с тяжёлыми боссами, где перекат и парирование решают всё.',
      details: 'Урон врагов 140% • HP врагов 132% • 75% Эфира в Пятне • +12% Эфира • Парирование +24 Маны',
      enemyDmgMult: 1.4,
      enemyHpMult: 1.32,
      enemySpeedMult: 1.12,
      parryWindow: 0.20,
      rollIFrames: 0.25,
      staminaCostMult: 1.12,
      aetherLossRatio: 0.75,
      aetherRewardMult: 1.12,
      parryManaBonus: 24,
      baseFlasks: 3
    },
    abyss: {
      id: 'abyss',
      name: 'Архимаг Бездны',
      subtitle: 'Беспощадный Хардкор',
      icon: '💀',
      badge: 'Хардкор',
      desc: 'Жесточайшие дуэли в духе Dark Souls. Всего 2 Фляги на старте, ошибки фатальны, Пятно сгорает при повторной смерти.',
      details: 'Урон врагов 175% • HP врагов 150% • 2 Фляги • 100% Эфира в Пятне • +25% Эфира',
      enemyDmgMult: 1.75,
      enemyHpMult: 1.5,
      enemySpeedMult: 1.18,
      parryWindow: 0.17,
      rollIFrames: 0.22,
      staminaCostMult: 1.22,
      aetherLossRatio: 1.0,
      aetherRewardMult: 1.25,
      parryManaBonus: 28,
      baseFlasks: 2
    }
  };

  // --------------------------------------------------------------------------
  // 8 ORIGINAL LATIN SPELLS (4 Starting + 4 Unlockable via Tech Tree)
  // --------------------------------------------------------------------------
  const SPELLS = {
    lumen: {
      id: 'lumen',
      name: 'Люмен Болт',
      latin: 'Lumen Sagitta',
      icon: '✦',
      color: '#ffe082',
      glowColor: 'rgba(255, 224, 130, 0.75)',
      manaCost: 6,
      cooldown: 0.26,
      damage: 20,
      speed: 560,
      radius: 7,
      range: 520,
      kind: 'projectile',
      starter: true,
      desc: 'Быстрая стрела чистого света. Низкий расход маны, разгоняет мрак и надёжно разит в дуэлях.'
    },
    ignis: {
      id: 'ignis',
      name: 'Игнис Сфера',
      latin: 'Ignis Sphaera',
      icon: '🔥',
      color: '#ff7043',
      glowColor: 'rgba(255, 112, 67, 0.8)',
      manaCost: 18,
      cooldown: 0.62,
      damage: 36,
      splashRadius: 74,
      burnDamage: 6,
      burnDuration: 3.0,
      speed: 390,
      radius: 11,
      range: 460,
      kind: 'fireball',
      starter: true,
      desc: 'Взрывающийся шар пламени. Наносит урон по площади и поджигает врагов на 3 сек.'
    },
    glacius: {
      id: 'glacius',
      name: 'Глациус Копьё',
      latin: 'Glacius Hasta',
      icon: '❄',
      color: '#76d7ff',
      glowColor: 'rgba(118, 215, 255, 0.8)',
      manaCost: 15,
      cooldown: 0.5,
      damage: 28,
      speed: 640,
      radius: 8,
      range: 560,
      pierce: 3,
      slowFactor: 0.52,
      slowDuration: 2.8,
      kind: 'pierce',
      starter: true,
      desc: 'Пронзающее ледяное копьё. Проходит сквозь до 3 врагов и замедляет их.'
    },
    ventus: {
      id: 'ventus',
      name: 'Вентус Волна',
      latin: 'Ventus Pulsum',
      icon: '🌀',
      color: '#9bf2d1',
      glowColor: 'rgba(155, 242, 209, 0.75)',
      manaCost: 14,
      cooldown: 0.72,
      damage: 22,
      waveRadius: 122,
      knockback: 290,
      kind: 'pulse',
      starter: true,
      desc: 'Кольцо магического ветра: отбрасывает врагов, сбивает их снаряды и разрушает иллюзорные стены!'
    },
    fulgur: {
      id: 'fulgur',
      name: 'Фульгур Цепь',
      latin: 'Fulgur Catena',
      icon: '⚡',
      color: '#b3c7ff',
      glowColor: 'rgba(179, 199, 255, 0.85)',
      manaCost: 22,
      cooldown: 0.75,
      damage: 34,
      chainCount: 4,
      chainRange: 190,
      range: 430,
      kind: 'chain',
      starter: false,
      unlockHint: 'Технология «Грозовые Руны» (Эпоха II)',
      desc: 'Мгновенная молния, перескакивающая между 4 ближайшими врагами.'
    },
    umbra: {
      id: 'umbra',
      name: 'Умбра Клинки',
      latin: 'Umbra Laminae',
      icon: '🗡',
      color: '#c48aff',
      glowColor: 'rgba(196, 138, 255, 0.8)',
      manaCost: 20,
      cooldown: 0.58,
      damage: 19,
      projectileCount: 3,
      speed: 470,
      radius: 7,
      range: 520,
      homing: 3.4,
      ignoreShield: true,
      kind: 'homing_burst',
      starter: false,
      unlockHint: 'Технология «Око Истины» (Эпоха II)',
      desc: 'Выпускает 3 самонаводящихся клинка тени, игнорирующих вражеские щиты.'
    },
    solaris: {
      id: 'solaris',
      name: 'Соларис Комета',
      latin: 'Solaris Stella',
      icon: '☀',
      color: '#ffdf6b',
      glowColor: 'rgba(255, 223, 107, 0.9)',
      manaCost: 44,
      cooldown: 2.2,
      damage: 46,
      splashRadius: 90,
      staggerDuration: 0.75,
      range: 460,
      kind: 'meteor',
      starter: false,
      unlockHint: 'Технология «Солнечный Зенит» (Эпоха III, 1 Печать)',
      desc: 'Обрушивает сияющую комету в указанную точку, оглушая врагов и сжигая нежить. Боссы частично устойчивы к взрыву и повторному оглушению.'
    },
    eclipsis: {
      id: 'eclipsis',
      name: 'Экслипсис Разлом',
      latin: 'Eclipsis Ruptura',
      icon: '🌑',
      color: '#9b59ff',
      glowColor: 'rgba(155, 89, 255, 0.9)',
      manaCost: 52,
      cooldown: 3.0,
      damage: 54,
      pullRadius: 128,
      duration: 1.15,
      range: 440,
      kind: 'void_rift',
      starter: false,
      unlockHint: 'Технология «Владычество Эфира» (Эпоха IV, 2 Печати)',
      desc: 'Открывает разлом затмения: стягивает врагов в центр и взрывается звёздной волной. Высокая цена маны и долгая перезарядка.'
    }
  };

  // --------------------------------------------------------------------------
  // EQUIPMENT, CONSUMABLES, KEYS & SEALS
  // --------------------------------------------------------------------------
  const ITEMS = {
    // --- WANDS (Палочки) ---
    wand_walnut: {
      id: 'wand_walnut',
      name: 'Ореховая Палочка Ученика',
      slot: 'wand',
      rarity: 'common',
      icon: '✨',
      price: 0,
      stats: { spellPower: 0 },
      desc: 'Верная палочка первокурсника с сердцевиной из искры янтаря.'
    },
    wand_yew_phoenix: {
      id: 'wand_yew_phoenix',
      name: 'Тис и Перо Феникса',
      slot: 'wand',
      rarity: 'rare',
      icon: '🔥',
      price: 165,
      stats: { spellPower: 0.16, critChance: 0.07 },
      desc: 'Отзывается на страсть дуэлянта. +16% сила заклинаний, +7% шанс крита.'
    },
    wand_owl_crystal: {
      id: 'wand_owl_crystal',
      name: 'Кристальный Жезл Совы',
      slot: 'wand',
      rarity: 'rare',
      icon: '🔮',
      price: 190,
      stats: { spellPower: 0.12, maxMana: 30, manaRegen: 3.0 },
      desc: 'Прозрачный хрусталь притягивает эфир. +12% урон, +30 Маны, +3.0 реген Маны/с.'
    },
    wand_blackthorn_druid: {
      id: 'wand_blackthorn_druid',
      name: 'Терновый Посох Тёмного Леса',
      slot: 'wand',
      rarity: 'rare',
      icon: '🌿',
      price: 230,
      stats: { spellPower: 0.22, critChance: 0.09, hpRegen: 0.8 },
      desc: 'Вырезан из корня древнего тиса Проклятой Чащи. +22% урон, +9% крит, +0.8 HP/с.'
    },
    wand_elder_shadow: {
      id: 'wand_elder_shadow',
      name: 'Бузинная Палочка Теней',
      slot: 'wand',
      rarity: 'legendary',
      icon: '⚡',
      price: 390,
      stats: { spellPower: 0.30, critChance: 0.12, manaCostMult: -0.12 },
      desc: 'Легенда о палочке, что не знает поражений в честной дуэли. +30% урон, +12% крит, -12% цена маны.'
    },
    wand_eclipse_scepter: {
      id: 'wand_eclipse_scepter',
      name: 'Скипетр Первого Затмения',
      slot: 'wand',
      rarity: 'legendary',
      icon: '🌑',
      price: 480,
      stats: { spellPower: 0.38, maxMana: 40, critDmg: 0.30 },
      desc: 'Реликвия Первого Ректора. +38% сила заклинаний, +40 Маны, +30% критический урон.'
    },
    wand_coven_ebony: {
      id: 'wand_coven_ebony',
      name: 'Эбеновая Палочка Ковена',
      slot: 'wand',
      rarity: 'epic',
      icon: '🗡',
      price: 360,
      stats: { spellPower: 0.28, critChance: 0.14, parryManaBonus: 12, rollStaminaMult: -0.14 },
      desc: 'Трофей Святилища Тёмного Ковена. +28% сила магии, +14% крит, +12 Маны за парирование, -14% цена переката.'
    },

    // --- ROBES (Мантии) ---
    robe_novice: {
      id: 'robe_novice',
      name: 'Мантия Первокурсника',
      slot: 'robe',
      rarity: 'common',
      icon: '🧥',
      price: 0,
      stats: { maxHp: 0, defense: 0 },
      desc: 'Тёплая шерстяная мантия с гербом вашего Ордена.'
    },
    robe_librarian: {
      id: 'robe_librarian',
      name: 'Плащ Хранителя Архива',
      slot: 'robe',
      rarity: 'rare',
      icon: '🧥',
      price: 155,
      stats: { maxHp: 18, defense: 0.07, knowledgeMult: 0.16 },
      desc: 'Пропитан пылью древних свитков. +18 HP, +7% защита, +16% Знаний.'
    },
    robe_moon_grove: {
      id: 'robe_moon_grove',
      name: 'Мантия Лунной Рощи',
      slot: 'robe',
      rarity: 'rare',
      icon: '🌿',
      price: 205,
      stats: { maxHp: 26, defense: 0.10, moveSpeed: 18, staminaRegen: 7 },
      desc: 'Соткана из серебряного мха. +26 HP, +10% защита, +18 скорость, быстрее выносливость.'
    },
    robe_witch_shroud: {
      id: 'robe_witch_shroud',
      name: 'Покров Болотной Ведьмы',
      slot: 'robe',
      rarity: 'rare',
      icon: '🕸',
      price: 245,
      stats: { maxHp: 22, maxMana: 25, defense: 0.11, spellPower: 0.10 },
      desc: 'Тёмная мантия отшельников Чащи. +22 HP, +25 Маны, +11% защита, +10% сила магии.'
    },
    robe_invisibility: {
      id: 'robe_invisibility',
      name: 'Мантия-Невидимка',
      slot: 'robe',
      rarity: 'legendary',
      icon: '👻',
      price: 380,
      stats: { maxHp: 22, defense: 0.12, rollIFrames: 0.11, moveSpeed: 22 },
      desc: 'Ткань, ускользающая от взгляда Смерти. Продлевает неуязвимость переката и +22 скорость!'
    },
    robe_eclipse_knight: {
      id: 'robe_eclipse_knight',
      name: 'Латы Рыцаря Затмения',
      slot: 'robe',
      rarity: 'legendary',
      icon: '🛡',
      price: 360,
      stats: { maxHp: 52, defense: 0.20, maxStamina: 20 },
      desc: 'Зачарованная броня стражей башни. +52 HP, +20% снижение урона, +20 Выносливости.'
    },

    // --- AMULETS (Амулеты) ---
    amulet_first_flame: {
      id: 'amulet_first_flame',
      name: 'Кулон Первого Пламени',
      slot: 'amulet',
      rarity: 'rare',
      icon: '🔥',
      price: 165,
      stats: { maxHp: 18, flaskHealBonus: 18 },
      desc: 'Хранит искру Жаровни. +18 HP и Фляга Эфира лечит на +18 HP больше.'
    },
    amulet_druid_fang: {
      id: 'amulet_druid_fang',
      name: 'Амулет Волчьей Луны',
      slot: 'amulet',
      rarity: 'rare',
      icon: '🌙',
      price: 195,
      stats: { critChance: 0.08, moveSpeed: 14, healOnKill: 6 },
      desc: 'Трофей охотников Тёмного Леса. +8% крит, +14 скорость, +6 HP за поверженного врага.'
    },
    amulet_time_turner: {
      id: 'amulet_time_turner',
      name: 'Амулет Маховика Времени',
      slot: 'amulet',
      rarity: 'legendary',
      icon: '⏳',
      price: 330,
      stats: { cooldownMult: -0.18, manaRegen: 3.2 },
      desc: 'Песок внутри течёт вспять. -18% перезарядка всех заклинаний и +3.2 реген Маны/с.'
    },
    amulet_sun_emblem: {
      id: 'amulet_sun_emblem',
      name: 'Знак Восходящего Солнца',
      slot: 'amulet',
      rarity: 'legendary',
      icon: '☀',
      price: 310,
      stats: { spellPower: 0.14, parryWindow: 0.06, hpRegen: 1.2 },
      desc: '«Если бы я мог сиять так же ярко...» +14% урон, шире окно парирования, +1.2 HP/сек.'
    },
    amulet_basilisk_heart: {
      id: 'amulet_basilisk_heart',
      name: 'Сердце Василиска',
      slot: 'amulet',
      rarity: 'legendary',
      icon: '💚',
      price: 320,
      stats: { maxHp: 38, critDmg: 0.32, defense: 0.09 },
      desc: 'Окаменевший трофей Глубинного Подземелья. +38 HP, +32% крит. урон, +9% защита.'
    },

    // --- RINGS (Кольца) ---
    ring_chloranthy: {
      id: 'ring_chloranthy',
      name: 'Кольцо Хлорантии',
      slot: 'ring',
      rarity: 'rare',
      icon: '💍',
      price: 145,
      stats: { staminaRegen: 14, maxStamina: 18 },
      desc: 'Зелёный цветок, дарующий лёгкость перекатов. +14 реген выносливости, +18 макс. выносливости.'
    },
    ring_serpent_greed: {
      id: 'ring_serpent_greed',
      name: 'Кольцо Змеиной Жадности',
      slot: 'ring',
      rarity: 'rare',
      icon: '🐍',
      price: 160,
      stats: { lootMult: 0.25, knowledgeMult: 0.12 },
      desc: 'Древний символ охотников за сокровищами. +25% Эфира и Золота, +12% Знаний.'
    },
    ring_havel_mage: {
      id: 'ring_havel_mage',
      name: 'Кольцо Каменного Магистра',
      slot: 'ring',
      rarity: 'rare',
      icon: '💎',
      price: 175,
      stats: { maxHp: 28, defense: 0.12 },
      desc: 'Превращает мантию в крепость. +28 HP и +12% снижение урона.'
    },
    ring_oathbreaker: {
      id: 'ring_oathbreaker',
      name: 'Печатка Тюремщика Бездны',
      slot: 'ring',
      rarity: 'rare',
      icon: '⛓',
      price: 215,
      stats: { bossDmgMult: 0.15, defense: 0.08, maxHp: 18 },
      desc: 'Холодное железо темницы. +15% урон по боссам и нежити, +8% защита, +18 HP.'
    },
    ring_duelist_mirror: {
      id: 'ring_duelist_mirror',
      name: 'Зеркальный Перстень Дуэлянта',
      slot: 'ring',
      rarity: 'legendary',
      icon: '💠',
      price: 265,
      stats: { parryWindow: 0.06, riposteBonus: 0.38, critChance: 0.09 },
      desc: 'Идеальное парирование наносит сокрушительный ответный урон (+38%) и +9% шанс крита.'
    },

    // --- CONSUMABLES & UPGRADES ---
    cons_mana_potion: {
      id: 'cons_mana_potion',
      name: 'Зелье Лазурной Маны',
      slot: 'consumable',
      rarity: 'common',
      icon: '💧',
      price: 45,
      desc: 'Мгновенно восстанавливает 60 Маны (клавиша G).'
    },
    cons_phoenix_elixir: {
      id: 'cons_phoenix_elixir',
      name: 'Эликсир Феникса',
      slot: 'consumable',
      rarity: 'rare',
      icon: '🧪',
      price: 85,
      desc: 'На 25 сек. даёт +25% урона заклинаний и +4 HP/сек. Используйте из Инвентаря.'
    },
    upgrade_flask_shard: {
      id: 'upgrade_flask_shard',
      name: 'Осколок Эфирной Фляги',
      slot: 'upgrade',
      rarity: 'rare',
      icon: '⚗',
      price: 185,
      desc: 'Навсегда увеличивает максимум зарядов Фляги Эфира на +1.'
    },

    // --- KEYS (Ключи от тайных врат и сокровищниц — нельзя продать) ---
    key_archive: {
      id: 'key_archive',
      name: 'Серебряный Ключ Архива',
      slot: 'key',
      rarity: 'rare',
      icon: '🗝',
      price: 110,
      desc: 'Открывает запертое Хранилище Запретной Библиотеки.'
    },
    key_moon: {
      id: 'key_moon',
      name: 'Лунный Ключ Рощи',
      slot: 'key',
      rarity: 'rare',
      icon: '🌙',
      price: 130,
      desc: 'Открывает Лунные Врата в Сумеречном Лесу.'
    },
    key_catacombs: {
      id: 'key_catacombs',
      name: 'Ржавый Ключ Катакомб',
      slot: 'key',
      rarity: 'rare',
      icon: '🔑',
      price: 135,
      desc: 'Открывает Затопленную Сокровищницу в Катакомбах (Ярус I).'
    },
    key_dungeon: {
      id: 'key_dungeon',
      name: 'Железный Ключ Темницы',
      slot: 'key',
      rarity: 'rare',
      icon: '⛓',
      price: 155,
      desc: 'Открывает Камеру Забытых Реликвий в Глубинном Подземелье (Ярус II).'
    },

    // --- SELLABLE TREASURES & LORE RELICS (Трофеи и Ценности для продажи торговцам) ---
    treasure_silver_goblet: {
      id: 'treasure_silver_goblet',
      name: 'Серебряный Кубок Архива',
      slot: 'treasure',
      rarity: 'common',
      icon: '🏆',
      sellPrice: 28,
      desc: 'Потускневший кубок с гербом Ордена Совы. Торговцы с радостью выкупят его за золото.'
    },
    treasure_ancient_coin: {
      id: 'treasure_ancient_coin',
      name: 'Монета Первой Эпохи',
      slot: 'treasure',
      rarity: 'common',
      icon: '💰',
      sellPrice: 34,
      desc: 'Чеканка времён Первого Ректора Альдуина. На обороте — неповреждённое солнце.'
    },
    treasure_ink_seal: {
      id: 'treasure_ink_seal',
      name: 'Восковая Печать Цензора',
      slot: 'treasure',
      rarity: 'rare',
      icon: '🕯',
      sellPrice: 44,
      desc: 'Тяжёлый серебряный штамп, которым запрещали труды о Затмении. Ценится коллекционерами.'
    },
    treasure_amber_shard: {
      id: 'treasure_amber_shard',
      name: 'Осколок Лунного Янтаря',
      slot: 'treasure',
      rarity: 'rare',
      icon: '🔸',
      sellPrice: 48,
      desc: 'Смола древних лесных деревьев, застывшая под светом полной луны.'
    },
    treasure_druid_idol: {
      id: 'treasure_druid_idol',
      name: 'Костяной Идол Чащи',
      slot: 'treasure',
      rarity: 'rare',
      icon: '🗿',
      sellPrice: 62,
      desc: 'Резной оберег старых друидов Тёмного Леса. Хранит слабый запах хвои и пепла.'
    },
    treasure_ossuary_chalice: {
      id: 'treasure_ossuary_chalice',
      name: 'Чаша Изумрудного Склепа',
      slot: 'treasure',
      rarity: 'rare',
      icon: '🏺',
      sellPrice: 68,
      desc: 'Ритуальная чаша из Затопленных Катакомб, инкрустированная потемневшим нефритом.'
    },
    treasure_oath_ring: {
      id: 'treasure_oath_ring',
      name: 'Перстень Клятвопреступника',
      slot: 'treasure',
      rarity: 'rare',
      icon: '💍',
      sellPrice: 78,
      desc: 'Расколотый перстень узника Глубинного Подземелья. Надпись внутри стёрта временем.'
    },
    treasure_star_dust: {
      id: 'treasure_star_dust',
      name: 'Флакон Звёздного Праха',
      slot: 'treasure',
      rarity: 'legendary',
      icon: '🌌',
      sellPrice: 92,
      desc: 'Стеклянная ампула из разрушенной обсерватории. Внутри мерцает живая пыльца звёзд.'
    },
    treasure_eclipse_brooch: {
      id: 'treasure_eclipse_brooch',
      name: 'Брошь Затменного Двора',
      slot: 'treasure',
      rarity: 'legendary',
      icon: '🌑',
      sellPrice: 108,
      desc: 'Знак отличия ближнего круга Малакора. Вельвет и Корвус заплатят за неё щедро.'
    },
    treasure_rector_compass: {
      id: 'treasure_rector_compass',
      name: 'Астролябия Первого Ректора',
      slot: 'treasure',
      rarity: 'legendary',
      icon: '🧭',
      sellPrice: 135,
      desc: 'Золотой прибор Альдуина, некогда указывавший на центр Первого Пламени. Бесценная редкость.'
    },
    treasure_coven_mask: {
      id: 'treasure_coven_mask',
      name: 'Маска Тёмного Дуэлянта',
      slot: 'treasure',
      rarity: 'epic',
      icon: '🎭',
      sellPrice: 110,
      desc: 'Серебряно-обсидиановая маска мага из тайного Ковена под Ведьминой Топью. Очень высоко ценится у скупщиков.'
    }
  };

  // --------------------------------------------------------------------------
  // 18 COLLECTIBLE COUNCIL DECREE CARDS (CIV 6 POLICY CARDS)
  // --------------------------------------------------------------------------
  const CARDS = {
    // Combat (Crimson)
    card_ardent_duel: {
      id: 'card_ardent_duel',
      name: 'Указ Пылкой Дуэли',
      category: 'combat',
      catLabel: 'Боевой указ',
      icon: '🔥',
      desc: '+20% урон заклинаний, но +10% расход Маны.',
      mods: { spellPower: 0.2, manaCostMult: 0.1 }
    },
    card_mirror_shield: {
      id: 'card_mirror_shield',
      name: 'Указ Зеркального Щита',
      category: 'combat',
      catLabel: 'Боевой указ',
      icon: '🛡',
      desc: 'Идеальное парирование лечит 14 HP и усиливает отражённый снаряд до 300%.',
      mods: { parryHeal: 14, parryReflectMult: 1.0 }
    },
    card_crimson_pact: {
      id: 'card_crimson_pact',
      name: 'Указ Багрового Пакта',
      category: 'combat',
      catLabel: 'Боевой указ',
      icon: '⚔',
      desc: '+30% крит. урон; победа над врагом восстанавливает 10 HP.',
      mods: { critDmg: 0.3, healOnKill: 10 }
    },
    card_swift_shadow: {
      id: 'card_swift_shadow',
      name: 'Указ Стремительной Тени',
      category: 'combat',
      catLabel: 'Боевой указ',
      icon: '💨',
      desc: '+24 скорость бега и -30% расход выносливости на перекат.',
      mods: { moveSpeed: 24, rollStaminaMult: -0.3 }
    },

    // Science (Sapphire)
    card_night_study: {
      id: 'card_night_study',
      name: 'Указ Ночного Чтения',
      category: 'science',
      catLabel: 'Научный указ',
      icon: '📖',
      desc: '+35% Знаний из боёв, секретов и ходов Академии.',
      mods: { knowledgeMult: 0.35 }
    },
    card_astral_flow: {
      id: 'card_astral_flow',
      name: 'Указ Астрального Потока',
      category: 'science',
      catLabel: 'Научный указ',
      icon: '✨',
      desc: '+45% восстановление Маны и -15% стоимость заклинаний.',
      mods: { manaRegenMult: 0.45, manaCostMult: -0.15 }
    },
    card_archmage_focus: {
      id: 'card_archmage_focus',
      name: 'Указ Архимага',
      category: 'science',
      catLabel: 'Научный указ',
      icon: '🎓',
      desc: '+15% сила заклинаний и -15% перезарядка заклинаний.',
      mods: { spellPower: 0.15, cooldownMult: -0.15 }
    },
    card_ancient_tomes: {
      id: 'card_ancient_tomes',
      name: 'Указ Древних Фолиантов',
      category: 'science',
      catLabel: 'Научный указ',
      icon: '📜',
      desc: '+10 Знаний каждый новый День-Ход в Совете Академии.',
      mods: { turnKnowledge: 10 }
    },

    // Economy (Amber/Gold)
    card_shadow_deals: {
      id: 'card_shadow_deals',
      name: 'Указ Тайных Сделок',
      category: 'economy',
      catLabel: 'Экономический указ',
      icon: '💰',
      desc: '+28% добыча Эфира и Золота с врагов.',
      mods: { lootMult: 0.28 }
    },
    card_owl_guild: {
      id: 'card_owl_guild',
      name: 'Указ Гильдии Сов',
      category: 'economy',
      catLabel: 'Экономический указ',
      icon: '🦉',
      desc: 'Скидка 20% при покупке и +10% к цене продажи у всех торговцев.',
      mods: { shopDiscount: 0.2, sellBonus: 0.1 }
    },
    card_golden_treasury: {
      id: 'card_golden_treasury',
      name: 'Указ Золотой Казны',
      category: 'economy',
      catLabel: 'Экономический указ',
      icon: '👑',
      desc: '+22 Золота и +16 Эфира каждый новый День-Ход.',
      mods: { turnGold: 22, turnAether: 16 }
    },
    card_treasure_hunter: {
      id: 'card_treasure_hunter',
      name: 'Указ Искателя Тайн',
      category: 'economy',
      catLabel: 'Экономический указ',
      icon: '🗝',
      desc: 'Тонкое чутьё: вплотную у иллюзорной стены слышен едва заметный шёпот; +18% золота за ход.',
      mods: { secretSense: true, turnGoldMult: 0.18 }
    },

    // Relic / Special (Violet)
    card_bastion_walls: {
      id: 'card_bastion_walls',
      name: 'Указ Крепких Стен',
      category: 'relic',
      catLabel: 'Указ Реликвии',
      icon: '🏰',
      desc: '+30 макс. HP и +10% снижение получаемого урона.',
      mods: { maxHp: 30, defense: 0.1 }
    },
    card_praise_sun: {
      id: 'card_praise_sun',
      name: 'Указ «Хвала Солнцу!»',
      category: 'relic',
      catLabel: 'Указ Реликвии',
      icon: '☀',
      desc: '+20% урон по боссам и нежити, +1.8 HP/сек регенерация.',
      mods: { bossDmgMult: 0.2, hpRegen: 1.8 }
    },
    card_one_more_turn: {
      id: 'card_one_more_turn',
      name: 'Указ «Ещё Один Ход»',
      category: 'relic',
      catLabel: 'Указ Реликвии',
      icon: '⏳',
      desc: '+20% ко всем доходам Академии за ход и +12 ко всем характеристикам.',
      mods: { turnAllMult: 0.2, maxHp: 12, maxMana: 12, maxStamina: 12 }
    },
    card_golden_age: {
      id: 'card_golden_age',
      name: 'Указ Золотого Века',
      category: 'relic',
      catLabel: 'Указ Реликвии',
      icon: '🌟',
      desc: 'Вершина цивилизации: +18% урон, +25 HP, +25 Маны, +25% всех доходов.',
      mods: { spellPower: 0.18, maxHp: 25, maxMana: 25, turnAllMult: 0.25, knowledgeMult: 0.18 }
    },
    card_forbidden_archive: {
      id: 'card_forbidden_archive',
      name: 'Указ Запретного Архива',
      category: 'science',
      catLabel: 'Научный указ',
      icon: '📚',
      desc: 'Трофей Архивариуса: +12% сила магии, +22% Знаний и +18 макс. Маны.',
      mods: { spellPower: 0.12, knowledgeMult: 0.22, maxMana: 18 }
    },
    card_alchemist_guild: {
      id: 'card_alchemist_guild',
      name: 'Указ Гильдии Алхимиков',
      category: 'economy',
      catLabel: 'Экономический указ',
      icon: '⚗',
      desc: 'Фляга Эфира лечит на +20 HP больше; +10 Золота и +10 Эфира каждый ход.',
      mods: { flaskHealBonus: 20, turnGold: 10, turnAether: 10 }
    }
  };

  // --------------------------------------------------------------------------
  // 4-ERA TECH TREE (16 TECHNOLOGIES — CIV STYLE)
  // --------------------------------------------------------------------------
  const ERAS = [
    { id: 1, name: 'Эпоха Искры', roman: 'I' },
    { id: 2, name: 'Эпоха Архивов', roman: 'II' },
    { id: 3, name: 'Эпоха Звёзд', roman: 'III' },
    { id: 4, name: 'Эпоха Затмения', roman: 'IV' }
  ];

  const TECHS = [
    // Era I
    {
      id: 'tech_alchemy',
      era: 1,
      name: 'Основы Алхимии',
      cost: 25,
      requires: [],
      desc: 'Открывает постройку «Алхимическая Лаборатория» и усиливает Флягу Эфира (+15 HP).',
      unlockBuilding: 'alchemy_lab',
      mods: { flaskHealBonus: 15 }
    },
    {
      id: 'tech_scripts',
      era: 1,
      name: 'Письмена Древних',
      cost: 25,
      requires: [],
      desc: 'Открывает постройку «Скрипторий» и даёт +15% Знаний за все победы.',
      unlockBuilding: 'scriptorium',
      mods: { knowledgeMult: 0.15 }
    },
    {
      id: 'tech_protego',
      era: 1,
      name: 'Искусство Протего',
      cost: 30,
      requires: [],
      desc: 'Расширяет окно парирования, дарит указ «Зеркальный Щит» и +15 Маны за парирование.',
      unlockCard: 'card_mirror_shield',
      mods: { parryWindow: 0.05, parryManaBonus: 15 }
    },
    {
      id: 'tech_owlery',
      era: 1,
      name: 'Крыло Сов',
      cost: 30,
      requires: [],
      desc: 'Открывает постройку «Совятня» и снижает цены у торговцев на 10%.',
      unlockBuilding: 'owlery',
      mods: { shopDiscount: 0.1 }
    },

    // Era II
    {
      id: 'tech_thunder_runes',
      era: 2,
      name: 'Грозовые Руны',
      cost: 55,
      requires: ['tech_scripts'],
      desc: 'Открывает заклинание «Фульгур Цепь» (цепная молния по 4 врагам)!',
      unlockSpell: 'fulgur',
      mods: { spellPower: 0.06 }
    },
    {
      id: 'tech_magister_council',
      era: 2,
      name: 'Совет Магистров',
      cost: 60,
      requires: ['tech_owlery'],
      desc: '+1 слот Карточек Указов (всего 3!) и дарит указ «Указ Архимага».',
      unlockCard: 'card_archmage_focus',
      mods: { extraCardSlot: 1 }
    },
    {
      id: 'tech_wand_forge',
      era: 2,
      name: 'Тайная Кузня',
      cost: 55,
      requires: ['tech_alchemy'],
      desc: 'Открывает постройку «Кузня Палочек» и даёт +10% шанс критического удара.',
      unlockBuilding: 'wand_forge',
      mods: { critChance: 0.1 }
    },
    {
      id: 'tech_eye_of_truth',
      era: 2,
      name: 'Око Истины',
      cost: 65,
      requires: ['tech_protego'],
      desc: 'Открывает заклинание «Умбра Клинки» и обостряет чутьё к иллюзорным стенам вплотную!',
      unlockSpell: 'umbra',
      mods: { secretSense: true }
    },

    // Era III
    {
      id: 'tech_observatory',
      era: 3,
      name: 'Звёздная Обсерватория',
      cost: 105,
      requires: ['tech_thunder_runes'],
      desc: 'Открывает постройку «Обсерватория» и +20% восстановление Маны.',
      unlockBuilding: 'observatory',
      mods: { manaRegenMult: 0.2 }
    },
    {
      id: 'tech_solar_zenith',
      era: 3,
      name: 'Солнечный Зенит',
      cost: 190,
      requires: ['tech_wand_forge', 'tech_magister_council'],
      requiresSeals: 1,
      desc: 'Открывает заклинание «Соларис Комета» и дарит указ «Хвала Солнцу!» (Требуется минимум 1 Великая Печать).',
      unlockSpell: 'solaris',
      unlockCard: 'card_praise_sun',
      mods: { spellPower: 0.06 }
    },
    {
      id: 'tech_eternal_vessel',
      era: 3,
      name: 'Вечный Сосуд',
      cost: 105,
      requires: ['tech_eye_of_truth'],
      desc: 'Открывает постройку «Оранжерея», +1 заряд Фляги, +24 HP и +18 Выносливости.',
      unlockBuilding: 'sanctum_garden',
      mods: { extraFlask: 1, maxHp: 24, maxStamina: 18 }
    },
    {
      id: 'tech_codex_ages',
      era: 3,
      name: 'Кодекс Веков',
      cost: 115,
      requires: ['tech_magister_council'],
      desc: '+1 слот Карточек Указов (всего 4!) и +20% добыча Эфира.',
      mods: { extraCardSlot: 1, lootMult: 0.2 }
    },

    // Era IV
    {
      id: 'tech_aether_dominion',
      era: 4,
      name: 'Владычество Эфира',
      cost: 260,
      requires: ['tech_observatory', 'tech_solar_zenith'],
      requiresSeals: 2,
      desc: 'Открывает заклинание «Экслипсис Разлом» (космическая воронка)! (Требуется минимум 2 Великие Печати).',
      unlockSpell: 'eclipsis',
      mods: { spellPower: 0.08 }
    },
    {
      id: 'tech_grand_spire',
      era: 4,
      name: 'Великое Чудо Света',
      cost: 175,
      requires: ['tech_solar_zenith', 'tech_codex_ages'],
      desc: 'Открывает постройку Чуда Света «Шпиль Первого Затмения» в центре Академии!',
      unlockBuilding: 'eclipse_spire',
      mods: { maxMana: 25 }
    },
    {
      id: 'tech_duelist_mastery',
      era: 4,
      name: 'Мастерство Дуэлянта',
      cost: 155,
      requires: ['tech_eternal_vessel'],
      desc: '-22% цена переката, ответный удар после парирования наносит +50% урона!',
      mods: { rollStaminaMult: -0.22, riposteBonus: 0.5 }
    },
    {
      id: 'tech_crown_civ',
      era: 4,
      name: 'Венец Цивилизации',
      cost: 185,
      requires: ['tech_aether_dominion', 'tech_duelist_mastery'],
      desc: 'Дарит указ «Указ Золотого Века» и усиливает все ваши характеристики.',
      unlockCard: 'card_golden_age',
      mods: { maxHp: 22, maxMana: 22, spellPower: 0.1 }
    }
  ];

  // --------------------------------------------------------------------------
  // 7 ACADEMY WING BUILDINGS (Visibly Transform the Hub!)
  // --------------------------------------------------------------------------
  const BUILDINGS = [
    {
      id: 'alchemy_lab',
      name: 'Алхимическая Лаборатория',
      icon: '⚗',
      requiresTech: 'tech_alchemy',
      costGold: 80,
      costAether: 65,
      yields: { gold: 10, aether: 7, knowledge: 4 },
      mods: { extraFlask: 1 },
      hubSpot: { tx: 8, ty: 5 },
      desc: 'Кипящие котлы в северо-западном зале. +1 заряд Фляги Эфира, +10 Золота, +7 Эфира и +4 Знаний за ход.'
    },
    {
      id: 'scriptorium',
      name: 'Скрипторий Парящих Свитков',
      icon: '📚',
      requiresTech: 'tech_scripts',
      costGold: 75,
      costAether: 70,
      yields: { gold: 6, aether: 7, knowledge: 14 },
      mods: { maxMana: 15 },
      hubSpot: { tx: 21, ty: 5 },
      desc: 'Зачарованные перья переписывают хроники в северо-восточном зале. +14 Знаний за ход и +15 Маны.'
    },
    {
      id: 'owlery',
      name: 'Башня Совятни',
      icon: '🦉',
      requiresTech: 'tech_owlery',
      costGold: 95,
      costAether: 80,
      yields: { gold: 15, aether: 12, knowledge: 5 },
      mods: { shopDiscount: 0.08, sellBonus: 0.08 },
      hubSpot: { tx: 8, ty: 14 },
      desc: 'Почтовые совы доставляют артефакты. +15 Золота, +12 Эфира за ход, -8% цены покупки и +8% к продаже.'
    },
    {
      id: 'wand_forge',
      name: 'Кузня Палочек',
      icon: '🔨',
      requiresTech: 'tech_wand_forge',
      costGold: 135,
      costAether: 115,
      yields: { gold: 12, aether: 12, knowledge: 7 },
      mods: { spellPower: 0.12 },
      hubSpot: { tx: 21, ty: 14 },
      desc: 'Искрящаяся наковальня в восточном крыле. +12% сила всех заклинаний и стабильный доход.'
    },
    {
      id: 'observatory',
      name: 'Астральная Обсерватория',
      icon: '🔭',
      requiresTech: 'tech_observatory',
      costGold: 185,
      costAether: 160,
      yields: { gold: 12, aether: 20, knowledge: 22 },
      mods: { manaRegen: 2.8, critChance: 0.07 },
      hubSpot: { tx: 18, ty: 4 },
      desc: 'Золотая астролябия у северного балкона. +22 Знаний, +20 Эфира за ход, +2.8 реген Маны и +7% крит.'
    },
    {
      id: 'sanctum_garden',
      name: 'Магическая Оранжерея',
      icon: '🌺',
      requiresTech: 'tech_eternal_vessel',
      costGold: 175,
      costAether: 150,
      yields: { gold: 16, aether: 16, knowledge: 10 },
      mods: { maxHp: 28, hpRegen: 1.0 },
      hubSpot: { tx: 8, ty: 17 },
      desc: 'Лунные цветы и целебный источник в южном дворе. +28 HP и постоянная регенерация +1.0 HP/сек.'
    },
    {
      id: 'eclipse_spire',
      name: 'ЧУДО: Шпиль Первого Затмения',
      icon: '🏛',
      isWonder: true,
      requiresTech: 'tech_grand_spire',
      costGold: 340,
      costAether: 310,
      yields: { gold: 30, aether: 35, knowledge: 32 },
      mods: { spellPower: 0.18, maxHp: 32, maxMana: 32, defense: 0.08 },
      hubSpot: { tx: 15, ty: 11 },
      wonderQuote: '«Камень помнит звёзды, а звёзды помнят тех, кто осмелился построить башню до небес.»',
      desc: 'Величайшее Чудо Академии! Преображает центральный зал сияющими призмами и даёт огромную мощь.'
    }
  ];

  // --------------------------------------------------------------------------
  // 4 UNIQUE MERCHANTS (2 in Hub + 1 Hidden in Library + 1 in Dark Forest!)
  // --------------------------------------------------------------------------
  const MERCHANTS = {
    corvus: {
      id: 'corvus',
      name: 'Мастер Корвус Вейн',
      title: 'Лавка Палочек и Реликвий',
      icon: '🧙',
      sellMult: 0.45,
      quote: '«Палочка сама выбирает дуэлянта, мой юный коллега. Приноси трофеи из походов — выкуплю по честной цене.»',
      loreTitle: 'Рассказ Корвуса о Расколе Затмения',
      loreText: '«Я ещё застал Первого Ректора Альдуина. Он верил, что магия должна согревать мир, как Жаровня в Большом Зале. Его лучший ученик Малакор думал иначе: он увидел, как гаснет Первый Эфир, и решил остановить само время, накрыв Замок вечным Затмением. Когда Альдуин воспротивился, Малакор запер три крыла Великими Печатями и поднялся на третий ярус Башни. С тех пор никто не проходил дальше Цензора Библиотеки и Охотника на опушке...»',
      stock: [
        { type: 'item', id: 'wand_yew_phoenix', unique: true },
        { type: 'item', id: 'wand_owl_crystal', unique: true },
        { type: 'item', id: 'robe_librarian', unique: true },
        { type: 'item', id: 'robe_moon_grove', unique: true },
        { type: 'item', id: 'ring_chloranthy', unique: true },
        { type: 'item', id: 'ring_havel_mage', unique: true },
        { type: 'item', id: 'key_archive', unique: true },
        { type: 'card', id: 'card_swift_shadow', price: 115, unique: true },
        { type: 'card', id: 'card_owl_guild', price: 130, unique: true }
      ]
    },
    greta: {
      id: 'greta',
      name: 'Профессор Грета Мун',
      title: 'Зельеварение и Древние Свитки',
      icon: '🧪',
      sellMult: 0.45,
      quote: '«Припасов в замке всё меньше — береги каждую флягу! А лишние кольца и трофеи можешь продать мне.»',
      loreTitle: 'Записки Греты о Подземельях и Ярусах',
      loreText: '«Многие новички думают, что Катакомбы — это просто пара сырых склепов. Как бы не так! За залом Рыцаря-Костелома Валрека скрыта железная лестница в Глубинное Подземелье — древнюю Темницу Клятвопреступников. Там держали тех, кто нарушил обет Орденов, а заодно заперли Василиска, выросшего на протечках Первого Эфира. Спускайся туда лишь с полным поясом зелий!»',
      stock: [
        { type: 'item', id: 'cons_mana_potion', unique: false },
        { type: 'item', id: 'cons_phoenix_elixir', unique: false },
        { type: 'item', id: 'upgrade_flask_shard', unique: true },
        { type: 'item', id: 'amulet_first_flame', unique: true },
        { type: 'item', id: 'ring_serpent_greed', unique: true },
        { type: 'item', id: 'key_catacombs', unique: true },
        { type: 'card', id: 'card_astral_flow', price: 120, unique: true },
        { type: 'card', id: 'card_alchemist_guild', price: 135, unique: true },
        { type: 'card', id: 'card_golden_treasury', price: 150, unique: true }
      ]
    },
    velvet: {
      id: 'velvet',
      name: 'Вельвет Безликий',
      title: 'Тайный Торговец Теней (Секретная Комната)',
      icon: '🎭',
      secret: true,
      sellMult: 0.58,
      quote: '«Хе-хе... Нашёл стену, которой нет? Не бойся, я не Лоскутик, в яму не столкну. Плачу за трофеи щедрее остальных!»',
      loreTitle: 'Шёпот Вельвета о Тайных Проходах',
      loreText: '«Старые архитекторы Арканума обожали ложные кладки — в каждом крыле, на каждом этаже и даже в Чаще за стенами замка они оставили потайные ниши. Но не жди, что стены засияют перед тобой, как ярмарочные фонари! Смотри на тупики, читай старые записи и проверяй подозрительные участки заклинанием или перекатом. Говорят, на втором этаже Башни до сих пор цел тайный кабинет самого Альдуина...»',
      stock: [
        { type: 'item', id: 'wand_elder_shadow', unique: true },
        { type: 'item', id: 'robe_invisibility', unique: true },
        { type: 'item', id: 'amulet_time_turner', unique: true },
        { type: 'item', id: 'ring_duelist_mirror', unique: true },
        { type: 'item', id: 'key_moon', unique: true },
        { type: 'card', id: 'card_crimson_pact', price: 155, unique: true },
        { type: 'card', id: 'card_treasure_hunter', price: 145, unique: true },
        { type: 'item', id: 'cons_phoenix_elixir', unique: false }
      ]
    },
    morgana: {
      id: 'morgana',
      name: 'Травница Моргана',
      title: 'Отшельница Глубокого Тёмного Леса',
      icon: '🌿',
      sellMult: 0.5,
      quote: '«Редкий гость добирается сквозь Опушку и Сумрачного Охотника живым. Погрейся у костра и покажи, что добыл.»',
      loreTitle: 'Сказание Морганы о Проклятой Чаще',
      loreText: '«Когда-то этот лес был Светлым Заповедником Золотого Оленя — студенты ходили сюда собирать лунную росу. Но в ночь Затмения корни напились чёрного эфира. Олень-Патрон сошёл с ума от боли и обратился в грозного Владыку Рогов, а старые друиды ушли в скрытое святилище под землёй. Если спустишься потом в Глубинное Подземелье — возьми у меня Железный Ключ, его обронил беглый тюремщик.»',
      stock: [
        { type: 'item', id: 'wand_blackthorn_druid', unique: true },
        { type: 'item', id: 'robe_witch_shroud', unique: true },
        { type: 'item', id: 'amulet_druid_fang', unique: true },
        { type: 'item', id: 'ring_oathbreaker', unique: true },
        { type: 'item', id: 'key_dungeon', unique: true },
        { type: 'item', id: 'upgrade_flask_shard', unique: true },
        { type: 'item', id: 'cons_mana_potion', unique: false },
        { type: 'item', id: 'cons_phoenix_elixir', unique: false }
      ]
    }
  };

  // --------------------------------------------------------------------------
  // 10 CHRONICLE DAY EVENTS (CIV-STYLE TURN EVENTS)
  // --------------------------------------------------------------------------
  const DAY_EVENTS = [
    {
      id: 'evt_calm',
      name: 'Ясное Небо над Арканумом',
      desc: 'Спокойный день. Стандартные условия и свечи сияют особенно уютно.',
      mods: {}
    },
    {
      id: 'evt_conjunction',
      name: 'Парад Планет',
      desc: '+16% сила всех заклинаний в течение этого Дня!',
      mods: { spellPower: 0.16 }
    },
    {
      id: 'evt_silver_mist',
      name: 'Серебряный Туман',
      desc: '+25% Эфира и Золота за победу над врагами сегодня.',
      mods: { lootMult: 0.25 }
    },
    {
      id: 'evt_owl_fair',
      name: 'Ярмарка Сов',
      desc: 'Скидка 18% при покупке и +12% к цене продажи у всех торговцев на этот День!',
      mods: { shopDiscount: 0.18, sellBonus: 0.12 }
    },
    {
      id: 'evt_scroll_wind',
      name: 'Шёпот Запретных Свитков',
      desc: '+30% Знаний из всех источников в этот День.',
      mods: { knowledgeMult: 0.3 }
    },
    {
      id: 'evt_mana_tide',
      name: 'Прилив Эфира',
      desc: '+40% скорость восстановления Маны и -12% цена заклинаний.',
      mods: { manaRegenMult: 0.4, manaCostMult: -0.12 }
    },
    {
      id: 'evt_blood_eclipse',
      name: 'Багровый Отблеск Затмения',
      desc: 'Враги наносят +20% урона, но приносят +45% Эфира и Знаний!',
      mods: { enemyDmgMult: 0.2, lootMult: 0.45, knowledgeMult: 0.45 }
    },
    {
      id: 'evt_warm_hearth',
      name: 'Тепло Первой Жаровни',
      desc: '+20 макс. HP и мягкое восстановление +1.2 HP/сек.',
      mods: { maxHp: 20, hpRegen: 1.2 }
    },
    {
      id: 'evt_duelist_moon',
      name: 'Луна Дуэлянтов',
      desc: '+12% шанс критического удара и шире окно парирования!',
      mods: { critChance: 0.12, parryWindow: 0.05 }
    },
    {
      id: 'evt_scholar_gift',
      name: 'Дар Странствующего Мудреца',
      desc: 'Академия получает разовую посылку: +15 Знаний и +18 Золота!',
      instantBonus: { knowledge: 15, gold: 18 },
      mods: {}
    }
  ];

  // --------------------------------------------------------------------------
  // WORLD LORE CODEX (OVERARCHING CHRONICLE CHAPTERS)
  // --------------------------------------------------------------------------
  const LORE_CODEX = [
    {
      id: 'codex_founding',
      title: 'I. Основание Замка Арканум',
      icon: '🏰',
      text: 'Четыре века назад четыре Архимага — Алый Феникс, Лазурная Сова, Изумрудный Змей и Золотой Олень — обнаружили в горах разлом Первого Эфира. Над этим тёплым источником они зажгли Первую Жаровню и возвели Академию Арканум: западное крыло отдали Библиотеке, восточные врата вели в Заповедный Лес, под фундаментом вырыли Катакомбы и Темницу для запретных реликвий, а на севере подняли Астральную Башню для наблюдения за звёздами.'
    },
    {
      id: 'codex_eclipse',
      title: 'II. Ночь Раскола и Корона Затмения',
      icon: '🌑',
      text: 'Когда Первый Эфир начал медленно остывать, Первый Ректор Альдуин призвал Ордены развивать знания и искать новую искру. Но его ученик Малакор возжелал остановить угасание силой: в тайной кузне на вершине Башни он сковал Корону Затмения. В ночь солнцестояния тень накрыла Замок. Верные стражи окаменели душой, архивы ожили, лес за стенами пророс проклятым терновником, а три Великие Печати были розданы хранителям крыльев, чтобы никто не добрался до трона Отступника.'
    },
    {
      id: 'codex_dark_forest',
      title: 'III. Исход за Восточные Врата — Тёмный Лес',
      icon: '🌲',
      text: 'За восточной аркой замка некогда шумела Лунная Роща. После Затмения опушку заняла стая Сумрачного Охотника, а глубже — в Проклятой Чаще — сгустилась вечная полночь. Лишь отшельница Моргана да безмолвные руины друидов помнят, каким светом сиял Владыка Рогов до того, как чёрный эфир отравил его корни.'
    },
    {
      id: 'codex_deep_dungeon',
      title: 'IV. Глубинное Подземелье и Забытый Алтарь',
      icon: '⛓',
      text: 'Ниже Затопленных Катакомб тянутся железные галереи Темницы Клятвопреступников. Сюда ссылали магов, преступивших клятву Ордена, и здесь же столетиями спал Василиск Глубин. Но хроники шепчут, что в самой тёмной стене подземелья скрыт крошечный просвет — Алтарь Восходящего Солнца, оставленный рыцарем из далёких земель.'
    }
  ];

  // --------------------------------------------------------------------------
  // ENEMIES (19 Regular Archetypes) & 9 HEAVY BOSSES
  // --------------------------------------------------------------------------
  const ENEMIES = {
    // --- Forbidden Library (Floor I & II) ---
    grimoire: {
      id: 'grimoire',
      name: 'Оживший Гримуар',
      hp: 82,
      speed: 92,
      radius: 15,
      damage: 17,
      range: 280,
      attackCd: 1.95,
      windup: 0.48,
      ai: 'ranged',
      color: '#9c6ade',
      accent: '#ffe082',
      aether: 16,
      gold: 7,
      knowledge: 8,
      projColor: '#d49eff',
      projSpeed: 305,
      lootPool: ['treasure_silver_goblet', 'treasure_ancient_coin']
    },
    silence_warden: {
      id: 'silence_warden',
      name: 'Хранитель Тишины',
      hp: 132,
      speed: 102,
      radius: 17,
      damage: 24,
      range: 56,
      attackCd: 1.65,
      windup: 0.52,
      ai: 'melee',
      color: '#574e78',
      accent: '#f5cb73',
      aether: 22,
      gold: 9,
      knowledge: 10,
      lootPool: ['treasure_silver_goblet', 'treasure_ink_seal']
    },
    ink_phantom: {
      id: 'ink_phantom',
      name: 'Чернильный Фантом',
      hp: 96,
      speed: 148,
      radius: 14,
      damage: 21,
      range: 145,
      attackCd: 1.85,
      windup: 0.42,
      ai: 'dasher',
      color: '#2c2540',
      accent: '#7fe7ff',
      aether: 19,
      gold: 8,
      knowledge: 9,
      lootPool: ['treasure_ancient_coin', 'treasure_ink_seal']
    },
    cursed_quill: {
      id: 'cursed_quill',
      name: 'Проклятый Переписчик',
      hp: 118,
      speed: 104,
      radius: 15,
      damage: 22,
      range: 315,
      attackCd: 1.85,
      windup: 0.48,
      ai: 'ranged_burst',
      color: '#6b3a8a',
      accent: '#ffdf8c',
      aether: 26,
      gold: 11,
      knowledge: 13,
      projColor: '#e2a3ff',
      projSpeed: 330,
      lootPool: ['treasure_ink_seal', 'treasure_silver_goblet']
    },
    archive_sentinel: {
      id: 'archive_sentinel',
      name: 'Страж Верхнего Архива',
      hp: 185,
      speed: 98,
      radius: 19,
      damage: 28,
      range: 62,
      attackCd: 1.7,
      windup: 0.54,
      ai: 'shield_knight',
      shieldFront: true,
      color: '#463861',
      accent: '#ffd078',
      aether: 32,
      gold: 14,
      knowledge: 14,
      lootPool: ['treasure_ink_seal', 'treasure_ancient_coin']
    },

    // --- Twilight Forest & Deep Dark Forest ---
    shadow_wolf: {
      id: 'shadow_wolf',
      name: 'Теневой Волк',
      hp: 118,
      speed: 162,
      radius: 15,
      damage: 23,
      range: 160,
      attackCd: 1.72,
      windup: 0.4,
      ai: 'dasher',
      color: '#324252',
      accent: '#82f5c3',
      aether: 24,
      gold: 10,
      knowledge: 9,
      lootPool: ['treasure_amber_shard']
    },
    thorn_treant: {
      id: 'thorn_treant',
      name: 'Терновый Древень',
      hp: 205,
      speed: 78,
      radius: 21,
      damage: 31,
      range: 76,
      attackCd: 2.2,
      windup: 0.64,
      ai: 'slam',
      color: '#3c5e3a',
      accent: '#a2e874',
      aether: 32,
      gold: 13,
      knowledge: 12,
      lootPool: ['treasure_amber_shard', 'treasure_druid_idol']
    },
    forest_wisp: {
      id: 'forest_wisp',
      name: 'Лесной Огонёк',
      hp: 104,
      speed: 122,
      radius: 13,
      damage: 22,
      range: 300,
      attackCd: 1.8,
      windup: 0.45,
      ai: 'ranged',
      color: '#4de8a8',
      accent: '#e0fff2',
      aether: 24,
      gold: 11,
      knowledge: 11,
      projColor: '#75ffcb',
      projSpeed: 325,
      lootPool: ['treasure_amber_shard']
    },
    dark_witch: {
      id: 'dark_witch',
      name: 'Ведьма Проклятой Чащи',
      hp: 152,
      speed: 102,
      radius: 16,
      damage: 27,
      range: 320,
      attackCd: 1.95,
      windup: 0.5,
      ai: 'curse_caster',
      color: '#29213d',
      accent: '#7dffb3',
      aether: 36,
      gold: 15,
      knowledge: 15,
      projColor: '#8affbd',
      projSpeed: 335,
      lootPool: ['treasure_druid_idol', 'treasure_amber_shard']
    },
    briar_stalker: {
      id: 'briar_stalker',
      name: 'Ловец Тёмного Леса',
      hp: 165,
      speed: 172,
      radius: 16,
      damage: 29,
      range: 170,
      attackCd: 1.62,
      windup: 0.38,
      ai: 'dasher',
      color: '#1b2b29',
      accent: '#63ffbe',
      aether: 35,
      gold: 15,
      knowledge: 13,
      lootPool: ['treasure_druid_idol']
    },
    cursed_treant: {
      id: 'cursed_treant',
      name: 'Проклятый Вековой Древень',
      hp: 265,
      speed: 78,
      radius: 23,
      damage: 36,
      range: 82,
      attackCd: 2.25,
      windup: 0.64,
      ai: 'slam_venom',
      color: '#203828',
      accent: '#82ff7a',
      aether: 44,
      gold: 18,
      knowledge: 16,
      lootPool: ['treasure_druid_idol', 'treasure_amber_shard']
    },

    // --- Flooded Catacombs & Deep Dungeon ---
    bone_magister: {
      id: 'bone_magister',
      name: 'Костяной Магистр',
      hp: 162,
      speed: 98,
      radius: 16,
      damage: 28,
      range: 310,
      attackCd: 1.9,
      windup: 0.5,
      ai: 'ranged_burst',
      undead: true,
      color: '#b8b2a6',
      accent: '#63f2a8',
      aether: 34,
      gold: 14,
      knowledge: 14,
      projColor: '#72f5b4',
      projSpeed: 340,
      lootPool: ['treasure_ossuary_chalice', 'treasure_ancient_coin']
    },
    mire_golem: {
      id: 'mire_golem',
      name: 'Болотный Голем',
      hp: 245,
      speed: 74,
      radius: 22,
      damage: 35,
      range: 78,
      attackCd: 2.35,
      windup: 0.68,
      ai: 'slam_venom',
      undead: true,
      color: '#345247',
      accent: '#5be69c',
      aether: 40,
      gold: 16,
      knowledge: 14,
      lootPool: ['treasure_ossuary_chalice']
    },
    whisper_shade: {
      id: 'whisper_shade',
      name: 'Шепчущая Тень',
      hp: 138,
      speed: 156,
      radius: 14,
      damage: 28,
      range: 155,
      attackCd: 1.65,
      windup: 0.4,
      ai: 'dasher',
      undead: true,
      color: '#223338',
      accent: '#88ffd2',
      aether: 30,
      gold: 13,
      knowledge: 13,
      lootPool: ['treasure_ossuary_chalice']
    },
    dungeon_jailer: {
      id: 'dungeon_jailer',
      name: 'Тюремщик Бездны',
      hp: 270,
      speed: 88,
      radius: 21,
      damage: 38,
      range: 84,
      attackCd: 2.1,
      windup: 0.6,
      ai: 'slam',
      undead: true,
      color: '#382a30',
      accent: '#ff7b6b',
      aether: 48,
      gold: 20,
      knowledge: 17,
      lootPool: ['treasure_oath_ring', 'treasure_ossuary_chalice']
    },
    blood_necromancer: {
      id: 'blood_necromancer',
      name: 'Некромант Темницы',
      hp: 190,
      speed: 100,
      radius: 16,
      damage: 33,
      range: 325,
      attackCd: 1.88,
      windup: 0.48,
      ai: 'curse_caster',
      undead: true,
      color: '#4a1b2c',
      accent: '#ff8a96',
      aether: 46,
      gold: 19,
      knowledge: 19,
      projColor: '#ff7084',
      projSpeed: 350,
      lootPool: ['treasure_oath_ring']
    },
    oathbreaker_knight: {
      id: 'oathbreaker_knight',
      name: 'Рыцарь-Клятвопреступник',
      hp: 260,
      speed: 118,
      radius: 19,
      damage: 36,
      range: 66,
      attackCd: 1.65,
      windup: 0.5,
      ai: 'shield_knight',
      shieldFront: true,
      undead: true,
      color: '#2d242c',
      accent: '#ff9673',
      aether: 50,
      gold: 21,
      knowledge: 18,
      lootPool: ['treasure_oath_ring']
    },

    // --- Eclipse Tower (Floors I, II & III) ---
    eclipse_knight: {
      id: 'eclipse_knight',
      name: 'Рыцарь Затмения',
      hp: 290,
      speed: 120,
      radius: 19,
      damage: 39,
      range: 68,
      attackCd: 1.62,
      windup: 0.5,
      ai: 'shield_knight',
      shieldFront: true,
      color: '#252136',
      accent: '#f7c96c',
      aether: 56,
      gold: 24,
      knowledge: 20,
      lootPool: ['treasure_eclipse_brooch', 'treasure_star_dust']
    },
    astral_seer: {
      id: 'astral_seer',
      name: 'Астральный Провидец',
      hp: 205,
      speed: 105,
      radius: 16,
      damage: 34,
      range: 340,
      attackCd: 1.82,
      windup: 0.46,
      ai: 'curse_caster',
      color: '#4c3e82',
      accent: '#a9c7ff',
      aether: 52,
      gold: 22,
      knowledge: 22,
      projColor: '#b794ff',
      projSpeed: 365,
      lootPool: ['treasure_star_dust']
    },
    star_golem: {
      id: 'star_golem',
      name: 'Звёздный Голем',
      hp: 335,
      speed: 86,
      radius: 23,
      damage: 42,
      range: 88,
      attackCd: 2.25,
      windup: 0.64,
      ai: 'slam',
      color: '#3f3b66',
      accent: '#ffd980',
      aether: 62,
      gold: 26,
      knowledge: 22,
      lootPool: ['treasure_star_dust', 'treasure_eclipse_brooch']
    },

    // ========================================================================
    // 9 HEAVY BOSSES (5 Floor Guardians + 3 Great Seal Bosses + Final Boss)
    // ========================================================================
    boss_censor: {
      id: 'boss_censor',
      name: 'Цензор Тишины',
      subtitle: 'Страж Лестницы Библиотеки — Этаж I',
      isBoss: true,
      hp: 580,
      speed: 112,
      radius: 25,
      damage: 29,
      range: 310,
      attackCd: 1.72,
      windup: 0.54,
      ai: 'boss_censor',
      color: '#433366',
      accent: '#ffd573',
      projColor: '#cfa6ff',
      projSpeed: 340,
      aether: 145,
      gold: 68,
      knowledge: 52,
      treasureDrop: 'treasure_ink_seal',
      lore: 'Бывший старший смотритель Запретного Индекса. После Ночи Затмения он поклялся не пропускать на Верхний Архив ни единой живой души, запечатав винтовую лестницу собственной волей.'
    },
    boss_foliant: {
      id: 'boss_foliant',
      name: 'Архивариус Фолиант',
      subtitle: 'Хранитель Печати Знания — Верхний Архив',
      isBoss: true,
      sealId: 'sealLibrary',
      sealName: 'Печать Знания',
      hp: 840,
      speed: 112,
      radius: 27,
      damage: 33,
      range: 360,
      attackCd: 1.68,
      windup: 0.54,
      ai: 'boss_library',
      color: '#5c2d91',
      accent: '#ffd87a',
      projColor: '#e2a3ff',
      projSpeed: 355,
      aether: 210,
      gold: 95,
      knowledge: 75,
      rewardCard: 'card_forbidden_archive',
      treasureDrop: 'treasure_silver_goblet',
      lore: 'Некогда мудрейший магистр Ордена Совы. Когда Малакор поручил ему беречь Печать Знания, Фолиант сросся с живыми гримуарами Верхнего Архива, растворив свой разум в бесконечных строках.'
    },
    boss_hunter: {
      id: 'boss_hunter',
      name: 'Сумрачный Охотник',
      subtitle: 'Проклятый Вожак Опушки Леса',
      isBoss: true,
      hp: 760,
      speed: 154,
      radius: 25,
      damage: 34,
      range: 260,
      attackCd: 1.56,
      windup: 0.46,
      ai: 'boss_hunter',
      color: '#20333b',
      accent: '#78ffcb',
      projColor: '#8dffcf',
      projSpeed: 365,
      aether: 175,
      gold: 80,
      knowledge: 58,
      treasureDrop: 'treasure_amber_shard',
      lore: 'Некогда егерь Восточных Врат, охранявший студентов на прогулках. Он первым вышел навстречу туману Затмения и обратился в неукротимого вожака, стерегущего тропу в Глубокий Тёмный Лес.'
    },
    boss_stag: {
      id: 'boss_stag',
      name: 'Владыка Рогов',
      subtitle: 'Древний Олень-Патрон Проклятой Чащи',
      isBoss: true,
      sealId: 'sealForest',
      sealName: 'Печать Природы',
      hp: 1080,
      speed: 142,
      radius: 29,
      damage: 38,
      range: 290,
      attackCd: 1.58,
      windup: 0.5,
      ai: 'boss_forest',
      color: '#205e4d',
      accent: '#b6ffe2',
      projColor: '#8affcf',
      projSpeed: 370,
      aether: 255,
      gold: 115,
      knowledge: 88,
      rewardItem: 'robe_eclipse_knight',
      treasureDrop: 'treasure_druid_idol',
      lore: 'Дух-покровитель Ордена Золотого Оленя. Отравленный чёрным эфиром, он ушёл в сердце Тёмного Леса, где его серебряные рога пронзают любого, кто пытается сломить Печать Природы.'
    },
    boss_valrek: {
      id: 'boss_valrek',
      name: 'Рыцарь-Костелом Валрек',
      subtitle: 'Страж Спуска в Подземелье — Ярус I',
      isBoss: true,
      undead: true,
      shieldFront: true,
      hp: 960,
      speed: 116,
      radius: 27,
      damage: 39,
      range: 250,
      attackCd: 1.62,
      windup: 0.52,
      ai: 'boss_valrek',
      color: '#344240',
      accent: '#7ef7b2',
      projColor: '#86ffc0',
      projSpeed: 355,
      aether: 215,
      gold: 96,
      knowledge: 70,
      treasureDrop: 'treasure_ossuary_chalice',
      lore: 'Командир стражи подземелий Арканума. Даже после смерти Валрек не выпустил из рук башенный щит и тяжёлую булаву, перекрыв собой спуск в Глубинную Темницу.'
    },
    boss_basilisk: {
      id: 'boss_basilisk',
      name: 'Василиск Глубин',
      subtitle: 'Древний Змей Глубинного Подземелья',
      isBoss: true,
      undead: true,
      sealId: 'sealCatacombs',
      sealName: 'Печать Глубин',
      hp: 1320,
      speed: 128,
      radius: 31,
      damage: 43,
      range: 350,
      attackCd: 1.54,
      windup: 0.52,
      ai: 'boss_catacombs',
      color: '#1e5c3d',
      accent: '#a2ff6b',
      projColor: '#7cff66',
      projSpeed: 380,
      aether: 300,
      gold: 135,
      knowledge: 105,
      rewardItem: 'amulet_basilisk_heart',
      treasureDrop: 'treasure_oath_ring',
      lore: 'Чудовище, пробуждённое под фундаментом Академии ещё в Первую Эпоху. Вскормленный протечками Эфира в Темнице Клятвопреступников, он хранит в своей пасти Печать Глубин.'
    },
    boss_astrey: {
      id: 'boss_astrey',
      name: 'Страж Порога Астрей',
      subtitle: 'Первый Рыцарь Затмения — Этаж I Башни',
      isBoss: true,
      shieldFront: true,
      hp: 1380,
      speed: 132,
      radius: 27,
      damage: 44,
      range: 280,
      attackCd: 1.48,
      windup: 0.48,
      ai: 'boss_astrey',
      color: '#251d3d',
      accent: '#ffd06b',
      projColor: '#ffe082',
      projSpeed: 385,
      aether: 320,
      gold: 145,
      knowledge: 112,
      treasureDrop: 'treasure_eclipse_brooch',
      lore: 'Непобедимый чемпион дуэльного зала, присягнувший Малакору за Вратами Трёх Печатей. Лишь мастерское Протего-парирование способно сломить его стальной напор.'
    },
    boss_seraphim: {
      id: 'boss_seraphim',
      name: 'Звёздный Инквизитор Серафим',
      subtitle: 'Владыка Астрального Шпиля — Этаж II Башни',
      isBoss: true,
      hp: 1620,
      speed: 128,
      radius: 28,
      damage: 47,
      range: 380,
      attackCd: 1.44,
      windup: 0.48,
      ai: 'boss_seraphim',
      color: '#342261',
      accent: '#a8d1ff',
      projColor: '#c39eff',
      projSpeed: 395,
      aether: 380,
      gold: 170,
      knowledge: 135,
      treasureDrop: 'treasure_star_dust',
      lore: 'Бывший главный астроном Обсерватории, ослеплённый светом падающих комет. Он обрушивает звёздные дожди на всякого, кто осмелится подняться на третий ярус к трону Повелителя.'
    },
    boss_malakor: {
      id: 'boss_malakor',
      name: 'Лорд Малакор',
      subtitle: 'Повелитель Затмения — Вершина Башни (Этаж III)',
      isBoss: true,
      isFinalBoss: true,
      sealId: 'sealEclipse',
      sealName: 'Корона Затмения',
      hp: 2150,
      speed: 146,
      radius: 30,
      damage: 50,
      range: 390,
      attackCd: 1.35,
      windup: 0.46,
      ai: 'boss_eclipse',
      color: '#1b132b',
      accent: '#ffcf66',
      projColor: '#c388ff',
      projSpeed: 410,
      aether: 520,
      gold: 260,
      knowledge: 190,
      rewardItem: 'wand_eclipse_scepter',
      treasureDrop: 'treasure_rector_compass',
      lore: 'Величайший и самый трагичный ученик Первого Ректора Альдуина. В страхе перед угасанием магии он сковал Корону Затмения и остановил рассвет над Академией. Лишь его поражение возвращает свет и ход веков.'
    },

    // --- SECRET LOCATION: DARK COVEN DUELISTS (can ROLL & PARRY!) ---
    dark_mage_duelist: {
      id: 'dark_mage_duelist',
      name: 'Тёмный Маг-Дуэлянт',
      hp: 260,
      speed: 136,
      radius: 16,
      damage: 34,
      range: 300,
      attackCd: 1.55,
      windup: 0.44,
      ai: 'duelist_mage',
      canRoll: true,
      canParry: true,
      rollCd: 3.1,
      parryCd: 5.2,
      color: '#231633',
      accent: '#d5a3ff',
      projColor: '#b366ff',
      projSpeed: 390,
      aether: 95,
      gold: 38,
      knowledge: 28,
      treasureDrop: 'treasure_coven_mask'
    },
    dark_mage_archon: {
      id: 'dark_mage_archon',
      name: 'Архонт Тёмного Ковена',
      hp: 340,
      speed: 124,
      radius: 18,
      damage: 40,
      range: 340,
      attackCd: 1.7,
      windup: 0.48,
      ai: 'duelist_archon',
      canRoll: true,
      canParry: true,
      rollCd: 3.4,
      parryCd: 4.8,
      color: '#191029',
      accent: '#ff85d0',
      projColor: '#ff70c8',
      projSpeed: 405,
      aether: 125,
      gold: 52,
      knowledge: 36
    },
    boss_vex: {
      id: 'boss_vex',
      name: 'Верховный Дуэлянт Векс',
      subtitle: 'Магистр Тайного Ковена — Мастер Переката и Парирования',
      isBoss: true,
      hp: 1480,
      speed: 152,
      radius: 25,
      damage: 44,
      range: 350,
      attackCd: 1.38,
      windup: 0.44,
      ai: 'boss_vex',
      canRoll: true,
      canParry: true,
      rollCd: 2.9,
      parryCd: 4.6,
      color: '#1d1030',
      accent: '#e08cff',
      projColor: '#c97aff',
      projSpeed: 425,
      aether: 420,
      gold: 195,
      knowledge: 155,
      rewardItem: 'wand_coven_ebony',
      treasureDrop: 'treasure_coven_mask',
      lore: 'Изгнанный наставник дуэльного искусства, основавший Ковен за Ведьминой Топью. Он учил отступников не прятаться за щитами, а встречать заклинание врага перекатом и зеркальным парированием.'
    }
  };

  A.Data = {
    ORDERS,
    DIFFICULTIES,
    SPELLS,
    ITEMS,
    CARDS,
    ERAS,
    TECHS,
    BUILDINGS,
    MERCHANTS,
    DAY_EVENTS,
    LORE_CODEX,
    ENEMIES
  };
})(window);
