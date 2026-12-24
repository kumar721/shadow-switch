/**
 * SHADOW SWITCH — Lighting & Atmospheric Visuals Engine
 * Manages the Lumina light orb, dynamic shadow polygon rendering,
 * walkable shadow edge neon highlights, and atmospheric particle systems.
 */

class LightingEngine {
  constructor() {
    // Light Orb State
    this.x = 200;
    this.y = 200;
    this.targetX = 200;
    this.targetY = 200;
    this.radius = 320;
    this.baseRadius = 320;
    this.orbRadius = 14;

    // Movement & Dragging
    this.isDragging = false;
    this.dragOffsetX = 0;
    this.dragOffsetY = 0;
    this.lerpSpeed = 0.18; // Smooth cinematic following
    this.keyboardSpeed = 380; // px/sec when using I/J/K/L

    // Boundary constraints for current level
    this.bounds = { minX: 40, maxX: 1240, minY: 40, maxY: 680 };

    // Visual animations
    this.pulsePhase = 0;
    this.edgePulseOffset = 0;
    this.showGuideLines = true;

    // Particle Systems
    this.lightParticles = [];
    this.shadowParticles = [];
    this.sparkBurstParticles = [];

    // Sound hum throttle
    this.lastHumTime = 0;
  }

  reset(startX = 200, startY = 200, bounds = null) {
    this.x = startX;
    this.y = startY;
    this.targetX = startX;
    this.targetY = startY;
    this.isDragging = false;
    if (bounds) {
      this.bounds = { ...bounds };
    } else {
      this.bounds = { minX: 40, maxX: 1240, minY: 40, maxY: 680 };
    }
    this.lightParticles = [];
    this.shadowParticles = [];
    this.sparkBurstParticles = [];
  }

  /**
   * Set target position with clamping
   */
  setTarget(x, y) {
    const prevTargetX = this.targetX;
    const prevTargetY = this.targetY;

    this.targetX = Physics.clamp(x, this.bounds.minX, this.bounds.maxX);
    this.targetY = Physics.clamp(y, this.bounds.minY, this.bounds.maxY);

    // Audio feedback on significant motion
    const movedDist = Physics.dist(prevTargetX, prevTargetY, this.targetX, this.targetY);
    const now = performance.now();
    if (movedDist > 12 && now - this.lastHumTime > 280) {
      if (window.audio) window.audio.playFootstep(); // Subtle acoustic resonance
      this.lastHumTime = now;
    }
  }

  /**
   * Keyboard nudge via I/J/K/L or keys
   */
  handleKeyboardMove(keys, dt) {
    let dx = 0;
    let dy = 0;

    if (keys['KeyI'] || keys['Numpad8']) dy -= 1;
    if (keys['KeyK'] || keys['Numpad2']) dy += 1;
    if (keys['KeyJ'] || keys['Numpad4']) dx -= 1;
    if (keys['KeyL'] || keys['Numpad6']) dx += 1;

    if (dx !== 0 || dy !== 0) {
      const len = Math.sqrt(dx * dx + dy * dy);
      const moveAmount = this.keyboardSpeed * dt;
      this.setTarget(
        this.targetX + (dx / len) * moveAmount,
        this.targetY + (dy / len) * moveAmount
      );
    }
  }

