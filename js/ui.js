/**
 * SHADOW SWITCH — UI Controller & Progression Manager
 * Handles menu transitions, modal dialogs, HUD timers, star ratings,
 * localStorage persistence, and touch controls.
 */

class UIManager {
  constructor() {
    // DOM Elements Cache
    this.hud = document.getElementById('game-hud');
    this.hudLevelNum = document.getElementById('hud-level-num');
    this.hudLevelName = document.getElementById('hud-level-name');
    this.hudTimer = document.getElementById('hud-timer-text');
    this.hudHintBox = document.getElementById('hud-hint-box');
    this.hudHintText = document.getElementById('hud-hint-text');
    this.hudBtnMute = document.getElementById('hud-btn-mute');
    this.hudBtnRestart = document.getElementById('hud-btn-restart');
    this.hudBtnPause = document.getElementById('hud-btn-pause');

    // Screens
    this.screens = {
      menu: document.getElementById('screen-menu'),
      levels: document.getElementById('screen-levels'),
      howto: document.getElementById('screen-howto'),
      settings: document.getElementById('screen-settings'),
      credits: document.getElementById('screen-credits'),
      pause: document.getElementById('screen-pause'),
      win: document.getElementById('screen-win'),
      gameComplete: document.getElementById('screen-game-complete')
    };

    // Level Select Grid Container
    this.levelGridContainer = document.getElementById('level-grid-container');

    // Settings Controls
    this.sliderMaster = document.getElementById('slider-master-volume');
    this.sliderMusic = document.getElementById('slider-music-volume');
    this.sliderSfx = document.getElementById('slider-sfx-volume');
    this.labelMaster = document.getElementById('label-master-volume');
    this.labelMusic = document.getElementById('label-music-volume');
    this.labelSfx = document.getElementById('label-sfx-volume');
    this.toggleGuides = document.getElementById('toggle-shadow-guides');
    this.toggleShake = document.getElementById('toggle-screen-shake');
    this.toggleTouch = document.getElementById('toggle-touch-controls');
    this.touchLayer = document.getElementById('touch-controls');

    // Win Modal Fields
    this.winTitle = document.getElementById('win-level-title');
    this.winStars = [
      document.getElementById('win-star-1'),
      document.getElementById('win-star-2'),
      document.getElementById('win-star-3')
    ];
    this.winShardsText = document.getElementById('win-shards-text');
    this.winTime = document.getElementById('win-time');
    this.winBestTime = document.getElementById('win-best-time');
    this.btnWinNext = document.getElementById('btn-win-next');

    // Progression State (persisted)
    this.unlockedLevel = 1;
    this.starsMap = {}; // { [levelId]: 0..3 }
    this.bestTimes = {}; // { [levelId]: seconds }
    this.settings = {
      shadowGuides: true,
      screenShake: true,
      touchControls: false
    };

    // Current Active Screen
    this.activeScreen = 'menu';

    // Load saved progression
    this.loadProgress();

    // Setup Event Listeners
    this.initEventListeners();
  }

  // ==========================================================================
  // PROGRESSION & STORAGE
  // ==========================================================================

  loadProgress() {
    try {
      const data = localStorage.getItem('shadow_switch_save');
      if (data) {
        const parsed = JSON.parse(data);
        if (typeof parsed.unlockedLevel === 'number') this.unlockedLevel = parsed.unlockedLevel;
        if (parsed.starsMap) this.starsMap = parsed.starsMap;
        if (parsed.bestTimes) this.bestTimes = parsed.bestTimes;
        if (parsed.settings) this.settings = { ...this.settings, ...parsed.settings };
      }
    } catch (e) {
      console.warn('LocalStorage load failed, using defaults:', e);
    }

    // Auto-detect mobile touch screen
    if ('ontouchstart' in window || (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0)) {
      this.settings.touchControls = true;
    }

    this.applySettingsToDOM();
    this.renderLevelGrid();
  }

  saveProgress() {
    try {
      localStorage.setItem('shadow_switch_save', JSON.stringify({
        unlockedLevel: this.unlockedLevel,
        starsMap: this.starsMap,
        bestTimes: this.bestTimes,
        settings: this.settings
      }));
    } catch (e) {
      // Storage unavailable
    }
  }

  resetProgress() {
    if (confirm("Are you sure you want to reset all game progress and unlocked chapters?")) {
      this.unlockedLevel = 1;
      this.starsMap = {};
      this.bestTimes = {};
      this.saveProgress();
      this.renderLevelGrid();
      if (window.audio) window.audio.playButtonClick();
      alert("Progress has been reset.");
    }
  }

  // ==========================================================================
  // SCREEN MANAGEMENT
  // ==========================================================================

