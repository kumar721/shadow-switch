/**
 * SHADOW SWITCH — Main Game Engine & Orchestrator
 * High-DPI canvas scaling, delta-time game loop, input handling,
 * level lifecycle, and audio-visual rendering.
 */

class ShadowSwitchGame {
  constructor() {
    this.canvas = document.getElementById('game-canvas');
    this.ctx = this.canvas.getContext('2d');

    // Logical Coordinate Dimensions (Fixed 16:9 Canvas Space)
    this.width = 1280;
    this.height = 720;
    this.dpr = window.devicePixelRatio || 1;

    // Viewport Scaling Transform Cache
    this.scale = 1;
    this.offsetX = 0;
    this.offsetY = 0;

    // Game Loop & Timing
    this.lastTime = performance.now();
    this.dt = 0;
    this.isPaused = false;
    this.isPlaying = false;
    this.levelTimer = 0;

    // Current Level Runtime State
    this.currentLevelIndex = 1;
    this.level = null;
    this.activeShadowPolygons = [];
    this.activeWalkableEdges = [];

    // Screen Shake
    this.shakeIntensity = 0;
    this.shakeDuration = 0;

    // Input States
    this.input = {
      left: false,
      right: false,
      jump: false,
      jumpPressed: false,
      jumpReleased: false
    };
    this.keysDown = {};

    // Mouse & Touch Tracking
    this.mouse = { x: 0, y: 0, isDown: false };

    // Initialize Canvas & Events
    this.resizeCanvas();
    this.initEventListeners();

    // Start Animation Loop
    requestAnimationFrame((t) => this.gameLoop(t));
  }

  // ==========================================================================
  // CANVAS SIZING & COORDINATE TRANSFORMATION
  // ==========================================================================

  resizeCanvas() {
    const windowWidth = window.innerWidth;
    const windowHeight = window.innerHeight;

    // Maintain 16:9 Aspect Ratio
    const targetAspect = this.width / this.height;
    let renderWidth = windowWidth;
    let renderHeight = windowWidth / targetAspect;

    if (renderHeight > windowHeight) {
      renderHeight = windowHeight;
      renderWidth = windowHeight * targetAspect;
    }

    // High-DPI Canvas Buffer
    this.dpr = window.devicePixelRatio || 1;
    this.canvas.width = this.width * this.dpr;
    this.canvas.height = this.height * this.dpr;

    // Display CSS Size
    this.canvas.style.width = `${renderWidth}px`;
    this.canvas.style.height = `${renderHeight}px`;

    // Calculate scale factor & offsets
    this.scale = renderWidth / this.width;
    const rect = this.canvas.getBoundingClientRect();
    this.offsetX = rect.left;
    this.offsetY = rect.top;
  }