  /**
   * Update light position, particle systems, and pulse oscillations
   */
  update(dt, walkableEdges = []) {
    // Smooth lerp to target
    this.x = Physics.lerp(this.x, this.targetX, this.lerpSpeed);
    this.y = Physics.lerp(this.y, this.targetY, this.lerpSpeed);

    // Subtle breathing pulse on light orb
    this.pulsePhase += dt * 3.5;
    this.radius = this.baseRadius + Math.sin(this.pulsePhase) * 14;

    // Moving edge dashes animation
    this.edgePulseOffset = (this.edgePulseOffset + dt * 60) % 24;

    // 1. Update Light Orb Motes (Warm gold & white starlight)
    if (Math.random() < 0.4) {
      const angle = Math.random() * Math.PI * 2;
      const spawnDist = 12 + Math.random() * 24;
      this.lightParticles.push({
        x: this.x + Math.cos(angle) * spawnDist,
        y: this.y + Math.sin(angle) * spawnDist,
        vx: -Math.sin(angle) * (15 + Math.random() * 25),
        vy: Math.cos(angle) * (15 + Math.random() * 25),
        life: 1.0,
        decay: 0.8 + Math.random() * 0.6,
        size: 1.5 + Math.random() * 2.0,
        color: Math.random() > 0.3 ? '#ffbe3b' : '#ffffff'
      });
    }

    for (let i = this.lightParticles.length - 1; i >= 0; i--) {
      const p = this.lightParticles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= p.decay * dt;
      if (p.life <= 0) this.lightParticles.splice(i, 1);
    }

    // 2. Update Shadow Sparkle Motes (Violet & cyan twilight dust on walkable edges)
    if (walkableEdges.length > 0 && Math.random() < 0.5) {
      const edge = walkableEdges[Math.floor(Math.random() * walkableEdges.length)];
      const t = Math.random();
      const spawnX = Physics.lerp(edge.p1.x, edge.p2.x, t);
      const spawnY = Physics.lerp(edge.p1.y, edge.p2.y, t);

      this.shadowParticles.push({
        x: spawnX,
        y: spawnY,
        vx: (Math.random() - 0.5) * 12,
        vy: -15 - Math.random() * 20, // Gentle upward drift
        life: 1.0,
        decay: 0.9 + Math.random() * 0.5,
        size: 1.5 + Math.random() * 2.2,
        color: Math.random() > 0.4 ? '#c77dff' : '#00f0ff'
      });
    }

    for (let i = this.shadowParticles.length - 1; i >= 0; i--) {
      const p = this.shadowParticles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= p.decay * dt;
      if (p.life <= 0) this.shadowParticles.splice(i, 1);
    }

    // 3. Update Spark Bursts (from switches, shards, or collectibles)
    for (let i = this.sparkBurstParticles.length - 1; i >= 0; i--) {
      const p = this.sparkBurstParticles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= p.decay * dt;
      if (p.life <= 0) this.sparkBurstParticles.splice(i, 1);
    }
  }

