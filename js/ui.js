/* ==========================================================================
   ui.js — Complete Interactive UI Layer (Title, HUD, Council, Inventory,
   Spellbook, Merchants, Castle Map, Lore Reader, Pause & Victory Screen)
   ========================================================================== */
(function (global) {
  'use strict';

  const A = (global.ARCANUM = global.ARCANUM || {});

  class UIManager {
    constructor() {
      this.game = null;
      this.selectedOrder = 'phoenix';
      this.selectedDifficulty = 'duelist'; // Highlighted sweet spot default
      this.councilTab = 'overview';
      this.invTab = 'gear';
      this.merchantTab = 'buy';
      this.currentMerchantId = null;
      this.bannerTimer = null;
      this.zoneBannerTimer = null;
      this.el = {};
    }

    init(game) {
      this.game = game;
      this._cacheElements();
      this._bindStaticEvents();
      this.renderTitleScreen();
    }

    _cacheElements() {
      const ids = [
        'hud', 'titleScreen', 'continueBox', 'continueDetails', 'creationPanel',
        'orderCardsGrid', 'difficultyCardsGrid', 'btnContinueGame', 'btnStartNewGame',
        'hudOrderCrest', 'hpFill', 'hpText', 'manaFill', 'manaText', 'staminaFill', 'staminaText',
        'resAether', 'resGold', 'resKnowledge', 'hudDay', 'hudEra', 'hudZoneName', 'hudEventBadge', 'hudElixirBadge',
        'sealLibrary', 'sealForest', 'sealCatacombs', 'sealEclipse',
        'bossBarContainer', 'bossName', 'bossSubtitle', 'bossHpFill', 'bossHpPhaseMark', 'bossHpPhaseMark2',
        'flaskSlot', 'flaskCount', 'manaPotSlot', 'manaPotCount', 'spellSlotsRow',
        'interactPrompt', 'interactText', 'toastContainer',
        'bannerOverlay', 'bannerTitle', 'bannerSubtitle',
        'zoneBanner', 'zoneBannerTitle', 'zoneBannerSub',
        'btnCouncil', 'btnInventory', 'btnWorldMap', 'btnAudioToggle', 'btnPause',
        'councilModal', 'councilSubheader', 'councilBody',
        'inventoryModal', 'inventorySubheader', 'inventoryBody',
        'merchantModal', 'merchantName', 'merchantQuote', 'merchantBody', 'btnMerchantLore',
        'mapModal', 'mapBody',
        'loreModal', 'loreTitle', 'loreBody',
        'pauseModal', 'pauseStatsSummary', 'btnResumeGame', 'btnManualSave', 'btnPauseAudio', 'btnReturnTitle',
        'endingModal', 'endingBody'
      ];
      for (const id of ids) {
        this.el[id] = document.getElementById(id);
      }
    }

    _bindStaticEvents() {
      // Close buttons on modals
      document.querySelectorAll('[data-close-modal]').forEach((btn) => {
        btn.addEventListener('click', () => {
          A.Audio.playUiClick();
          this.closeModal(btn.getAttribute('data-close-modal'));
        });
      });

      // Click backdrop to close (except ending modal)
      ['councilModal', 'inventoryModal', 'merchantModal', 'mapModal', 'loreModal', 'pauseModal'].forEach((mid) => {
        this.el[mid].addEventListener('click', (e) => {
          if (e.target === this.el[mid]) {
            A.Audio.playUiClick();
            this.closeModal(mid);
          }
        });
      });

      // Council Tabs
      document.querySelectorAll('[data-council-tab]').forEach((btn) => {
        btn.addEventListener('click', () => {
          A.Audio.playUiClick();
          this.councilTab = btn.getAttribute('data-council-tab');
          document.querySelectorAll('[data-council-tab]').forEach((b) => b.classList.toggle('active', b === btn));
          this.renderCouncil();
        });
      });

      // Inventory Tabs
      document.querySelectorAll('[data-inv-tab]').forEach((btn) => {
        btn.addEventListener('click', () => {
          A.Audio.playUiClick();
          this.invTab = btn.getAttribute('data-inv-tab');
          document.querySelectorAll('[data-inv-tab]').forEach((b) => b.classList.toggle('active', b === btn));
          this.renderInventory();
        });
      });

      // Merchant Tabs (Buy / Sell) & Lore Button
      document.querySelectorAll('[data-merchant-tab]').forEach((btn) => {
        btn.addEventListener('click', () => {
          A.Audio.playUiClick();
          this.merchantTab = btn.getAttribute('data-merchant-tab');
          document.querySelectorAll('[data-merchant-tab]').forEach((b) => b.classList.toggle('active', b === btn));
          this.renderMerchant();
        });
      });
      if (this.el.btnMerchantLore) {
        this.el.btnMerchantLore.addEventListener('click', () => {
          if (this.currentMerchantId) {
            this.game.askMerchantLore(this.currentMerchantId);
          }
        });
      }

      // HUD Quick Buttons
      this.el.btnCouncil.addEventListener('click', () => { this.el.btnCouncil.blur(); A.Audio.playUiClick(); this.openCouncil('overview'); });
      this.el.btnInventory.addEventListener('click', () => { this.el.btnInventory.blur(); A.Audio.playUiClick(); this.openInventory('gear'); });
      this.el.btnWorldMap.addEventListener('click', () => { this.el.btnWorldMap.blur(); A.Audio.playUiClick(); this.openWorldMap(); });
      this.el.btnAudioToggle.addEventListener('click', () => {
        this.el.btnAudioToggle.blur();
        const muted = A.Audio.toggleMute();
        this._syncAudioButtons(muted);
      });
      this.el.btnPause.addEventListener('click', () => { this.el.btnPause.blur(); A.Audio.playUiClick(); this.openPause(); });

      this.el.flaskSlot.addEventListener('click', () => this.game.useFlask());
      this.el.manaPotSlot.addEventListener('click', () => this.game.useManaPotion());

      // Title buttons
      this.el.btnContinueGame.addEventListener('click', () => {
        A.Audio.init();
        A.Audio.playTechUnlock();
        this.game.continueSavedGame();
      });
      this.el.btnStartNewGame.addEventListener('click', () => {
        A.Audio.init();
        A.Audio.playBrazier();
        this.game.startNewGame(this.selectedOrder, this.selectedDifficulty);
      });

      // Pause buttons
      this.el.btnResumeGame.addEventListener('click', () => { A.Audio.playUiClick(); this.closeModal('pauseModal'); });
      this.el.btnManualSave.addEventListener('click', () => {
        A.Audio.playUiClick();
        this.game.saveGame();
        this.toast('Хроника успешно сохранена!', 'good');
      });
      this.el.btnPauseAudio.addEventListener('click', () => {
        const muted = A.Audio.toggleMute();
        this._syncAudioButtons(muted);
      });
      this.el.btnReturnTitle.addEventListener('click', () => {
        A.Audio.playUiClick();
        this.game.returnToTitle();
      });
    }

    clearTransientUI() {
      clearTimeout(this.bannerTimer);
      clearTimeout(this.zoneBannerTimer);
      if (this.el.bannerOverlay) this.el.bannerOverlay.classList.add('hidden');
      if (this.el.zoneBanner) this.el.zoneBanner.classList.add('hidden');
      if (this.el.interactPrompt) this.el.interactPrompt.classList.add('hidden');
      if (this.el.toastContainer) this.el.toastContainer.innerHTML = '';
    }

    _syncAudioButtons(muted) {
      this.el.btnAudioToggle.textContent = muted ? '🔇' : '🔊';
      this.el.btnPauseAudio.textContent = muted ? 'Звук: Выключен' : 'Звук: Включён';
    }

    hasOpenModal() {
      const modals = ['councilModal', 'inventoryModal', 'merchantModal', 'mapModal', 'loreModal', 'pauseModal', 'endingModal'];
      return !this.el.titleScreen.classList.contains('hidden') || modals.some((id) => !this.el[id].classList.contains('hidden'));
    }

    closeModal(id) {
      if (this.el[id]) this.el[id].classList.add('hidden');
      if (document.activeElement && typeof document.activeElement.blur === 'function') {
        document.activeElement.blur();
      }
      if (this.game && !this.hasOpenModal()) {
        this.game.clearInputs(true);
      }
    }

    closeAllModals() {
      ['councilModal', 'inventoryModal', 'merchantModal', 'mapModal', 'loreModal', 'pauseModal', 'endingModal'].forEach((id) => {
        this.el[id].classList.add('hidden');
      });
      if (document.activeElement && typeof document.activeElement.blur === 'function') {
        document.activeElement.blur();
      }
      if (this.game) {
        this.game.clearInputs(true);
      }
    }

    // ------------------------------------------------------------------------
    // TITLE SCREEN
    // ------------------------------------------------------------------------
    showTitleScreen() {
      this.el.hud.classList.add('hidden');
      this.el.titleScreen.classList.remove('hidden');
      this.renderTitleScreen();
    }

    hideTitleScreen() {
      this.el.titleScreen.classList.add('hidden');
      this.el.hud.classList.remove('hidden');
    }

    renderTitleScreen() {
      const saved = A.Utils.loadFromStorage();
      if (saved) {
        const ord = A.Data.ORDERS[saved.orderId] || A.Data.ORDERS.phoenix;
        const diff = A.Data.DIFFICULTIES[saved.difficultyId] || A.Data.DIFFICULTIES.duelist;
        const seals = Object.values(saved.seals || {}).filter(Boolean).length;
        this.el.continueBox.classList.remove('hidden');
        this.el.continueDetails.textContent = `${ord.icon} ${ord.name} • ${diff.name} • День ${saved.day || 1} • Печатей: ${seals}/4`;
      } else {
        this.el.continueBox.classList.add('hidden');
      }

      // Render 4 Order Cards
      this.el.orderCardsGrid.innerHTML = Object.values(A.Data.ORDERS)
        .map((o) => `
          <div class="choice-card ${this.selectedOrder === o.id ? 'selected' : ''}" data-pick-order="${o.id}">
            <div class="choice-head">
              <span class="choice-icon">${o.icon}</span>
              <div>
                <div class="choice-title">${A.Utils.escapeHtml(o.name)}</div>
                <div class="choice-sub">${A.Utils.escapeHtml(o.motto)}</div>
              </div>
            </div>
            <div class="choice-bonuses">${A.Utils.escapeHtml(o.desc)}</div>
            <div class="choice-bonuses" style="color:${o.accent};font-weight:600">${A.Utils.escapeHtml(o.bonusText)}</div>
          </div>
        `)
        .join('');

      this.el.orderCardsGrid.querySelectorAll('[data-pick-order]').forEach((card) => {
        card.addEventListener('click', () => {
          A.Audio.playUiClick();
          this.selectedOrder = card.getAttribute('data-pick-order');
          this.renderTitleScreen();
        });
      });

      // Render 4 Difficulty Cards
      this.el.difficultyCardsGrid.innerHTML = Object.values(A.Data.DIFFICULTIES)
        .map((d) => `
          <div class="choice-card ${this.selectedDifficulty === d.id ? 'selected' : ''}" data-pick-diff="${d.id}">
            <span class="choice-badge">${A.Utils.escapeHtml(d.badge)}</span>
            <div class="choice-head">
              <span class="choice-icon">${d.icon}</span>
              <div>
                <div class="choice-title">${A.Utils.escapeHtml(d.name)}</div>
                <div class="choice-sub">${A.Utils.escapeHtml(d.subtitle)}</div>
              </div>
            </div>
            <div class="choice-bonuses">${A.Utils.escapeHtml(d.desc)}</div>
            <div class="choice-bonuses" style="color:#ffd98e">${A.Utils.escapeHtml(d.details)}</div>
          </div>
        `)
        .join('');

      this.el.difficultyCardsGrid.querySelectorAll('[data-pick-diff]').forEach((card) => {
        card.addEventListener('click', () => {
          A.Audio.playUiClick();
          this.selectedDifficulty = card.getAttribute('data-pick-diff');
          this.renderTitleScreen();
        });
      });
    }

    // ------------------------------------------------------------------------
    // REAL-TIME HUD
    // ------------------------------------------------------------------------
    updateHUD(game) {
      if (!game.player || !game.state) return;
      const p = game.player;
      const s = game.state;
      const st = game.stats;
      const order = A.Data.ORDERS[s.orderId] || A.Data.ORDERS.phoenix;

      this.el.hudOrderCrest.textContent = order.icon;
      this.el.hudOrderCrest.style.borderColor = order.color;

      this.el.hpFill.style.width = `${Math.max(0, Math.min(100, (p.hp / st.maxHp) * 100))}%`;
      this.el.hpText.textContent = `${Math.ceil(p.hp)} / ${Math.round(st.maxHp)}`;

      this.el.manaFill.style.width = `${Math.max(0, Math.min(100, (p.mana / st.maxMana) * 100))}%`;
      this.el.manaText.textContent = `${Math.floor(p.mana)} / ${Math.round(st.maxMana)}`;

      this.el.staminaFill.style.width = `${Math.max(0, Math.min(100, (p.stamina / st.maxStamina) * 100))}%`;

      this.el.resAether.textContent = Math.floor(s.resources.aether);
      this.el.resGold.textContent = Math.floor(s.resources.gold);
      this.el.resKnowledge.textContent = Math.floor(s.resources.knowledge);

      const era = A.Civ.getCurrentEra(s);
      this.el.hudDay.textContent = `День ${s.day}`;
      this.el.hudEra.textContent = era.name;
      this.el.hudZoneName.textContent = game.zone ? game.zone.name : '';

      const evt = A.Data.DAY_EVENTS.find((e) => e.id === s.currentEventId);
      if (evt && evt.id !== 'evt_calm') {
        this.el.hudEventBadge.classList.remove('hidden');
        this.el.hudEventBadge.textContent = `✦ ${evt.name}`;
        this.el.hudEventBadge.title = evt.desc;
      } else {
        this.el.hudEventBadge.classList.add('hidden');
      }

      if (this.el.hudElixirBadge) {
        if (s.elixirTimer > 0) {
          this.el.hudElixirBadge.classList.remove('hidden');
          this.el.hudElixirBadge.textContent = `🧪 Эликсир: ${Math.ceil(s.elixirTimer)}с`;
          this.el.hudElixirBadge.title = 'Эликсир Феникса: +25% урон и +4 HP/сек';
        } else {
          this.el.hudElixirBadge.classList.add('hidden');
        }
      }

      // Highlight Council button if player can unlock a Tech!
      const canTech = A.Data.TECHS.some((t) => A.Civ.canUnlockTech(s, t.id).ok);
      this.el.btnCouncil.classList.toggle('highlight-pulse', canTech);

      // Seals
      ['sealLibrary', 'sealForest', 'sealCatacombs', 'sealEclipse'].forEach((sid) => {
        this.el[sid].classList.toggle('collected', !!s.seals[sid]);
      });

      // Flask & Mana Potion
      this.el.flaskCount.textContent = `${p.flasks}/${st.maxFlasks}`;
      this.el.manaPotCount.textContent = s.consumables.cons_mana_potion || 0;

      // Spell Slots 1-4
      this._renderSpellBar(game);

      // Boss Bar (2-phase mark at 50%, 3-phase Malakor marks at 65% and 30%)
      const activeBoss = game.rt.bossActive ? game.rt.enemies.find((e) => e.isBoss && !e.dead) : null;
      if (activeBoss) {
        this.el.bossBarContainer.classList.remove('hidden');
        const phaseLabel = activeBoss.phase === 3 ? ' — Фаза III' : activeBoss.phase === 2 ? ' — Фаза II' : '';
        this.el.bossName.textContent = activeBoss.name + phaseLabel;
        this.el.bossSubtitle.textContent = activeBoss.subtitle;
        this.el.bossHpFill.style.width = `${Math.max(0, (activeBoss.hp / activeBoss.maxHp) * 100)}%`;
        if (this.el.bossHpPhaseMark && this.el.bossHpPhaseMark2) {
          if (activeBoss.isFinalBoss) {
            this.el.bossHpPhaseMark.style.left = '65%';
            this.el.bossHpPhaseMark2.style.left = '30%';
            this.el.bossHpPhaseMark2.classList.remove('hidden');
          } else {
            this.el.bossHpPhaseMark.style.left = '50%';
            this.el.bossHpPhaseMark2.classList.add('hidden');
          }
        }
      } else {
        this.el.bossBarContainer.classList.add('hidden');
      }
    }

    _renderSpellBar(game) {
      const s = game.state;
      const p = game.player;
      const st = game.stats;

      // Rebuild only if slot count, active slot, or manaCostMult changed
      const sig = s.equippedSpells.join(',') + '|' + s.activeSpellSlot + '|' + st.manaCostMult.toFixed(3);
      if (this.el.spellSlotsRow.dataset.sig !== sig) {
        this.el.spellSlotsRow.dataset.sig = sig;
        this.el.spellSlotsRow.innerHTML = s.equippedSpells
          .map((spId, idx) => {
            const sp = A.Data.SPELLS[spId];
            if (!sp) return '';
            const cost = Math.max(1, Math.round(sp.manaCost * st.manaCostMult));
            return `
              <div class="spell-slot ${s.activeSpellSlot === idx ? 'active' : ''}" data-spell-slot="${idx}" title="${A.Utils.escapeHtml(sp.name)} (${sp.latin}) — ${A.Utils.escapeHtml(sp.desc)}">
                <span class="slot-key">${idx + 1}</span>
                <span class="spell-slot-cost">${cost}</span>
                <span class="slot-icon">${sp.icon}</span>
                <span class="spell-slot-name">${A.Utils.escapeHtml(sp.name.split(' ')[0])}</span>
                <div class="spell-cd-overlay hidden" data-cd-idx="${idx}"></div>
              </div>
            `;
          })
          .join('');
        this.el.spellSlotsRow.querySelectorAll('[data-spell-slot]').forEach((node) => {
          node.addEventListener('click', () => {
            this.game.selectSpellSlot(parseInt(node.getAttribute('data-spell-slot'), 10));
          });
        });
      }

      // Update cooldown overlays cheaply every frame
      for (let i = 0; i < 4; i++) {
        const cdEl = this.el.spellSlotsRow.querySelector(`[data-cd-idx="${i}"]`);
        if (!cdEl) continue;
        const cd = p.castCooldowns[i] || 0;
        if (cd > 0.05) {
          cdEl.classList.remove('hidden');
          cdEl.textContent = cd.toFixed(1);
        } else {
          cdEl.classList.add('hidden');
        }
      }
    }

    setInteractPrompt(text) {
      if (!text) {
        this.el.interactPrompt.classList.add('hidden');
      } else {
        this.el.interactText.textContent = text;
        this.el.interactPrompt.classList.remove('hidden');
      }
    }

    showBanner(title, subtitle = '', kind = 'gold', duration = 2600) {
      this.el.bannerTitle.textContent = title;
      this.el.bannerSubtitle.textContent = subtitle;
      this.el.bannerOverlay.classList.remove('hidden', 'banner-death');
      if (kind === 'death') this.el.bannerOverlay.classList.add('banner-death');
      clearTimeout(this.bannerTimer);
      this.bannerTimer = setTimeout(() => {
        this.el.bannerOverlay.classList.add('hidden');
      }, duration);
    }

    showZoneBanner(title, sub) {
      this.el.zoneBannerTitle.textContent = title;
      this.el.zoneBannerSub.textContent = sub;
      this.el.zoneBanner.classList.remove('hidden');
      clearTimeout(this.zoneBannerTimer);
      this.zoneBannerTimer = setTimeout(() => {
        this.el.zoneBanner.classList.add('hidden');
      }, 2800);
    }

    toast(text, type = 'gold') {
      const div = document.createElement('div');
      div.className = `toast toast-${type}`;
      div.textContent = text;
      this.el.toastContainer.appendChild(div);
      setTimeout(() => {
        div.remove();
      }, 4200);
      while (this.el.toastContainer.children.length > 5) {
        this.el.toastContainer.firstChild.remove();
      }
    }

    // ------------------------------------------------------------------------
    // COUNCIL MODAL (CIVILIZATION LAYER)
    // ------------------------------------------------------------------------
    openCouncil(tab = 'overview') {
      this.closeAllModals();
      this.game.clearInputs();
      this.councilTab = tab;
      document.querySelectorAll('[data-council-tab]').forEach((b) => {
        b.classList.toggle('active', b.getAttribute('data-council-tab') === tab);
      });
      this.el.councilModal.classList.remove('hidden');
      this.renderCouncil();
    }

    renderCouncil() {
      const s = this.game.state;
      const era = A.Civ.getCurrentEra(s);
      const canActAtSanctuary = this.game.isNearBrazierOrHub();
      this.el.councilSubheader.textContent =
        `День ${s.day} • ${era.name} • ✦ Эфир: ${Math.floor(s.resources.aether)} • ◈ Золото: ${Math.floor(s.resources.gold)} • ❖ Знания: ${Math.floor(s.resources.knowledge)}`;

      if (this.councilTab === 'overview') {
        const y = A.Civ.computeTurnYields(s);
        const evt = A.Data.DAY_EVENTS.find((e) => e.id === s.currentEventId) || A.Data.DAY_EVENTS[0];
        const builtCount = Object.values(s.builtBuildings).filter(Boolean).length;
        const techCount = Object.values(s.unlockedTechs).filter(Boolean).length;
        const activeCardHtml = s.activeCards.length
          ? s.activeCards
              .map((cid) => {
                const c = A.Data.CARDS[cid];
                return `<div class="yield-row"><span>${c.icon} ${A.Utils.escapeHtml(c.name)}</span><span class="tag tag-gold">${A.Utils.escapeHtml(c.catLabel)}</span></div>`;
              })
              .join('')
          : '<div style="color:var(--text-muted);font-size:12px">Нет активных Указов. Назначьте их во вкладке «Указы Совета».</div>';

        this.el.councilBody.innerHTML = `
          <div class="overview-grid">
            <div class="panel-box">
              <h3>Состояние Академии — День ${s.day}</h3>
              <div class="yield-list">
                <div class="yield-row"><span>Текущая Эпоха:</span><strong style="color:var(--gold-bright)">${era.roman}. ${era.name}</strong></div>
                <div class="yield-row"><span>Изучено технологий:</span><strong>${techCount} / ${A.Data.TECHS.length}</strong></div>
                <div class="yield-row"><span>Возведено крыльев Замка:</span><strong>${builtCount} / ${A.Data.BUILDINGS.length}</strong></div>
                <div class="yield-row"><span>Событие Дня:</span><strong style="color:#ffd98e">${A.Utils.escapeHtml(evt.name)}</strong></div>
              </div>
              <p style="font-size:12px;color:var(--text-muted);margin:8px 0 0">${A.Utils.escapeHtml(evt.desc)}</p>

              <div class="turn-cta-box">
                <div style="font-size:13px;font-weight:700;color:var(--gold-bright)">
                  Доход при завершении Дня (вылазка: ${y.progress}/${y.required}${y.fullExpedition ? ' — готово!' : ''}):
                </div>
                <div style="display:flex;gap:14px;font-size:13px">
                  <span class="res-gold">◈ +${y.gold} Золота</span>
                  <span class="res-aether">✦ +${y.aether} Эфира</span>
                  <span class="res-knowledge">❖ +${y.knowledge} Знаний</span>
                </div>
                <div style="font-size:11px;color:var(--text-muted)">
                  ${
                    y.fullExpedition
                      ? 'Завершение Дня восстанавливает HP, Ману и Фляги, приносит доход, запускает новое Событие Дня и возрождает обычных врагов.'
                      : `Чтобы завершить День и получить доход, сначала совершите вылазку (${y.progress}/${y.required}): победите врагов (+1, босс +5), откройте сундук (+2), зажгите Жаровню (+2) или найдите тайник (+2).`
                  }
                </div>
                ${
                  canActAtSanctuary
                    ? `<button id="btnAdvanceTurn" class="btn-primary" ${y.fullExpedition ? '' : 'disabled'}>Завершить День → Начать День ${s.day + 1}</button>`
                    : '<button id="btnWarpHubForTurn" class="btn-secondary">Перенестись к Жаровне Хаба (чтобы завершить День)</button>'
                }
              </div>
            </div>

            <div class="panel-box">
              <h3>Активные Указы Совета (${s.activeCards.length} / ${A.Civ.getMaxCardSlots(s)})</h3>
              <div class="yield-list">${activeCardHtml}</div>
              <div style="margin-top:12px;font-size:12px;color:var(--text-muted);line-height:1.5">
                <strong style="color:var(--gold)">Совет Ректора:</strong><br>
                1) Исследуйте крылья Замка ради Знаний, Золота и Печатей.<br>
                2) Вкладывайте Знания в <b>Древо Эпох</b>, открывая заклинания и здания.<br>
                3) Возводите <b>Крылья Замка</b> — они реально появляются в Хабе и приносят доход каждый День!
              </div>
            </div>
          </div>
        `;

        const advBtn = document.getElementById('btnAdvanceTurn');
        if (advBtn) {
          advBtn.addEventListener('click', () => {
            this.game.performAdvanceDay();
            this.renderCouncil();
          });
        }
        const warpBtn = document.getElementById('btnWarpHubForTurn');
        if (warpBtn) {
          warpBtn.addEventListener('click', () => {
            this.game.fastTravelToBrazier('hub');
            this.renderCouncil();
          });
        }
      } else if (this.councilTab === 'tech') {
        this.el.councilBody.innerHTML = `
          <div class="eras-grid">
            ${A.Data.ERAS.map((eraObj) => {
              const techs = A.Data.TECHS.filter((t) => t.era === eraObj.id);
              return `
                <div class="era-column">
                  <div class="era-col-title">${eraObj.roman}. ${eraObj.name}</div>
                  ${techs
                    .map((t) => {
                      const unlocked = !!s.unlockedTechs[t.id];
                      const check = A.Civ.canUnlockTech(s, t.id);
                      const cls = unlocked ? 'unlocked' : check.ok ? 'available' : 'locked';
                      return `
                        <div class="tech-node ${cls}">
                          <div class="tech-name">${A.Utils.escapeHtml(t.name)}</div>
                          <div class="tech-desc">${A.Utils.escapeHtml(t.desc)}</div>
                          <div class="tech-foot">
                            <span class="res-knowledge">❖ ${t.cost}</span>
                            ${
                              unlocked
                                ? '<span class="tag tag-emerald">Изучено</span>'
                                : `<button class="btn-primary btn-small" data-unlock-tech="${t.id}" ${check.ok ? '' : 'disabled'} title="${A.Utils.escapeHtml(check.reason || '')}">Изучить</button>`
                            }
                          </div>
                          ${!unlocked && !check.ok ? `<div style="font-size:10px;color:#c79f8b">${A.Utils.escapeHtml(check.reason)}</div>` : ''}
                        </div>
                      `;
                    })
                    .join('')}
                </div>
              `;
            }).join('')}
          </div>
        `;
        this.el.councilBody.querySelectorAll('[data-unlock-tech]').forEach((btn) => {
          btn.addEventListener('click', () => {
            this.game.performUnlockTech(btn.getAttribute('data-unlock-tech'));
            this.renderCouncil();
          });
        });
      } else if (this.councilTab === 'buildings') {
        this.el.councilBody.innerHTML = `
          <div style="font-size:12px;color:var(--text-muted);margin-bottom:10px">
            Каждое возведённое крыло <b>визуально появляется в Большом Зале Академии (Хабе)</b>, даёт постоянный пассивный бонус и приносит доход каждый День!
          </div>
          <div class="items-grid-2">
            ${A.Data.BUILDINGS.map((b) => {
              const built = !!s.builtBuildings[b.id];
              const check = A.Civ.canBuildStructure(s, b.id);
              return `
                <div class="building-card ${built ? 'built' : ''} ${b.isWonder ? 'wonder' : ''}">
                  <div style="display:flex;justify-content:space-between;align-items:center">
                    <strong style="font-family:var(--font-serif);color:var(--gold-bright)">${b.icon} ${A.Utils.escapeHtml(b.name)}</strong>
                    ${built ? '<span class="tag tag-emerald">Построено</span>' : b.isWonder ? '<span class="tag tag-violet">Чудо Света</span>' : ''}
                  </div>
                  <div style="font-size:12px;color:#e0d4be">${A.Utils.escapeHtml(b.desc)}</div>
                  <div style="display:flex;justify-content:space-between;align-items:center;margin-top:4px;font-size:12px">
                    <span><span class="res-gold">◈ ${b.costGold}</span> &nbsp; <span class="res-aether">✦ ${b.costAether}</span></span>
                    ${
                      built
                        ? '<span style="color:#86f0c0;font-size:11px">Активно в Академии</span>'
                        : `<button class="btn-primary btn-small" data-build-id="${b.id}" ${check.ok ? '' : 'disabled'}>Построить</button>`
                    }
                  </div>
                  ${!built && !check.ok ? `<div style="font-size:10px;color:#d19d84">${A.Utils.escapeHtml(check.reason)}</div>` : ''}
                </div>
              `;
            }).join('')}
          </div>
        `;
        this.el.councilBody.querySelectorAll('[data-build-id]').forEach((btn) => {
          btn.addEventListener('click', () => {
            this.game.performBuildStructure(btn.getAttribute('data-build-id'));
            this.renderCouncil();
          });
        });
      } else if (this.councilTab === 'cards') {
        const maxSlots = A.Civ.getMaxCardSlots(s);
        let slotsHtml = '';
        for (let i = 0; i < maxSlots; i++) {
          const cid = s.activeCards[i];
          const c = cid ? A.Data.CARDS[cid] : null;
          slotsHtml += c
            ? `<div class="policy-slot-box filled">
                 <div style="font-size:12px;font-weight:700;color:var(--gold-bright)">${c.icon} ${A.Utils.escapeHtml(c.name)}</div>
                 <div style="font-size:10px;color:var(--text-muted);margin:2px 0 4px">${A.Utils.escapeHtml(c.desc)}</div>
                 <button class="btn-secondary btn-small" data-toggle-card="${c.id}">Снять указ</button>
               </div>`
            : `<div class="policy-slot-box">
                 <div style="font-size:12px;color:var(--text-muted);text-align:center">Свободный слот Указа #${i + 1}</div>
               </div>`;
        }

        const ownedList = s.ownedCards.map((cid) => A.Data.CARDS[cid]).filter(Boolean);
        this.el.councilBody.innerHTML = `
          <div style="font-size:12px;color:var(--text-muted);margin-bottom:8px">
            Слоты Совета (${s.activeCards.length}/${maxSlots}). Открывайте дополнительные слоты в Древе Эпох (всего до 4). Собрано указов: <b>${ownedList.length} / ${Object.keys(A.Data.CARDS).length}</b>.
          </div>
          <div class="decree-slots-bar">${slotsHtml}</div>
          <div class="items-grid-3">
            ${ownedList
              .map((c) => {
                const eq = s.activeCards.includes(c.id);
                return `
                  <div class="decree-card cat-${c.category} ${eq ? 'equipped' : ''}">
                    <div style="display:flex;justify-content:space-between;align-items:center">
                      <strong style="font-size:13px;color:var(--gold-bright)">${c.icon} ${A.Utils.escapeHtml(c.name)}</strong>
                      <span class="tag">${A.Utils.escapeHtml(c.catLabel)}</span>
                    </div>
                    <div style="font-size:11px;color:#e0d4be;flex:1">${A.Utils.escapeHtml(c.desc)}</div>
                    <button class="${eq ? 'btn-secondary' : 'btn-primary'} btn-small" data-toggle-card="${c.id}">
                      ${eq ? 'Снять из Совета' : 'Вставить в Совет'}
                    </button>
                  </div>
                `;
              })
              .join('')}
          </div>
        `;
        this.el.councilBody.querySelectorAll('[data-toggle-card]').forEach((btn) => {
          btn.addEventListener('click', () => {
            this.game.performToggleCard(btn.getAttribute('data-toggle-card'));
            this.renderCouncil();
          });
        });
      } else if (this.councilTab === 'travel') {
        const zones = Object.values(A.World.ZONES);
        this.el.councilBody.innerHTML = `
          <div style="font-size:12px;color:var(--text-muted);margin-bottom:10px">
            Зажжённые Жаровни Эфира связывают все крылья замка мгновенным переходом.
          </div>
          <div class="items-grid-2">
            ${zones
              .map((z) => {
                const lit = z.brazier && !!s.litBraziers[z.brazier.id];
                const isCur = this.game.zone && this.game.zone.id === z.id;
                return `
                  <div class="building-card ${lit ? 'built' : ''}">
                    <strong style="font-family:var(--font-serif);color:var(--gold-bright)">🔥 ${A.Utils.escapeHtml(z.name)}</strong>
                    <div style="font-size:11px;color:var(--text-muted)">${A.Utils.escapeHtml(z.brazier ? z.brazier.name : '')}</div>
                    <div style="margin-top:6px">
                      ${
                        !lit
                          ? '<span class="tag">Жаровня ещё не зажжена</span>'
                          : isCur
                          ? '<button class="btn-secondary btn-small" data-travel-zone="' + z.id + '">Отдохнуть у этой Жаровни</button>'
                          : '<button class="btn-primary btn-small" data-travel-zone="' + z.id + '">Перенестись сюда</button>'
                      }
                    </div>
                  </div>
                `;
              })
              .join('')}
          </div>
        `;
        this.el.councilBody.querySelectorAll('[data-travel-zone]').forEach((btn) => {
          btn.addEventListener('click', () => {
            this.game.fastTravelToBrazier(btn.getAttribute('data-travel-zone'));
            this.closeModal('councilModal');
          });
        });
      }
    }

    // ------------------------------------------------------------------------
    // INVENTORY, SPELLBOOK & LORE JOURNAL
    // ------------------------------------------------------------------------
    openInventory(tab = 'gear') {
      this.closeAllModals();
      this.game.clearInputs();
      this.invTab = tab;
      document.querySelectorAll('[data-inv-tab]').forEach((b) => {
        b.classList.toggle('active', b.getAttribute('data-inv-tab') === tab);
      });
      this.el.inventoryModal.classList.remove('hidden');
      this.renderInventory();
    }

    renderInventory() {
      const s = this.game.state;
      const st = this.game.stats;
      const ord = A.Data.ORDERS[s.orderId] || A.Data.ORDERS.phoenix;
      const diff = A.Data.DIFFICULTIES[s.difficultyId] || A.Data.DIFFICULTIES.duelist;
      this.el.inventorySubheader.textContent = `${ord.icon} ${ord.name} • Сложность: ${diff.name}`;

      if (this.invTab === 'gear') {
        const slotLabels = { wand: 'Палочка', robe: 'Мантия', amulet: 'Амулет', ring: 'Кольцо' };
        const equipHtml = ['wand', 'robe', 'amulet', 'ring']
          .map((slot) => {
            const it = s.equipment[slot] ? A.Data.ITEMS[s.equipment[slot]] : null;
            const canUnequip =
              it &&
              !(slot === 'wand' && it.id === 'wand_walnut') &&
              !(slot === 'robe' && it.id === 'robe_novice');
            return `
              <div class="equip-slot-card">
                <div style="display:flex;justify-content:space-between;align-items:center">
                  <div style="font-size:10px;color:var(--gold);text-transform:uppercase">${slotLabels[slot]}</div>
                  ${canUnequip ? `<button class="btn-secondary btn-small" style="padding:2px 6px;font-size:10px" data-unequip-slot="${slot}">Снять</button>` : ''}
                </div>
                <div style="font-weight:700;font-size:13px;margin:3px 0">${it ? `${it.icon} ${A.Utils.escapeHtml(it.name)}` : '— Пусто —'}</div>
                <div style="font-size:11px;color:var(--text-muted)">${it ? A.Utils.escapeHtml(it.desc) : 'Купите у торговца или найдите в тайнике'}</div>
              </div>
            `;
          })
          .join('');

        const gearOwned = s.inventory.map((id) => A.Data.ITEMS[id]).filter((it) => it && ['wand', 'robe', 'amulet', 'ring'].includes(it.slot));
        const keysOwned = s.inventory.map((id) => A.Data.ITEMS[id]).filter((it) => it && it.slot === 'key');
        const totalKeys = Object.values(A.Data.ITEMS).filter((it) => it.slot === 'key').length;
        const treasuresList = Object.entries(s.treasures || {})
          .filter(([, cnt]) => cnt > 0)
          .map(([id, cnt]) => ({ item: A.Data.ITEMS[id], count: cnt }))
          .filter((e) => e.item);

        this.el.inventoryBody.innerHTML = `
          <div class="stats-ribbon">
            <span>HP: <b>${Math.round(st.maxHp)}</b></span>
            <span>Мана: <b>${Math.round(st.maxMana)}</b></span>
            <span>Сила магии: <b>${Math.round(st.spellPower * 100)}%</b></span>
            <span>Крит: <b>${Math.round(st.critChance * 100)}%</b></span>
            <span>Защита: <b>${Math.round(st.defense * 100)}%</b></span>
            <span>Реген Маны: <b>${st.manaRegen.toFixed(1)}/с</b></span>
            <span>Скорость: <b>${Math.round(st.moveSpeed)}</b></span>
          </div>

          <div class="equip-grid">${equipHtml}</div>

          <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:14px">
            <div class="panel-box" style="flex:1;min-width:240px">
              <h3>Зелья и Эликсиры</h3>
              <div style="display:flex;flex-direction:column;gap:8px">
                <div class="yield-row">
                  <span>💧 Зелье Лазурной Маны (${s.consumables.cons_mana_potion || 0})</span>
                  <button class="btn-secondary btn-small" id="btnInvUseMana" ${(s.consumables.cons_mana_potion || 0) > 0 ? '' : 'disabled'}>Выпить [G]</button>
                </div>
                <div class="yield-row">
                  <span>🧪 Эликсир Феникса (${s.consumables.cons_phoenix_elixir || 0})</span>
                  <button class="btn-primary btn-small" id="btnInvUseElixir" ${(s.consumables.cons_phoenix_elixir || 0) > 0 ? '' : 'disabled'}>Выпить (+25% урон)</button>
                </div>
              </div>
            </div>

            <div class="panel-box" style="flex:1;min-width:240px">
              <h3>Ключи от Тайных Врат (${keysOwned.length}/${totalKeys})</h3>
              <div style="font-size:12px;color:var(--text-muted)">
                ${keysOwned.length ? keysOwned.map((k) => `<div>${k.icon} <b style="color:var(--gold-bright)">${A.Utils.escapeHtml(k.name)}</b> — ${A.Utils.escapeHtml(k.desc)}</div>`).join('') : 'Ключи ещё не найдены. Загляните к торговцам Замка и Тёмного Леса!'}
              </div>
            </div>
          </div>

          <div class="panel-box" style="margin-bottom:14px">
            <h3>Трофеи и Ценности для продажи (${treasuresList.reduce((a, b) => a + b.count, 0)})</h3>
            ${
              treasuresList.length
                ? `<div class="items-grid-3">${treasuresList
                    .map(
                      ({ item, count }) => `
                    <div class="item-card">
                      <div style="display:flex;justify-content:space-between;align-items:center">
                        <strong style="font-size:12px;color:var(--gold-bright)">${item.icon} ${A.Utils.escapeHtml(item.name)} ×${count}</strong>
                        <span class="tag tag-gold">~◈ ${item.sellPrice}</span>
                      </div>
                      <div style="font-size:11px;color:#ded2be">${A.Utils.escapeHtml(item.desc)}</div>
                    </div>`
                    )
                    .join('')}</div>`
                : '<div style="font-size:12px;color:var(--text-muted)">Трофеев пока нет. Побеждайте врагов и боссов, открывайте сундуки — и продавайте ценности любому торговцу во вкладке «Продать»!</div>'
            }
          </div>

          <h3 style="font-family:var(--font-serif);color:var(--gold);margin:0 0 8px">Сумка снаряжения (${gearOwned.length})</h3>
          <div class="items-grid-3">
            ${gearOwned
              .map((it) => {
                const isEq = s.equipment[it.slot] === it.id;
                const rarTag = it.rarity === 'legendary' ? 'tag-violet' : it.rarity === 'rare' ? 'tag-gold' : '';
                return `
                  <div class="item-card">
                    <div style="display:flex;justify-content:space-between;align-items:center">
                      <strong style="font-size:13px;color:var(--gold-bright)">${it.icon} ${A.Utils.escapeHtml(it.name)}</strong>
                      <span class="tag ${rarTag}">${slotLabels[it.slot]}</span>
                    </div>
                    <div style="font-size:11px;color:#ded2be;flex:1">${A.Utils.escapeHtml(it.desc)}</div>
                    <button class="${isEq ? 'btn-secondary' : 'btn-primary'} btn-small" data-equip-item="${it.id}" ${isEq ? 'disabled' : ''}>
                      ${isEq ? 'Надето' : 'Надеть'}
                    </button>
                  </div>
                `;
              })
              .join('')}
          </div>
        `;

        const bm = document.getElementById('btnInvUseMana');
        if (bm) bm.addEventListener('click', () => { this.game.useManaPotion(); this.renderInventory(); });
        const be = document.getElementById('btnInvUseElixir');
        if (be) be.addEventListener('click', () => { this.game.usePhoenixElixir(); this.renderInventory(); });

        this.el.inventoryBody.querySelectorAll('[data-equip-item]').forEach((btn) => {
          btn.addEventListener('click', () => {
            this.game.equipItem(btn.getAttribute('data-equip-item'));
            this.renderInventory();
          });
        });
        this.el.inventoryBody.querySelectorAll('[data-unequip-slot]').forEach((btn) => {
          btn.addEventListener('click', () => {
            this.game.unequipItem(btn.getAttribute('data-unequip-slot'));
            this.renderInventory();
          });
        });
      } else if (this.invTab === 'spells') {
        this.el.inventoryBody.innerHTML = `
          <div style="font-size:12px;color:var(--text-muted);margin-bottom:10px">
            Назначьте открытые заклинания в активные слоты <b>1–4</b>. Новые заклинания открываются в <b>Древе Эпох</b> [C].
          </div>
          <div class="items-grid-2">
            ${Object.values(A.Data.SPELLS)
              .map((sp) => {
                const unlocked = s.unlockedSpells.includes(sp.id);
                const curSlot = s.equippedSpells.indexOf(sp.id);
                return `
                  <div class="item-card" style="opacity:${unlocked ? 1 : 0.55}">
                    <div style="display:flex;justify-content:space-between;align-items:center">
                      <strong style="color:${sp.color};font-family:var(--font-serif)">${sp.icon} ${A.Utils.escapeHtml(sp.name)} <small style="color:var(--text-muted)">(${sp.latin})</small></strong>
                      ${curSlot >= 0 ? `<span class="tag tag-emerald">Слот ${curSlot + 1}</span>` : ''}
                    </div>
                    <div style="font-size:11px;color:#dfd4c0">${A.Utils.escapeHtml(sp.desc)}</div>
                    <div style="font-size:11px;color:var(--text-muted)">Урон: <b>${sp.damage}</b> • Мана: <b>${sp.manaCost}</b> • КД: <b>${sp.cooldown}с</b></div>
                    ${
                      unlocked
                        ? `<div style="display:flex;gap:5px;margin-top:4px">
                            ${[0, 1, 2, 3].map((idx) => `<button class="${curSlot === idx ? 'btn-primary' : 'btn-secondary'} btn-small" data-assign-spell="${sp.id}" data-slot="${idx}">Слот ${idx + 1}</button>`).join('')}
                          </div>`
                        : `<div style="font-size:11px;color:#d6a78b">🔒 ${A.Utils.escapeHtml(sp.unlockHint || 'Открывается в Древе Эпох')}</div>`
                    }
                  </div>
                `;
              })
              .join('')}
          </div>
        `;
        this.el.inventoryBody.querySelectorAll('[data-assign-spell]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const spId = btn.getAttribute('data-assign-spell');
            const slot = parseInt(btn.getAttribute('data-slot'), 10);
            this.game.assignSpellToSlot(spId, slot);
            this.renderInventory();
          });
        });
      } else if (this.invTab === 'journal') {
        const secretsFound = Object.keys(s.revealedWalls).filter((k) => s.revealedWalls[k]).length;
        const allBosses = Object.values(A.Data.ENEMIES).filter((e) => e.isBoss);
        const bossesKilled = allBosses.filter((b) => s.defeatedBosses[b.id]);
        const loreRead = [];
        for (const z of Object.values(A.World.ZONES)) {
          for (const ins of z.inscriptions) {
            if (s.readInscriptions[ins.id]) loreRead.push({ zone: z.name, ...ins });
          }
        }
        const merchantLore = Object.values(A.Data.MERCHANTS).filter((m) => s.talkedMerchants && s.talkedMerchants[m.id]);

        this.el.inventoryBody.innerHTML = `
          <div class="stats-ribbon">
            <span>Открыто тайных комнат: <b>${secretsFound}</b></span>
            <span>Боссы повержены: <b>${bossesKilled.length} / ${allBosses.length}</b></span>
            <span>Побеждено врагов: <b>${s.stats.kills || 0}</b></span>
            <span>Парирований: <b>${s.stats.parries || 0}</b></span>
            <span>Гибелей: <b>${s.stats.deaths || 0}</b></span>
          </div>

          <h3 style="font-family:var(--font-serif);color:var(--gold);margin:0 0 8px">Хроника Замка Арканум</h3>
          <div class="items-grid-2" style="margin-bottom:14px">
            ${(A.Data.LORE_CODEX || [])
              .map(
                (ch) => `
                <div class="panel-box">
                  <div style="font-weight:700;color:var(--gold-bright)">${ch.icon} ${A.Utils.escapeHtml(ch.title)}</div>
                  <div style="font-size:12px;color:#e0d4be;margin-top:4px;line-height:1.5">${A.Utils.escapeHtml(ch.text)}</div>
                </div>`
              )
              .join('')}
          </div>

          <h3 style="font-family:var(--font-serif);color:var(--gold);margin:0 0 8px">Бестиарий Поверженных Боссов (${bossesKilled.length} / ${allBosses.length})</h3>
          ${
            bossesKilled.length
              ? `<div class="items-grid-2" style="margin-bottom:14px">${bossesKilled
                  .map(
                    (b) => `
                  <div class="panel-box">
                    <div style="font-weight:700;color:#ffcf80">☠ ${A.Utils.escapeHtml(b.name)} <span class="tag">${A.Utils.escapeHtml(b.subtitle)}</span></div>
                    <div style="font-size:12px;color:#e0d4be;margin-top:4px;line-height:1.48">${A.Utils.escapeHtml(b.lore || '')}</div>
                  </div>`
                  )
                  .join('')}</div>`
              : '<div style="color:var(--text-muted);font-size:12px;margin-bottom:14px">Записи о стражах появятся здесь по мере их поражения в бою.</div>'
          }

          <h3 style="font-family:var(--font-serif);color:var(--gold);margin:0 0 8px">Скрижали, Дневники и Свидетельства (${loreRead.length + merchantLore.length})</h3>
          ${
            loreRead.length || merchantLore.length
              ? [
                  ...merchantLore.map(
                    (m) => `
                    <div class="panel-box" style="margin-bottom:8px">
                      <div style="font-weight:700;color:var(--gold-bright)">${m.icon} ${A.Utils.escapeHtml(m.loreTitle || m.name)} <span class="tag tag-gold">Беседа</span></div>
                      <div style="font-size:12px;color:#e0d4be;margin-top:4px">${A.Utils.escapeHtml(m.loreText)}</div>
                    </div>`
                  ),
                  ...loreRead.map(
                    (l) => `
                    <div class="panel-box" style="margin-bottom:8px">
                      <div style="font-weight:700;color:var(--gold-bright)">${l.icon} ${A.Utils.escapeHtml(l.title)} <span class="tag">${A.Utils.escapeHtml(l.zone)}</span></div>
                      <div style="font-size:12px;color:#e0d4be;margin-top:4px">${A.Utils.escapeHtml(l.text)}</div>
                    </div>`
                  )
                ].join('')
              : '<div style="color:var(--text-muted);font-size:13px">Осматривайте надписи в замке клавишей [E] и расспрашивайте торговцев, чтобы пополнить летопись и получить Знания.</div>'
          }
        `;
      }
    }

    // ------------------------------------------------------------------------
    // MERCHANT SHOP MODAL (BUY & SELL + LORE)
    // ------------------------------------------------------------------------
    openMerchant(merchantId, tab = 'buy') {
      const m = A.Data.MERCHANTS[merchantId];
      if (!m) return;
      this.closeAllModals();
      this.game.clearInputs();
      this.currentMerchantId = merchantId;
      this.merchantTab = tab;
      document.querySelectorAll('[data-merchant-tab]').forEach((b) => {
        b.classList.toggle('active', b.getAttribute('data-merchant-tab') === tab);
      });
      this.el.merchantName.textContent = `${m.icon} ${m.name} — ${m.title}`;
      this.el.merchantQuote.textContent = m.quote;
      this.el.merchantModal.classList.remove('hidden');
      this.renderMerchant();
    }

    renderMerchant() {
      const m = A.Data.MERCHANTS[this.currentMerchantId];
      if (!m) return;
      const s = this.game.state;
      const liveStats = A.Civ.computePlayerStats(s);
      const discPct = Math.round(liveStats.shopDiscount * 100);
      const sellBonusPct = Math.round((liveStats.sellBonus || 0) * 100);

      if (this.merchantTab === 'buy') {
        this.el.merchantBody.innerHTML = `
          <div class="stats-ribbon">
            <span>Ваше Золото: <b class="res-gold">◈ ${Math.floor(s.resources.gold)}</b></span>
            ${discPct > 0 ? `<span class="tag tag-emerald">Ваша скидка: -${discPct}%</span>` : ''}
            <span style="margin-left:auto;color:var(--text-muted);font-size:12px">Нужно золото? Переключитесь на вкладку «Продать»!</span>
          </div>
          <div class="items-grid-2">
            ${m.stock
              .map((entry, idx) => {
                let title = '';
                let desc = '';
                let icon = '';
                let basePrice = entry.price || 50;
                let alreadyOwned = false;
                let badge = '';

                if (entry.type === 'item') {
                  const it = A.Data.ITEMS[entry.id];
                  title = it.name;
                  desc = it.desc;
                  icon = it.icon;
                  basePrice = it.price;
                  badge = it.rarity === 'legendary' ? 'Легендарный' : it.rarity === 'rare' ? 'Редкий' : 'Товар';
                  if (entry.unique) {
                    if (it.slot === 'upgrade') {
                      alreadyOwned = !!s.purchasedUnique[`${m.id}_${entry.id}`];
                    } else {
                      alreadyOwned = s.inventory.includes(entry.id);
                    }
                  }
                } else if (entry.type === 'card') {
                  const c = A.Data.CARDS[entry.id];
                  title = c.name;
                  desc = c.desc;
                  icon = c.icon;
                  badge = c.catLabel;
                  alreadyOwned = s.ownedCards.includes(entry.id);
                }

                const price = A.Civ.getDiscountedPrice(s, basePrice);
                const canAfford = s.resources.gold >= price && !alreadyOwned;
                return `
                  <div class="shop-card">
                    <div style="display:flex;justify-content:space-between;align-items:center">
                      <strong style="color:var(--gold-bright);font-size:13px">${icon} ${A.Utils.escapeHtml(title)}</strong>
                      <span class="tag ${badge === 'Легендарный' ? 'tag-violet' : 'tag-gold'}">${A.Utils.escapeHtml(badge)}</span>
                    </div>
                    <div style="font-size:11px;color:#dfd4c0;flex:1">${A.Utils.escapeHtml(desc)}</div>
                    <div style="display:flex;justify-content:space-between;align-items:center;margin-top:4px">
                      <span class="res-gold" style="font-weight:700">◈ ${price}</span>
                      ${
                        alreadyOwned
                          ? '<span class="tag tag-emerald">Уже куплено</span>'
                          : `<button class="btn-primary btn-small" data-buy-idx="${idx}" ${canAfford ? '' : 'disabled'}>Купить</button>`
                      }
                    </div>
                  </div>
                `;
              })
              .join('')}
          </div>
        `;

        this.el.merchantBody.querySelectorAll('[data-buy-idx]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const idx = parseInt(btn.getAttribute('data-buy-idx'), 10);
            this.game.buyFromMerchant(m.id, idx);
            this.renderMerchant();
          });
        });
      } else {
        // SELL TAB!
        const treasures = Object.entries(s.treasures || {})
          .filter(([, cnt]) => cnt > 0)
          .map(([id, cnt]) => ({ item: A.Data.ITEMS[id], count: cnt, price: A.Civ.getSellPrice(s, id, m.id) }))
          .filter((e) => e.item && e.price > 0);
        const totalTreasureValue = treasures.reduce((acc, e) => acc + e.price * e.count, 0);

        const sellableGear = s.inventory
          .map((id) => A.Data.ITEMS[id])
          .filter((it) => it && ['wand', 'robe', 'amulet', 'ring'].includes(it.slot) && it.price > 0);

        const sellableCons = Object.entries(s.consumables || {})
          .filter(([, cnt]) => cnt > 0)
          .map(([id, cnt]) => ({ item: A.Data.ITEMS[id], count: cnt, price: A.Civ.getSellPrice(s, id, m.id) }))
          .filter((e) => e.item && e.price > 0);

        this.el.merchantBody.innerHTML = `
          <div class="stats-ribbon">
            <span>Ваше Золото: <b class="res-gold">◈ ${Math.floor(s.resources.gold)}</b></span>
            <span class="tag tag-gold">Ставка выкупа: ${Math.round((m.sellMult || 0.45) * 100)}%${m.id === 'velvet' ? ' (+20% на трофеи!)' : ''}</span>
            ${sellBonusPct > 0 ? `<span class="tag tag-emerald">Бонус торговли: +${sellBonusPct}%</span>` : ''}
            ${
              totalTreasureValue > 0
                ? `<button id="btnSellAllTreasures" class="btn-primary btn-small" style="margin-left:auto">Продать все трофеи (+◈ ${totalTreasureValue})</button>`
                : ''
            }
          </div>

          <h3 style="font-family:var(--font-serif);color:var(--gold);margin:4px 0 8px">Трофеи и Ценности (${treasures.reduce((a, b) => a + b.count, 0)})</h3>
          ${
            treasures.length
              ? `<div class="items-grid-2" style="margin-bottom:14px">${treasures
                  .map(
                    (e) => `
                  <div class="shop-card">
                    <div style="display:flex;justify-content:space-between;align-items:center">
                      <strong style="color:var(--gold-bright);font-size:13px">${e.item.icon} ${A.Utils.escapeHtml(e.item.name)} ×${e.count}</strong>
                      <span class="tag tag-violet">Трофей</span>
                    </div>
                    <div style="font-size:11px;color:#dfd4c0;flex:1">${A.Utils.escapeHtml(e.item.desc)}</div>
                    <div style="display:flex;justify-content:space-between;align-items:center;margin-top:4px">
                      <span class="res-gold" style="font-weight:700">+◈ ${e.price} / шт.</span>
                      <button class="btn-primary btn-small" data-sell-treasure="${e.item.id}">Продать 1</button>
                    </div>
                  </div>`
                  )
                  .join('')}</div>`
              : '<div style="font-size:12px;color:var(--text-muted);margin-bottom:14px">Трофеев в сумке нет.</div>'
          }

          <h3 style="font-family:var(--font-serif);color:var(--gold);margin:4px 0 8px">Снаряжение из сумки (${sellableGear.length})</h3>
          ${
            sellableGear.length
              ? `<div class="items-grid-2" style="margin-bottom:14px">${sellableGear
                  .map((it) => {
                    const isEq = s.equipment[it.slot] === it.id;
                    const price = A.Civ.getSellPrice(s, it.id, m.id);
                    return `
                      <div class="shop-card">
                        <div style="display:flex;justify-content:space-between;align-items:center">
                          <strong style="color:var(--gold-bright);font-size:13px">${it.icon} ${A.Utils.escapeHtml(it.name)}</strong>
                          ${isEq ? '<span class="tag tag-emerald">Надето</span>' : '<span class="tag">В сумке</span>'}
                        </div>
                        <div style="font-size:11px;color:#dfd4c0;flex:1">${A.Utils.escapeHtml(it.desc)}</div>
                        <div style="display:flex;justify-content:space-between;align-items:center;margin-top:4px">
                          <span class="res-gold" style="font-weight:700">+◈ ${price}</span>
                          ${
                            isEq
                              ? '<span style="font-size:11px;color:var(--text-muted)">Снимите в Инвентаре [I]</span>'
                              : `<button class="btn-secondary btn-small" data-sell-gear="${it.id}">Продать</button>`
                          }
                        </div>
                      </div>`;
                  })
                  .join('')}</div>`
              : '<div style="font-size:12px;color:var(--text-muted);margin-bottom:14px">Нет дополнительного снаряжения на продажу (базовые палочка/мантия и ключи не продаются).</div>'
          }

          <h3 style="font-family:var(--font-serif);color:var(--gold);margin:4px 0 8px">Зелья и Расходники</h3>
          ${
            sellableCons.length
              ? `<div class="items-grid-2">${sellableCons
                  .map(
                    (e) => `
                  <div class="shop-card">
                    <div style="display:flex;justify-content:space-between;align-items:center">
                      <strong style="color:var(--gold-bright);font-size:13px">${e.item.icon} ${A.Utils.escapeHtml(e.item.name)} ×${e.count}</strong>
                      <span class="tag">Расходник</span>
                    </div>
                    <div style="display:flex;justify-content:space-between;align-items:center;margin-top:4px">
                      <span class="res-gold" style="font-weight:700">+◈ ${e.price} / шт.</span>
                      <button class="btn-secondary btn-small" data-sell-cons="${e.item.id}">Продать 1</button>
                    </div>
                  </div>`
                  )
                  .join('')}</div>`
              : '<div style="font-size:12px;color:var(--text-muted)">Нет расходников на продажу.</div>'
          }
        `;

        const btnAll = document.getElementById('btnSellAllTreasures');
        if (btnAll) {
          btnAll.addEventListener('click', () => {
            this.game.sellAllTreasures(m.id);
            this.renderMerchant();
          });
        }
        this.el.merchantBody.querySelectorAll('[data-sell-treasure]').forEach((btn) => {
          btn.addEventListener('click', () => {
            this.game.sellTreasureItem(m.id, btn.getAttribute('data-sell-treasure'));
            this.renderMerchant();
          });
        });
        this.el.merchantBody.querySelectorAll('[data-sell-gear]').forEach((btn) => {
          btn.addEventListener('click', () => {
            this.game.sellGearItem(m.id, btn.getAttribute('data-sell-gear'));
            this.renderMerchant();
          });
        });
        this.el.merchantBody.querySelectorAll('[data-sell-cons]').forEach((btn) => {
          btn.addEventListener('click', () => {
            this.game.sellConsumableItem(m.id, btn.getAttribute('data-sell-cons'));
            this.renderMerchant();
          });
        });
      }
    }

    // ------------------------------------------------------------------------
    // WORLD MAP MODAL (ALL 10 ZONES & FLOORS — NO SECRET SPOILERS!)
    // ------------------------------------------------------------------------
    openWorldMap() {
      this.closeAllModals();
      this.game.clearInputs();
      this.el.mapModal.classList.remove('hidden');
      const s = this.game.state;
      const curId = this.game.zone ? this.game.zone.id : 'hub';

      const zoneBox = (zid) => {
        const z = A.World.ZONES[zid];
        const lit = z.brazier && !!s.litBraziers[z.brazier.id];
        const bossType = z.bossSpawn ? z.bossSpawn.type : null;
        const bossData = bossType ? A.Data.ENEMIES[bossType] : null;
        const bossDead = bossType ? !!s.defeatedBosses[bossType] : false;
        const secretsFound = z.illusoryWalls.filter((w) => s.revealedWalls[w.id]).length;
        const hasStain = s.aetherStain && s.aetherStain.zoneId === zid;

        return `
          <div class="map-zone-node ${curId === zid ? 'current' : ''} ${bossDead ? 'cleared' : ''}">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
              <strong style="font-family:var(--font-serif);color:var(--gold-bright);font-size:13px">${A.Utils.escapeHtml(z.name)}</strong>
              <span class="tag">${A.Utils.escapeHtml(z.floorLabel || '')}</span>
            </div>
            <div style="font-size:11px;display:flex;flex-wrap:wrap;gap:4px;margin-top:4px">
              <span class="tag ${lit ? 'tag-emerald' : ''}">${lit ? '🔥 Жаровня' : 'Не открыта'}</span>
              ${
                bossType
                  ? `<span class="tag ${bossDead ? 'tag-emerald' : 'tag-crimson'}">${bossDead ? '✓ ' + A.Utils.escapeHtml(bossData ? bossData.name : 'Босс') : '☠ ' + A.Utils.escapeHtml(bossData ? bossData.name : 'Босс')}</span>`
                  : '<span class="tag tag-gold">Мирный Хаб</span>'
              }
              ${secretsFound > 0 ? `<span class="tag tag-violet">Тайны открыты: ${secretsFound}</span>` : ''}
              ${hasStain ? `<span class="tag tag-crimson">✦ Пятно: ${s.aetherStain.amount}</span>` : ''}
            </div>
            ${lit ? `<button class="btn-secondary btn-small" style="margin-top:6px" data-map-travel="${zid}">${curId === zid ? 'К Жаровне' : 'Перенестись'}</button>` : ''}
          </div>
        `;
      };

      this.el.mapBody.innerHTML = `
        <div class="world-map-v2">
          <div class="map-wing-section">
            <div class="map-wing-title">⬆ СЕВЕР — БАШНЯ ЗАТМЕНИЯ (3 ЭТАЖА • ВРАТА ТРЁХ ПЕЧАТЕЙ)</div>
            <div class="map-wing-row-3">
              ${zoneBox('eclipse')}
              ${zoneBox('eclipse_upper')}
              ${zoneBox('eclipse_summit')}
            </div>
          </div>

          <div class="map-middle-row">
            <div class="map-wing-section">
              <div class="map-wing-title">⬅ ЗАПАД — БИБЛИОТЕКА (2 ЭТАЖА)</div>
              <div class="map-wing-col">
                ${zoneBox('library')}
                ${zoneBox('library_upper')}
              </div>
            </div>

            <div class="map-wing-section map-hub-section">
              <div class="map-wing-title">✦ ЦЕНТР — АКАДЕМИЯ</div>
              ${zoneBox('hub')}
              <div style="font-size:11px;color:var(--text-muted);margin-top:8px;line-height:1.45">
                Иллюзорные стены теперь сливаются с камнем и не подсвечиваются! Внимательно читайте записки и проверяйте подозрительные тупики заклинанием или перекатом.
              </div>
            </div>

            <div class="map-wing-section">
              <div class="map-wing-title">➡ ВОСТОК — ВЫХОД В ТЁМНЫЙ ЛЕС (2 ЗОНЫ${s.litBraziers && s.litBraziers.brazier_dark_coven || s.revealedWalls && s.revealedWalls.secret_dark_forest_coven ? ' + ТАЙНЫЙ ЗАЛ' : ''})</div>
              <div class="map-wing-col">
                ${zoneBox('forest')}
                ${zoneBox('dark_forest')}
                ${(s.revealedWalls && s.revealedWalls.secret_dark_forest_coven) || (s.litBraziers && s.litBraziers.brazier_dark_coven) || curId === 'dark_coven' ? zoneBox('dark_coven') : ''}
              </div>
            </div>
          </div>

          <div class="map-wing-section">
            <div class="map-wing-title">⬇ ЮГ — ПОДЗЕМЕЛЬЯ ЗАМКА (2 ЯРУСА)</div>
            <div class="map-wing-row-2">
              ${zoneBox('catacombs')}
              ${zoneBox('deep_dungeon')}
            </div>
          </div>
        </div>
      `;

      this.el.mapBody.querySelectorAll('[data-map-travel]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.game.fastTravelToBrazier(btn.getAttribute('data-map-travel'));
          this.closeModal('mapModal');
        });
      });
    }

    // ------------------------------------------------------------------------
    // LORE READER, PAUSE & VICTORY ENDING
    // ------------------------------------------------------------------------
    openLore(title, text, quote = '') {
      this.closeAllModals();
      this.game.clearInputs();
      this.el.loreTitle.textContent = title;
      this.el.loreBody.innerHTML = `
        <p style="margin:0">${A.Utils.escapeHtml(text)}</p>
        ${quote ? `<div class="lore-quote">${A.Utils.escapeHtml(quote)}</div>` : ''}
      `;
      this.el.loreModal.classList.remove('hidden');
    }

    openPause() {
      this.closeAllModals();
      this.game.clearInputs();
      const s = this.game.state;
      const ord = A.Data.ORDERS[s.orderId];
      const diff = A.Data.DIFFICULTIES[s.difficultyId];
      const era = A.Civ.getCurrentEra(s);
      this.el.pauseStatsSummary.innerHTML = `
        <div><b>Орден:</b> ${ord.icon} ${ord.name}</div>
        <div><b>Сложность:</b> ${diff.name} (${diff.subtitle})</div>
        <div><b>Хроника:</b> День ${s.day} • ${era.name}</div>
        <div><b>Автосохранение:</b> активно (локальное хранилище браузера)</div>
      `;
      this._syncAudioButtons(A.Audio.muted);
      this.el.pauseModal.classList.remove('hidden');
    }

    openEnding(game) {
      this.closeAllModals();
      game.clearInputs();
      const s = game.state;
      const ord = A.Data.ORDERS[s.orderId];
      const diff = A.Data.DIFFICULTIES[s.difficultyId];
      const era = A.Civ.getCurrentEra(s);
      const secrets = Object.values(s.revealedWalls).filter(Boolean).length;
      const totalSecrets = Object.values(A.World.ZONES).reduce((acc, z) => acc + z.illusoryWalls.length, 0);
      const allBosses = Object.values(A.Data.ENEMIES).filter((e) => e.isBoss);
      const bossesKilled = allBosses.filter((b) => s.defeatedBosses[b.id]).length;
      const techs = Object.values(s.unlockedTechs).filter(Boolean).length;
      const buildings = Object.values(s.builtBuildings).filter(Boolean).length;

      let rank = 'Хранитель Рассвета';
      if (secrets >= 7 && buildings >= 5) rank = 'Великий Архимаг Золотого Века';
      else if (s.difficultyId === 'abyss' || s.difficultyId === 'duelist') rank = 'Непобедимый Дуэлянт Затмения';

      this.el.endingBody.innerHTML = `
        <div class="ending-chronicle">
          <div style="font-size:34px">☀ 🏰 ✦</div>
          <p style="font-family:var(--font-serif);font-size:16px;line-height:1.65;margin:0">
            Лорд Малакор повержен на третьем этаже Башни, а вечная тень над Арканумом, Тёмным Лесом и Подземельями рассеивается в лучах восходящего солнца.
            Под вашим началом <b>${A.Utils.escapeHtml(ord.name)}</b> вознёс Академию к вершине магической цивилизации!
          </p>
          <div style="font-family:var(--font-serif);font-size:20px;color:var(--gold-bright)">
            Титул Хроники: «${rank}»
          </div>
          <div class="ending-stats-grid">
            <div class="ending-stat"><strong>День ${s.day}</strong><span>Пройдено ходов</span></div>
            <div class="ending-stat"><strong>${era.name}</strong><span>Достигнутая эпоха</span></div>
            <div class="ending-stat"><strong>${bossesKilled} / ${allBosses.length}</strong><span>Повержено боссов</span></div>
            <div class="ending-stat"><strong>${techs} / ${A.Data.TECHS.length}</strong><span>Технологий Эпох</span></div>
            <div class="ending-stat"><strong>${buildings} / ${A.Data.BUILDINGS.length}</strong><span>Крыльев Академии</span></div>
            <div class="ending-stat"><strong>${secrets} / ${totalSecrets}</strong><span>Тайных комнат</span></div>
          </div>
          <div style="display:flex;gap:10px;justify-content:center;margin-top:8px">
            <button id="btnContinueAfterWin" class="btn-primary">Продолжить исследование Замка</button>
            <button id="btnNewChronicleAfterWin" class="btn-secondary">В Главное Меню</button>
          </div>
        </div>
      `;
      this.el.endingModal.classList.remove('hidden');

      document.getElementById('btnContinueAfterWin').addEventListener('click', () => {
        A.Audio.playUiClick();
        this.closeModal('endingModal');
      });
      document.getElementById('btnNewChronicleAfterWin').addEventListener('click', () => {
        A.Audio.playUiClick();
        this.game.returnToTitle();
      });
    }
  }

  A.UI = new UIManager();
})(window);