  showScreen(name) {
    this.activeScreen = name;
    Object.keys(this.screens).forEach(key => {
      const el = this.screens[key];
      if (el) {
        if (key === name) {
          el.classList.add('active');
          el.classList.remove('hidden');
        } else {
          el.classList.remove('active');
          el.classList.add('hidden');
        }
      }
    });

    // Control HUD visibility
    if (name === null) {
      this.hud.classList.remove('hidden');
      if (this.settings.touchControls) {
        this.touchLayer.classList.remove('hidden');
      }
    } else {
      if (name === 'menu' || name === 'levels' || name === 'howto' || name === 'credits' || name === 'gameComplete') {
        this.hud.classList.add('hidden');
        this.touchLayer.classList.add('hidden');
      }
    }
  }

  hideAllScreens() {
    this.showScreen(null);
  }

  // ==========================================================================
  // HUD UPDATES
  // ==========================================================================

  updateHUD(level, timerSeconds, shardsCount) {
    if (!level) return;

    this.hudLevelNum.textContent = `LEVEL ${level.id.toString().padStart(2, '0')}`;
    this.hudLevelName.textContent = level.name;

    if (level.hint) {
      this.hudHintText.textContent = level.hint;
      this.hudHintBox.style.display = 'flex';
    } else {
      this.hudHintBox.style.display = 'none';
    }

    // Format Timer MM:SS
    const mins = Math.floor(timerSeconds / 60);
    const secs = Math.floor(timerSeconds % 60);
    this.hudTimer.textContent = `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;

    // Update Shard Star Icons
    for (let i = 1; i <= 3; i++) {
      const el = document.getElementById(`shard-${i}`);
      if (el) {
        if (i <= shardsCount) {
          el.classList.add('collected');
          el.classList.remove('empty');
        } else {
          el.classList.remove('collected');
          el.classList.add('empty');
        }
      }
    }
  }

  updateMuteIcon(isMuted) {
    const iconSpan = this.hudBtnMute.querySelector('.btn-icon');
    if (iconSpan) {
      iconSpan.textContent = isMuted ? '🔇' : '🔊';
    }
  }

  // ==========================================================================
  // LEVEL SELECT GRID BUILDER
  // ==========================================================================

  renderLevelGrid() {
    if (!this.levelGridContainer) return;
    this.levelGridContainer.innerHTML = '';

    const levels = window.LEVELS_DATA || [];
    levels.forEach(lvl => {
      const isLocked = lvl.id > this.unlockedLevel;
      const stars = this.starsMap[lvl.id] || 0;
      const best = this.bestTimes[lvl.id];

      const card = document.createElement('div');
      card.className = `level-card ${isLocked ? 'locked' : 'unlocked'}`;

      if (isLocked) {
        card.innerHTML = `
          <div class="card-num">${lvl.id.toString().padStart(2, '0')}</div>
          <div class="card-lock-badge">🔒</div>
          <div class="card-name">Locked</div>
        `;
      } else {
        const starHTML = `
          <span class="${stars >= 1 ? 'active' : ''}">★</span>
          <span class="${stars >= 2 ? 'active' : ''}">★</span>
          <span class="${stars >= 3 ? 'active' : ''}">★</span>
        `;
        const timeHTML = best !== undefined ? `Best: ${this.formatTime(best)}` : `Untimed`;

        card.innerHTML = `
          <div class="card-num">${lvl.id.toString().padStart(2, '0')}</div>
          <div class="card-name">${lvl.name}</div>
          <div class="card-stars">${starHTML}</div>
          <div class="card-time">${timeHTML}</div>
        `;

        card.addEventListener('click', () => {
          if (window.audio) window.audio.playButtonClick();
          this.hideAllScreens();
          if (window.game) window.game.loadLevel(lvl.id);
        });
      }

      this.levelGridContainer.appendChild(card);
    });
  }

  formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }

  // ==========================================================================
  // LEVEL WIN & FINALE DISPLAY
  // ==========================================================================

  showLevelComplete(levelId, timeSeconds, starsEarned, isLastLevel) {
    const level = (window.LEVELS_DATA || []).find(l => l.id === levelId);
    this.winTitle.textContent = level ? level.name : `Level ${levelId}`;

    // Update progression
    const prevStars = this.starsMap[levelId] || 0;
    if (starsEarned > prevStars) {
      this.starsMap[levelId] = starsEarned;
    }

    const prevBest = this.bestTimes[levelId];
    if (prevBest === undefined || timeSeconds < prevBest) {
      this.bestTimes[levelId] = timeSeconds;
    }

    if (levelId >= this.unlockedLevel && levelId < 10) {
      this.unlockedLevel = levelId + 1;
    }

    this.saveProgress();
    this.renderLevelGrid();

    // Populate win card
    this.winShardsText.textContent = `${starsEarned} / 3 Celestial Shards`;
    this.winTime.textContent = this.formatTime(timeSeconds);
    this.winBestTime.textContent = this.formatTime(this.bestTimes[levelId] || timeSeconds);

    // Star animation slots
    this.winStars.forEach((starEl, index) => {
      starEl.classList.remove('earned');
      if (index < starsEarned) {
        setTimeout(() => {
          starEl.classList.add('earned');
          if (window.audio) window.audio.playShardPickup(index);
        }, (index + 1) * 280);
      }
    });

    // Check if Last Level
    if (isLastLevel) {
      this.btnWinNext.textContent = "GRAND FINALE 👑";
      this.btnWinNext.onclick = () => {
        this.showGrandFinale();
      };
    } else {
      this.btnWinNext.textContent = "NEXT LEVEL ➔";
      this.btnWinNext.onclick = () => {
        if (window.audio) window.audio.playButtonClick();
        this.hideAllScreens();
        if (window.game) window.game.loadLevel(levelId + 1);
      };
    }

    this.showScreen('win');
    if (window.audio) window.audio.playLevelWin();
  }

  showGrandFinale() {
    let totalStars = 0;
    let totalTime = 0;

    for (let id = 1; id <= 10; id++) {
      totalStars += (this.starsMap[id] || 0);
      totalTime += (this.bestTimes[id] || 45);
    }

    document.getElementById('final-stars').textContent = `${totalStars} / 30`;
    document.getElementById('final-time').textContent = this.formatTime(totalTime);

    this.showScreen('gameComplete');
    if (window.audio) window.audio.playLevelWin();
  }

  // ==========================================================================
  // SETTINGS DOM SYNCHRONIZATION
  // ==========================================================================

  applySettingsToDOM() {
    if (window.audio) {
      this.sliderMaster.value = Math.round(window.audio.masterVolume * 100);
      this.labelMaster.textContent = `${this.sliderMaster.value}%`;

      this.sliderMusic.value = Math.round(window.audio.musicVolume * 100);
      this.labelMusic.textContent = `${this.sliderMusic.value}%`;

      this.sliderSfx.value = Math.round(window.audio.sfxVolume * 100);
      this.labelSfx.textContent = `${this.sliderSfx.value}%`;

      this.updateMuteIcon(window.audio.isMuted);
    }

    this.toggleGuides.checked = this.settings.shadowGuides;
    this.toggleShake.checked = this.settings.screenShake;
    this.toggleTouch.checked = this.settings.touchControls;

    if (window.lighting) {
      window.lighting.showGuideLines = this.settings.shadowGuides;
    }
  }

  // ==========================================================================
  // EVENT LISTENERS
  // ==========================================================================

  initEventListeners() {
    // 1. Title Menu Buttons
    document.getElementById('btn-play').addEventListener('click', () => {
      if (window.audio) {
        window.audio.initContext();
        window.audio.playButtonClick();
      }
      this.hideAllScreens();
      if (window.game) {
        window.game.loadLevel(this.unlockedLevel);
      }
    });

    document.getElementById('btn-level-select').addEventListener('click', () => {
      if (window.audio) { window.audio.initContext(); window.audio.playButtonClick(); }
      this.renderLevelGrid();
      this.showScreen('levels');
    });

    document.getElementById('btn-how-to-play').addEventListener('click', () => {
      if (window.audio) { window.audio.initContext(); window.audio.playButtonClick(); }
      this.showScreen('howto');
    });

    document.getElementById('btn-settings').addEventListener('click', () => {
      if (window.audio) { window.audio.initContext(); window.audio.playButtonClick(); }
      this.applySettingsToDOM();
      this.showScreen('settings');
    });

    document.getElementById('btn-credits').addEventListener('click', () => {
      if (window.audio) { window.audio.initContext(); window.audio.playButtonClick(); }
      this.showScreen('credits');
    });

    // 2. Modal Close / Back Buttons
    document.getElementById('btn-close-levels').addEventListener('click', () => this.showScreen('menu'));
    document.getElementById('btn-back-levels').addEventListener('click', () => this.showScreen('menu'));

    document.getElementById('btn-close-howto').addEventListener('click', () => this.showScreen('menu'));
    document.getElementById('btn-back-howto').addEventListener('click', () => {
      if (window.audio) window.audio.initContext();
      this.hideAllScreens();
      if (window.game) window.game.loadLevel(this.unlockedLevel);
    });

    document.getElementById('btn-close-credits').addEventListener('click', () => this.showScreen('menu'));
    document.getElementById('btn-back-credits').addEventListener('click', () => this.showScreen('menu'));

    document.getElementById('btn-close-settings').addEventListener('click', () => {
      if (this.prevScreen) this.showScreen(this.prevScreen);
      else this.showScreen('menu');
    });
    document.getElementById('btn-save-settings').addEventListener('click', () => {
      if (this.prevScreen) this.showScreen(this.prevScreen);
      else this.showScreen('menu');
    });

    // 3. Settings Form Inputs
    this.sliderMaster.addEventListener('input', (e) => {
      const val = parseFloat(e.target.value) / 100;
      this.labelMaster.textContent = `${e.target.value}%`;
      if (window.audio) window.audio.setMasterVolume(val);
    });

    this.sliderMusic.addEventListener('input', (e) => {
      const val = parseFloat(e.target.value) / 100;
      this.labelMusic.textContent = `${e.target.value}%`;
      if (window.audio) window.audio.setMusicVolume(val);
    });

    this.sliderSfx.addEventListener('input', (e) => {
      const val = parseFloat(e.target.value) / 100;
      this.labelSfx.textContent = `${e.target.value}%`;
      if (window.audio) window.audio.setSfxVolume(val);
    });

    this.toggleGuides.addEventListener('change', (e) => {
      this.settings.shadowGuides = e.target.checked;
      if (window.lighting) window.lighting.showGuideLines = this.settings.shadowGuides;
      this.saveProgress();
    });

    this.toggleShake.addEventListener('change', (e) => {
      this.settings.screenShake = e.target.checked;
      this.saveProgress();
    });

    this.toggleTouch.addEventListener('change', (e) => {
      this.settings.touchControls = e.target.checked;
      if (this.settings.touchControls && this.activeScreen === null) {
        this.touchLayer.classList.remove('hidden');
      } else {
        this.touchLayer.classList.add('hidden');
      }
      this.saveProgress();
    });

    document.getElementById('btn-reset-progress').addEventListener('click', () => this.resetProgress());

    // 4. In-Game HUD Quick Buttons
    this.hudBtnMute.addEventListener('click', () => {
      if (window.audio) {
        const muted = window.audio.toggleMute();
        this.updateMuteIcon(muted);
      }
    });

    this.hudBtnRestart.addEventListener('click', () => {
      if (window.game) window.game.restartCurrentLevel();
    });

    this.hudBtnPause.addEventListener('click', () => {
      if (window.game) window.game.togglePause();
    });

    // 5. Pause Screen Buttons
    document.getElementById('btn-resume').addEventListener('click', () => {
      if (window.game) window.game.togglePause();
    });

    document.getElementById('btn-pause-restart').addEventListener('click', () => {
      this.hideAllScreens();
      if (window.game) {
        window.game.isPaused = false;
        window.game.restartCurrentLevel();
      }
    });

    document.getElementById('btn-pause-levels').addEventListener('click', () => {
      this.renderLevelGrid();
      this.showScreen('levels');
    });

    document.getElementById('btn-pause-settings').addEventListener('click', () => {
      this.prevScreen = 'pause';
      this.applySettingsToDOM();
      this.showScreen('settings');
    });

    document.getElementById('btn-pause-quit').addEventListener('click', () => {
      if (window.game) window.game.isPaused = false;
      this.showScreen('menu');
    });

    // 6. Win Modal Buttons
    document.getElementById('btn-win-replay').addEventListener('click', () => {
      this.hideAllScreens();
      if (window.game) window.game.restartCurrentLevel();
    });

    document.getElementById('btn-win-levels').addEventListener('click', () => {
      this.renderLevelGrid();
      this.showScreen('levels');
    });

    document.getElementById('btn-finale-menu').addEventListener('click', () => {
      this.showScreen('menu');
    });

    // 7. Touch D-Pad Input Handling
    const touchLeft = document.getElementById('touch-left');
    const touchRight = document.getElementById('touch-right');
    const touchJump = document.getElementById('touch-jump');

    const bindTouch = (btn, onPress, onRelease) => {
      btn.addEventListener('touchstart', (e) => { e.preventDefault(); onPress(); });
      btn.addEventListener('touchend', (e) => { e.preventDefault(); onRelease(); });
      btn.addEventListener('mousedown', (e) => { e.preventDefault(); onPress(); });
      btn.addEventListener('mouseup', (e) => { e.preventDefault(); onRelease(); });
    };

    bindTouch(touchLeft,
      () => { if (window.game) window.game.input.left = true; },
      () => { if (window.game) window.game.input.left = false; }
    );

    bindTouch(touchRight,
      () => { if (window.game) window.game.input.right = true; },
      () => { if (window.game) window.game.input.right = false; }
    );

    bindTouch(touchJump,
      () => {
        if (window.game) {
          window.game.input.jump = true;
          window.game.input.jumpPressed = true;
        }
      },
      () => {
        if (window.game) {
          window.game.input.jump = false;
          window.game.input.jumpReleased = true;
        }
      }
    );
  }
}

// Global UI Singleton
window.ui = new UIManager();