  /**
   * Spawn a burst of sparkling particles (for switch hit or shard collection)
   */
  spawnBurst(x, y, color = '#ffbe3b', count = 16) {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const speed = 40 + Math.random() * 90;
      this.sparkBurstParticles.push({
        x: x,
        y: y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 1.0,
        decay: 1.2 + Math.random() * 0.8,
        size: 2.0 + Math.random() * 2.5,
        color: color
      });
    }
  }

  // ==========================================================================
  // RENDERING
  // ==========================================================================

  /**
   * Render shadow volumes (twilight polygons)
   */
  renderShadowPolygons(ctx, shadowPolygons) {
    if (!shadowPolygons || shadowPolygons.length === 0) return;

    ctx.save();
    shadowPolygons.forEach(poly => {
      if (!poly || poly.length < 3) return;

      // Fill shadow volume with deep celestial twilight gradient
      const grad = ctx.createLinearGradient(this.x, this.y, poly[1].x, poly[1].y);
      grad.addColorStop(0, 'rgba(28, 16, 54, 0.82)');
      grad.addColorStop(1, 'rgba(12, 10, 28, 0.92)');

      ctx.beginPath();
      ctx.moveTo(poly[0].x, poly[0].y);
      for (let i = 1; i < poly.length; i++) {
        ctx.lineTo(poly[i].x, poly[i].y);
      }
      ctx.closePath();
      ctx.fillStyle = grad;
      ctx.fill();

      // Subtle atmospheric shadow boundary stroke
      ctx.strokeStyle = 'rgba(157, 78, 221, 0.25)';
      ctx.lineWidth = 1;
      ctx.stroke();
    });
    ctx.restore();
  }

  /**
   * Render walkable shadow platform edges:
   * Glows bright neon violet/cyan with traveling energy dashes so the player
   * clearly sees the solid bridge!
   */
  renderWalkableEdges(ctx, walkableEdges) {
    if (!walkableEdges || walkableEdges.length === 0) return;

    ctx.save();
    walkableEdges.forEach(edge => {
      const p1 = edge.p1;
      const p2 = edge.p2;

      // 1. Soft Outer Neon Glow
      ctx.save();
      ctx.strokeStyle = 'rgba(199, 125, 255, 0.4)';
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
      ctx.restore();

      // 2. Solid Inner Cyber Core Line
      ctx.save();
      ctx.strokeStyle = '#c77dff';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
      ctx.restore();

      // 3. Animated Traveling Energy Dashes
      ctx.save();
      ctx.strokeStyle = '#00f0ff';
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';
      ctx.setLineDash([8, 16]);
      ctx.lineDashOffset = -this.edgePulseOffset;
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
      ctx.restore();

      // End Anchor Glyphs (Glowing nodes at endpoints)
      [p1, p2].forEach(p => {
        ctx.beginPath();
        ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
        ctx.fillStyle = '#00f0ff';
        ctx.fill();
      });
    });
    ctx.restore();
  }

  /**
   * Render Ambient Darkness & Vignette Mask:
   * Dimming the screen and cutting out the light source radius
   */
  renderLightingMask(ctx, canvasWidth, canvasHeight) {
    ctx.save();

    // Dark ambient overlay with light hole
    const lightGradient = ctx.createRadialGradient(
      this.x, this.y, 10,
      this.x, this.y, this.radius
    );
    lightGradient.addColorStop(0, 'rgba(0, 0, 0, 0)');
    lightGradient.addColorStop(0.4, 'rgba(4, 5, 14, 0.15)');
    lightGradient.addColorStop(0.75, 'rgba(4, 5, 14, 0.45)');
    lightGradient.addColorStop(1, 'rgba(4, 5, 14, 0.7)');

    ctx.fillStyle = lightGradient;
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);

    ctx.restore();
  }

  /**
   * Render the Lumina Light Orb, aura halo, and orbiting starlight motes
   */
  renderLuminaOrb(ctx) {
    ctx.save();

    // 1. Wide ethereal radial aura
    const auraGrad = ctx.createRadialGradient(
      this.x, this.y, 4,
      this.x, this.y, 50
    );
    auraGrad.addColorStop(0, 'rgba(255, 220, 100, 0.4)');
    auraGrad.addColorStop(0.4, 'rgba(255, 190, 59, 0.2)');
    auraGrad.addColorStop(1, 'rgba(255, 190, 59, 0)');

    ctx.beginPath();
    ctx.arc(this.x, this.y, 50, 0, Math.PI * 2);
    ctx.fillStyle = auraGrad;
    ctx.fill();

    // 2. Middle radiant glow
    const midGrad = ctx.createRadialGradient(
      this.x, this.y, 0,
      this.x, this.y, 18
    );
    midGrad.addColorStop(0, '#ffffff');
    midGrad.addColorStop(0.5, '#ffe066');
    midGrad.addColorStop(1, '#ff9900');

    ctx.beginPath();
    ctx.arc(this.x, this.y, 16, 0, Math.PI * 2);
    ctx.fillStyle = midGrad;
    ctx.shadowColor = '#ffbe3b';
    ctx.shadowBlur = 18;
    ctx.fill();

    // 3. Pure brilliant white core
    ctx.beginPath();
    ctx.arc(this.x, this.y, 6, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();

    // 4. Dragging Ring Indicator (when hovered or dragging)
    if (this.isDragging) {
      ctx.beginPath();
      ctx.arc(this.x, this.y, 24, 0, Math.PI * 2);
      ctx.strokeStyle = '#00f0ff';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      ctx.stroke();
    }

    ctx.restore();

    // 5. Render Light Motes
    ctx.save();
    this.lightParticles.forEach(p => {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fillStyle = p.color;
      ctx.globalAlpha = p.life;
      ctx.fill();
    });
    ctx.restore();

    // 6. Render Shadow Sparkles
    ctx.save();
    this.shadowParticles.forEach(p => {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fillStyle = p.color;
      ctx.globalAlpha = p.life;
      ctx.fill();
    });
    ctx.restore();

    // 7. Render Spark Bursts
    ctx.save();
    this.sparkBurstParticles.forEach(p => {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fillStyle = p.color;
      ctx.globalAlpha = p.life;
      ctx.fill();
    });
    ctx.restore();
  }
}

// Global Lighting Singleton
window.lighting = new LightingEngine();