  /**
   * Convert client viewport coordinates (e.g. mouse/touch) to logical canvas (1280x720)
   */
  clientToCanvasCoords(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const scaleX = this.width / rect.width;
    const scaleY = this.height / rect.height;

    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY
    };
  }

  // ==========================================================================
  // LEVEL LIFECYCLE
  // ==========================================================================

  loadLevel(levelIndex) {
    const levels = window.LEVELS_DATA || [];
    const idx = Math.max(1, Math.min(levelIndex, levels.length));
    this.currentLevelIndex = idx;

    // Deep clone level template
    const template = levels[idx - 1];
    this.level = JSON.parse(JSON.stringify(template));

    // Reset Player
    window.player.reset(this.level.playerStart.x, this.level.playerStart.y);

    // Reset Lighting & bounds
    window.lighting.reset(
      this.level.lightStart.x,
      this.level.lightStart.y,
      this.level.lightBounds
    );

    // Reset Timer & State
    this.levelTimer = 0;
    this.isPaused = false;
    this.isPlaying = true;

    // Refresh HUD
    window.ui.updateHUD(this.level, this.levelTimer, 0);

    // Initial audio context unlock
    if (window.audio) window.audio.initContext();
  }

  restartCurrentLevel() {
    this.loadLevel(this.currentLevelIndex);
  }

  togglePause() {
    if (!this.isPlaying) return;
    this.isPaused = !this.isPaused;

    if (this.isPaused) {
      window.ui.showScreen('pause');
    } else {
      window.ui.hideAllScreens();
    }
  }

  triggerScreenShake(intensity = 8, duration = 0.25) {
    if (!window.ui.settings.screenShake) return;
    this.shakeIntensity = intensity;
    this.shakeDuration = duration;
  }

  // ==========================================================================
  // INPUT HANDLING
  // ==========================================================================

  initEventListeners() {
    // Window Resize
    window.addEventListener('resize', () => this.resizeCanvas());

    // Keyboard Down
    window.addEventListener('keydown', (e) => {
      this.keysDown[e.code] = true;

      // Audio unlock on user input
      if (window.audio) window.audio.initContext();

      // Gameplay controls
      if (e.code === 'KeyA' || e.code === 'ArrowLeft') {
        this.input.left = true;
      }
      if (e.code === 'KeyD' || e.code === 'ArrowRight') {
        this.input.right = true;
      }
      if (e.code === 'Space' || e.code === 'KeyW' || e.code === 'ArrowUp') {
        if (!this.input.jump) {
          this.input.jumpPressed = true;
        }
        this.input.jump = true;
      }

      // Quick hotkeys
      if (e.code === 'KeyR') {
        this.restartCurrentLevel();
      }
      if (e.code === 'Escape' || e.code === 'KeyP') {
        this.togglePause();
      }
      if (e.code === 'KeyM') {
        if (window.audio) {
          const muted = window.audio.toggleMute();
          window.ui.updateMuteIcon(muted);
        }
      }
    });

    // Keyboard Up
    window.addEventListener('keyup', (e) => {
      this.keysDown[e.code] = false;

      if (e.code === 'KeyA' || e.code === 'ArrowLeft') {
        this.input.left = false;
      }
      if (e.code === 'KeyD' || e.code === 'ArrowRight') {
        this.input.right = false;
      }
      if (e.code === 'Space' || e.code === 'KeyW' || e.code === 'ArrowUp') {
        this.input.jump = false;
        this.input.jumpReleased = true;
      }
    });

    // Mouse Interaction for Light Orb Dragging
    this.canvas.addEventListener('mousedown', (e) => {
      if (window.audio) window.audio.initContext();
      const coords = this.clientToCanvasCoords(e.clientX, e.clientY);
      this.mouse.x = coords.x;
      this.mouse.y = coords.y;
      this.mouse.isDown = true;

      // Check proximity to light orb (allow generous click radius ~55px)
      const distToLight = Physics.dist(coords.x, coords.y, window.lighting.x, window.lighting.y);
      if (distToLight < 65) {
        window.lighting.isDragging = true;
      } else {
        // Direct click-to-move light
        window.lighting.isDragging = true;
        window.lighting.setTarget(coords.x, coords.y);
      }
    });

    window.addEventListener('mousemove', (e) => {
      const coords = this.clientToCanvasCoords(e.clientX, e.clientY);
      this.mouse.x = coords.x;
      this.mouse.y = coords.y;

      if (window.lighting.isDragging) {
        window.lighting.setTarget(coords.x, coords.y);
      }
    });

    window.addEventListener('mouseup', () => {
      this.mouse.isDown = false;
      window.lighting.isDragging = false;
    });

    // Touch Support for Light Dragging
    this.canvas.addEventListener('touchstart', (e) => {
      if (window.audio) window.audio.initContext();
      if (e.touches.length > 0) {
        const touch = e.touches[0];
        const coords = this.clientToCanvasCoords(touch.clientX, touch.clientY);
        window.lighting.isDragging = true;
        window.lighting.setTarget(coords.x, coords.y);
      }
    }, { passive: false });

    this.canvas.addEventListener('touchmove', (e) => {
      if (window.lighting.isDragging && e.touches.length > 0) {
        e.preventDefault();
        const touch = e.touches[0];
        const coords = this.clientToCanvasCoords(touch.clientX, touch.clientY);
        window.lighting.setTarget(coords.x, coords.y);
      }
    }, { passive: false });

    this.canvas.addEventListener('touchend', () => {
      window.lighting.isDragging = false;
    });
  }

  // ==========================================================================
  // GAME LOOP (Update & Render)
  // ==========================================================================

  gameLoop(currentTime) {
    // Delta time calculation with cap to prevent simulation explosion
    this.dt = Math.min(0.05, (currentTime - this.lastTime) / 1000);
    this.lastTime = currentTime;

    if (this.isPlaying && !this.isPaused) {
      this.update(this.dt);
    }

    this.render();

    // Reset single-frame input impulses
    this.input.jumpPressed = false;
    this.input.jumpReleased = false;

    requestAnimationFrame((t) => this.gameLoop(t));
  }

  // ==========================================================================
  // UPDATE LOGIC
  // ==========================================================================

  update(dt) {
    if (!this.level) return;

    this.levelTimer += dt;

    // 1. Keyboard Light Nudge
    window.lighting.handleKeyboardMove(this.keysDown, dt);

    // 2. Update Moving Monoliths / Casters
    this.level.casters.forEach(caster => {
      if (caster.patrol) {
        caster.x += caster.patrol.speed * caster.patrol.currentDir * dt;
        if (caster.x <= caster.patrol.minX) {
          caster.x = caster.patrol.minX;
          caster.patrol.currentDir = 1;
        } else if (caster.x >= caster.patrol.maxX) {
          caster.x = caster.patrol.maxX;
          caster.patrol.currentDir = -1;
        }
      }
    });

    // 3. Compute Dynamic 2D Shadows from All Casters
    this.activeShadowPolygons = [];
    this.activeWalkableEdges = [];

    const lightPos = { x: window.lighting.x, y: window.lighting.y };
    this.level.casters.forEach(caster => {
      const shadowData = Physics.computeShadow(
        lightPos,
        caster,
        this.level.platforms,
        this.width,
        this.height
      );

      if (shadowData.polygon && shadowData.polygon.length > 0) {
        this.activeShadowPolygons.push(shadowData.polygon);
      }
      if (shadowData.walkableEdges && shadowData.walkableEdges.length > 0) {
        this.activeWalkableEdges.push(...shadowData.walkableEdges);
      }
    });

    // 4. Update Switches State
    // Track door activations
    const doorActivations = {};

    this.level.switches.forEach(sw => {
      const swCenter = { x: sw.x + sw.w * 0.5, y: sw.y + sw.h * 0.5 };
      let nowActive = false;

      if (sw.type === 'shadow') {
        // Activated when enveloped inside ANY shadow polygon!
        for (let i = 0; i < this.activeShadowPolygons.length; i++) {
          if (Physics.pointInPolygon(swCenter.x, swCenter.y, this.activeShadowPolygons[i])) {
            nowActive = true;
            break;
          }
        }
      } else if (sw.type === 'light') {
        // Activated when direct line of sight from light to switch is clear
        let isOccluded = false;
        const rayDir = { x: swCenter.x - lightPos.x, y: swCenter.y - lightPos.y };
        const rayLen = Math.sqrt(rayDir.x * rayDir.x + rayDir.y * rayDir.y) || 1;
        const normDir = { x: rayDir.x / rayLen, y: rayDir.y / rayLen };

        // Test occlusion against all casters
        for (let i = 0; i < this.level.casters.length; i++) {
          const caster = this.level.casters[i];
          if (Physics.rayIntersectsBox(lightPos, normDir, caster)) {
            const distToCaster = Physics.dist(lightPos.x, lightPos.y, caster.x + caster.w * 0.5, caster.y + caster.h * 0.5);
            if (distToCaster < rayLen) {
              isOccluded = true;
              break;
            }
          }
        }
        nowActive = !isOccluded;
      }

      // State transition audio and juice
      if (!sw.active && nowActive) {
        if (window.audio) window.audio.playSwitch(sw.type === 'shadow');
        window.lighting.spawnBurst(swCenter.x, swCenter.y, sw.type === 'shadow' ? '#c77dff' : '#ffbe3b', 12);
        this.triggerScreenShake(4, 0.15);
      }
      sw.active = nowActive;

      // Track target door
      if (sw.targetDoor) {
        if (!doorActivations[sw.targetDoor]) doorActivations[sw.targetDoor] = [];
        doorActivations[sw.targetDoor].push(sw);
      }
    });

    // 5. Update Doors
    this.level.doors.forEach(door => {
      if (door.isLockedByKey) {
        // Key-locked door opens on player proximity if key collected
        if (window.player.hasKey) {
          const distToDoor = Physics.dist(
            window.player.x + window.player.w * 0.5,
            window.player.y + window.player.h * 0.5,
            door.x + door.w * 0.5,
            door.y + door.h * 0.5
          );
          if (distToDoor < 65 && !door.open) {
            door.open = true;
            if (window.audio) window.audio.playDoorOpen();
            window.lighting.spawnBurst(door.x + door.w * 0.5, door.y + door.h * 0.5, '#ffd166', 20);
          }
        }
      } else {
        // Switch-controlled door
        const switches = doorActivations[door.id] || [];
        if (door.requiresAll) {
          door.open = door.requiresAll.every(swId => {
            const sw = this.level.switches.find(s => s.id === swId);
            return sw && sw.active;
          });
        } else {
          door.open = switches.some(s => s.active);
        }
      }
    });

    // 6. Assemble Solid Collision Boxes for Player
    // Platforms + Casters + Closed Doors
    const solidBoxes = [...this.level.platforms];

    this.level.casters.forEach(c => {
      solidBoxes.push({ x: c.x, y: c.y, w: c.w, h: c.h });
    });

    this.level.doors.forEach(d => {
      if (!d.open) {
        solidBoxes.push({ x: d.x, y: d.y, w: d.w, h: d.h });
      }
    });

    // 7. Update Player Physics
    window.player.update(
      dt,
      this.input,
      solidBoxes,
      this.activeWalkableEdges,
      this.width,
      this.height
    );

    // 8. Hazard Collisions
    if (!window.player.isDead) {
      const pBox = { x: window.player.x, y: window.player.y, w: window.player.w, h: window.player.h };

      // Spikes
      for (let i = 0; i < this.level.hazards.length; i++) {
        const haz = this.level.hazards[i];
        if (haz.type === 'spike') {
          if (Physics.checkAABB(pBox, haz)) {
            window.player.kill();
            this.triggerScreenShake(10, 0.3);
            break;
          }
        } else if (haz.type === 'laser') {
          // Check if laser beam intersects shadow polygon or caster
          haz.blocked = false;
          // Check if shadow blocks laser beam
          for (let p = 0; p < this.activeShadowPolygons.length; p++) {
            const poly = this.activeShadowPolygons[p];
            const p1 = { x: haz.x1, y: haz.y1 };
            const p2 = { x: haz.x2, y: haz.y2 };
            // Midpoint check
            const mid = { x: (p1.x + p2.x) * 0.5, y: (p1.y + p2.y) * 0.5 };
            if (Physics.pointInPolygon(mid.x, mid.y, poly)) {
              haz.blocked = true;
              break;
            }
          }

          if (!haz.blocked) {
            // Check if player intersects unblocked laser line segment
            const playerCenter = { x: window.player.x + window.player.w * 0.5, y: window.player.y + window.player.h * 0.5 };
            if (playerCenter.x >= haz.x1 && playerCenter.x <= haz.x2) {
              if (Math.abs(playerCenter.y - haz.y1) < 18) {
                window.player.kill();
                this.triggerScreenShake(12, 0.35);
                break;
              }
            }
          }
        }
      }
    }

    // 9. Key Pickups
    this.level.keys.forEach(k => {
      if (!k.collected) {
        if (Physics.checkAABB({ x: window.player.x, y: window.player.y, w: window.player.w, h: window.player.h }, k)) {
          k.collected = true;
          window.player.hasKey = true;
          if (window.audio) window.audio.playKeyPickup();
          window.lighting.spawnBurst(k.x + k.w * 0.5, k.y + k.h * 0.5, '#ffd166', 22);
        }
      }
    });

    // 10. Checkpoints
    this.level.checkpoints.forEach(cp => {
      if (!cp.active) {
        if (Physics.checkAABB({ x: window.player.x, y: window.player.y, w: window.player.w, h: window.player.h }, cp)) {
          cp.active = true;
          window.player.checkpoint = { x: cp.x, y: cp.y };
          if (window.audio) window.audio.playCheckpoint();
          window.lighting.spawnBurst(cp.x + cp.w * 0.5, cp.y + cp.h * 0.5, '#00f0ff', 16);
        }
      }
    });

    // 11. Celestial Shard Pickups (Collectibles)
    this.level.shards.forEach((shard, idx) => {
      if (!shard.collected) {
        if (Physics.checkAABB({ x: window.player.x, y: window.player.y, w: window.player.w, h: window.player.h }, shard)) {
          shard.collected = true;
          window.player.collectedShards.add(idx);
          if (window.audio) window.audio.playShardPickup(window.player.collectedShards.size - 1);
          window.lighting.spawnBurst(shard.x + shard.w * 0.5, shard.y + shard.h * 0.5, '#ffe066', 20);
        }
      }
    });

    // 12. Exit Portal Collision & Level Clear
    const exitPortal = this.level.exit;
    if (Physics.checkAABB({ x: window.player.x, y: window.player.y, w: window.player.w, h: window.player.h }, exitPortal)) {
      this.completeLevel();
    }

    // 13. Update Lighting & Particle Systems
    window.lighting.update(dt, this.activeWalkableEdges);

    // 14. Screen Shake Decay
    if (this.shakeDuration > 0) {
      this.shakeDuration -= dt;
      if (this.shakeDuration <= 0) this.shakeIntensity = 0;
    }

    // 15. Update HUD Info
    window.ui.updateHUD(this.level, this.levelTimer, window.player.collectedShards.size);
  }

  completeLevel() {
    this.isPlaying = false;
    const isLast = this.currentLevelIndex >= (window.LEVELS_DATA || []).length;
    window.ui.showLevelComplete(
      this.currentLevelIndex,
      this.levelTimer,
      window.player.collectedShards.size,
      isLast
    );
  }

  // ==========================================================================
  // RENDERING
  // ==========================================================================

  render() {
    const ctx = this.ctx;

    // Reset buffer transform
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    // Screen Shake Transform
    if (this.shakeIntensity > 0) {
      const offsetX = (Math.random() - 0.5) * this.shakeIntensity;
      const offsetY = (Math.random() - 0.5) * this.shakeIntensity;
      ctx.translate(offsetX, offsetY);
    }

    // 1. Draw Space Background & Grid
    ctx.fillStyle = '#070814';
    ctx.fillRect(0, 0, this.width, this.height);

    // Subtle atmospheric cosmic dust background
    ctx.save();
    ctx.strokeStyle = 'rgba(140, 160, 255, 0.03)';
    ctx.lineWidth = 1;
    const gridSize = 40;
    for (let x = 0; x < this.width; x += gridSize) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, this.height);
      ctx.stroke();
    }
    for (let y = 0; y < this.height; y += gridSize) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(this.width, y);
      ctx.stroke();
    }
    ctx.restore();

    if (!this.level) return;

    // 2. Draw Solid World Platforms
    this.level.platforms.forEach(p => {
      ctx.save();
      ctx.fillStyle = '#10132a';
      ctx.fillRect(p.x, p.y, p.w, p.h);

      // Top Edge Neon Trim
      ctx.strokeStyle = '#2b3370';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x + p.w, p.y);
      ctx.stroke();

      // Border outline
      ctx.strokeStyle = 'rgba(0, 240, 255, 0.15)';
      ctx.lineWidth = 1;
      ctx.strokeRect(p.x, p.y, p.w, p.h);
      ctx.restore();
    });

    // 3. Draw Caster Obsidian Monoliths
    this.level.casters.forEach(c => {
      ctx.save();
      // Obsidian body
      ctx.fillStyle = '#151733';
      ctx.fillRect(c.x, c.y, c.w, c.h);

      // Cyber rune border
      ctx.strokeStyle = '#00f0ff';
      ctx.lineWidth = 2;
      ctx.shadowColor = '#00f0ff';
      ctx.shadowBlur = 8;
      ctx.strokeRect(c.x, c.y, c.w, c.h);

      // Center rune eye glyph
      ctx.beginPath();
      ctx.arc(c.x + c.w * 0.5, c.y + c.h * 0.5, 8, 0, Math.PI * 2);
      ctx.fillStyle = '#00f0ff';
      ctx.fill();
      ctx.restore();
    });

    // 4. Draw Doors & Barriers
    this.level.doors.forEach(d => {
      ctx.save();
      if (d.open) {
        // Open door: ethereal translucent outline
        ctx.strokeStyle = d.color || '#c77dff';
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 6]);
        ctx.strokeRect(d.x, d.y, d.w, d.h);
      } else {
        // Closed door: glowing solid energy gate
        ctx.fillStyle = d.color || '#c77dff';
        ctx.shadowColor = d.color || '#c77dff';
        ctx.shadowBlur = 12;
        ctx.fillRect(d.x, d.y, d.w, d.h);

        // Core line
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(d.x + 6, d.y, d.w - 12, d.h);
      }
      ctx.restore();
    });

    // 5. Draw Puzzle Switches
    this.level.switches.forEach(sw => {
      ctx.save();
      const isShadow = sw.type === 'shadow';
      const mainColor = isShadow ? '#c77dff' : '#ffbe3b';

      ctx.fillStyle = sw.active ? mainColor : '#161938';
      ctx.strokeStyle = mainColor;
      ctx.lineWidth = 2;
      ctx.shadowColor = sw.active ? mainColor : 'transparent';
      ctx.shadowBlur = sw.active ? 14 : 0;

      ctx.fillRect(sw.x, sw.y, sw.w, sw.h);
      ctx.strokeRect(sw.x, sw.y, sw.w, sw.h);

      // Icon rune inside switch
      ctx.fillStyle = sw.active ? '#080914' : mainColor;
      ctx.font = '14px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(isShadow ? '✦' : '☼', sw.x + sw.w * 0.5, sw.y + sw.h * 0.5);
      ctx.restore();
    });

    // 6. Draw Hazards
    this.level.hazards.forEach(haz => {
      ctx.save();
      if (haz.type === 'spike') {
        // Spikes: triangular obsidian spikes with crimson tips
        const spikeWidth = 20;
        const count = Math.floor(haz.w / spikeWidth);
        for (let i = 0; i < count; i++) {
          const sx = haz.x + i * spikeWidth;
          const sy = haz.y + haz.h;

          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(sx + spikeWidth * 0.5, haz.y);
          ctx.lineTo(sx + spikeWidth, sy);
          ctx.closePath();

          ctx.fillStyle = '#220818';
          ctx.fill();

          ctx.strokeStyle = '#ff3366';
          ctx.lineWidth = 1.5;
          ctx.shadowColor = '#ff3366';
          ctx.shadowBlur = 6;
          ctx.stroke();
        }
      } else if (haz.type === 'laser') {
        if (!haz.blocked) {
          // Crimson lethal laser
          ctx.strokeStyle = '#ff3366';
          ctx.lineWidth = 3;
          ctx.shadowColor = '#ff3366';
          ctx.shadowBlur = 12;
          ctx.beginPath();
          ctx.moveTo(haz.x1, haz.y1);
          ctx.lineTo(haz.x2, haz.y2);
          ctx.stroke();

          // Core laser white beam
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }
      ctx.restore();
    });

    // 7. Draw Checkpoints
    this.level.checkpoints.forEach(cp => {
      ctx.save();
      const color = cp.active ? '#00f0ff' : '#475569';
      ctx.fillStyle = color;
      ctx.shadowColor = color;
      ctx.shadowBlur = cp.active ? 12 : 0;

      // Crystal pillar diamond shape
      ctx.beginPath();
      ctx.moveTo(cp.x + cp.w * 0.5, cp.y);
      ctx.lineTo(cp.x + cp.w, cp.y + cp.h * 0.5);
      ctx.lineTo(cp.x + cp.w * 0.5, cp.y + cp.h);
      ctx.lineTo(cp.x, cp.y + cp.h * 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    });

    // 8. Draw Collectible Celestial Shards
    this.level.shards.forEach(shard => {
      if (!shard.collected) {
        ctx.save();
        const spin = performance.now() * 0.003;
        const cx = shard.x + shard.w * 0.5;
        const cy = shard.y + shard.h * 0.5;

        ctx.translate(cx, cy);
        ctx.rotate(spin);

        ctx.fillStyle = '#ffe066';
        ctx.shadowColor = '#ffbe3b';
        ctx.shadowBlur = 14;

        ctx.beginPath();
        for (let i = 0; i < 4; i++) {
          ctx.rotate(Math.PI / 2);
          ctx.lineTo(shard.w * 0.5, 0);
          ctx.lineTo(shard.w * 0.15, shard.h * 0.15);
        }
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    });

    // 9. Draw Keys
    this.level.keys.forEach(k => {
      if (!k.collected) {
        ctx.save();
        const bob = Math.sin(performance.now() * 0.005) * 4;
        ctx.fillStyle = '#ffd166';
        ctx.shadowColor = '#ffd166';
        ctx.shadowBlur = 10;
        ctx.font = '22px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('🗝️', k.x + k.w * 0.5, k.y + k.h * 0.5 + bob);
        ctx.restore();
      }
    });

    // 10. Draw Exit Portal (Nexus Gate)
    const exit = this.level.exit;
    ctx.save();
    const portalTime = performance.now() * 0.002;
    const portalCenterX = exit.x + exit.w * 0.5;
    const portalCenterY = exit.y + exit.h * 0.5;

    // Swirling vortex ellipse
    ctx.translate(portalCenterX, portalCenterY);

    const portalGrad = ctx.createRadialGradient(0, 0, 4, 0, 0, exit.w * 0.6);
    portalGrad.addColorStop(0, '#ffffff');
    portalGrad.addColorStop(0.3, '#ffbe3b');
    portalGrad.addColorStop(0.7, '#c77dff');
    portalGrad.addColorStop(1, 'transparent');

    ctx.fillStyle = portalGrad;
    ctx.shadowColor = '#c77dff';
    ctx.shadowBlur = 20;

    ctx.beginPath();
    ctx.ellipse(0, 0, exit.w * 0.45, exit.h * 0.45, portalTime, 0, Math.PI * 2);
    ctx.fill();

    // Orbital ring
    ctx.strokeStyle = '#00f0ff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, exit.w * 0.55, exit.h * 0.25, -portalTime * 1.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // 11. Draw Shadow Polygons (Atmospheric twilight volumes)
    window.lighting.renderShadowPolygons(ctx, this.activeShadowPolygons);

    // 12. Draw Walkable Shadow Surfaces (Glowing cyber neon lines with traveling dashes)
    window.lighting.renderWalkableEdges(ctx, this.activeWalkableEdges);

    // 13. Draw Ambient Darkness & Light Mask
    window.lighting.renderLightingMask(ctx, this.width, this.height);

    // 14. Draw Player Entity (The Shade Weaver - fully visible with personal radiant aura)
    window.player.render(ctx);

    // 15. Draw Lumina Light Source Orb & Particles
    window.lighting.renderLuminaOrb(ctx);
  }
}

// Global Class & Listener
window.ShadowSwitchGame = ShadowSwitchGame;

// Instantiate and start game on DOM load
window.addEventListener('DOMContentLoaded', () => {
  window.game = new ShadowSwitchGame();
});
