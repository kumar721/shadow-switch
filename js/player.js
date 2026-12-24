/**
 * SHADOW SWITCH — Player Entity Controller
 * The Shade Weaver: hooded wanderer with physics-driven flowing cape,
 * squash-and-stretch animation, coyote time, and smooth platforming mechanics.
 */

class Player {
  constructor() {
    // Spatial dimensions
    this.w = 22;
    this.h = 36;
    this.x = 100;
    this.y = 500;
    this.vx = 0;
    this.vy = 0;

    // Movement Tuning (Delta-time based)
    this.moveSpeed = 240;      // max horizontal speed (px/sec)
    this.accel = 1600;         // acceleration (px/sec^2)
    this.friction = 1400;      // deceleration on ground (px/sec^2)
    this.airFriction = 400;    // deceleration in air
    this.gravity = 980;        // downward gravitational pull
    this.jumpForce = -420;     // initial jump impulse (px/sec)
    this.wallSlideSpeed = 90;  // max fall speed during wall slide

    // Platformer Grace Timers (Juice)
    this.coyoteTime = 0.14;    // seconds player can jump after leaving edge
    this.coyoteTimer = 0;
    this.jumpBuffer = 0.14;    // seconds jump press is remembered before landing
    this.jumpBufferTimer = 0;

    // State Flags
    this.isGrounded = false;
    this.groundType = 'solid'; // 'solid' or 'shadow'
    this.wasGrounded = false;
    this.isWallSliding = false;
    this.wallDir = 0;          // -1 (wall on left), 1 (wall on right)
    this.facing = 1;           // 1 = right, -1 = left
    this.isJumping = false;
    this.isDead = false;
    this.hasKey = false;
    this.collectedShards = new Set();

    // Checkpoint
    this.checkpoint = { x: 100, y: 500 };

    // Visual Animation States
    this.animTime = 0;
    this.squashX = 1.0;
    this.squashY = 1.0;
    this.eyeBlinkTimer = 0;
    this.isBlinking = false;

    // Physics Cape / Scarf trail segments
    this.capeSegments = [];
    for (let i = 0; i < 5; i++) {
      this.capeSegments.push({ x: this.x, y: this.y + 10 });
    }

    // Footstep Dust Particles
    this.dustParticles = [];
  }

  /**
   * Reset player state for level load or retry
   */
  reset(startX = 100, startY = 500) {
    this.x = startX;
    this.y = startY;
    this.checkpoint = { x: startX, y: startY };
    this.vx = 0;
    this.vy = 0;
    this.isGrounded = false;
    this.groundType = 'solid';
    this.wasGrounded = false;
    this.isWallSliding = false;
    this.wallDir = 0;
    this.facing = 1;
    this.isJumping = false;
    this.isDead = false;
    this.hasKey = false;
    this.collectedShards.clear();
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.squashX = 1.0;
    this.squashY = 1.0;
    this.dustParticles = [];

    // Reset cape trail
    this.capeSegments = [];
    for (let i = 0; i < 5; i++) {
      this.capeSegments.push({ x: this.x, y: this.y + 10 });
    }
  }

  /**
   * Respawn smoothly at last touched checkpoint
   */
  respawn() {
    this.x = this.checkpoint.x;
    this.y = this.checkpoint.y;
    this.vx = 0;
    this.vy = 0;
    this.isDead = false;
    this.isGrounded = true;

    // Re-initialize cape trail
    for (let i = 0; i < this.capeSegments.length; i++) {
      this.capeSegments[i].x = this.x;
      this.capeSegments[i].y = this.y + 10;
    }

    if (window.lighting) {
      window.lighting.spawnBurst(this.x + this.w * 0.5, this.y + this.h * 0.5, '#00f0ff', 20);
    }
  }

  /**
   * Trigger jump with juice squash
   */
  jump() {
    this.vy = this.jumpForce;
    this.isGrounded = false;
    this.isJumping = true;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;

    // Takeoff stretch
    this.squashX = 0.75;
    this.squashY = 1.35;

    // Spawn takeoff dust motes
    this.spawnDust(this.x + this.w * 0.5, this.y + this.h, 6);

    if (window.audio) window.audio.playJump();
  }

  /**
   * Wall jump kicking away from wall
   */
  wallJump() {
    this.vy = this.jumpForce * 0.95;
    this.vx = -this.wallDir * this.moveSpeed * 1.1;
    this.facing = -this.wallDir;
    this.isWallSliding = false;
    this.isGrounded = false;
    this.isJumping = true;
    this.jumpBufferTimer = 0;

    this.squashX = 0.8;
    this.squashY = 1.3;

    this.spawnDust(this.x + (this.wallDir > 0 ? this.w : 0), this.y + this.h * 0.5, 8);

    if (window.audio) window.audio.playJump();
  }

  /**
   * Cut jump height if jump key released early (Variable Jump)
   */
  cutJump() {
    if (this.vy < 0) {
      this.vy *= 0.5;
    }
  }

  /**
   * Spawn dust particles
   */
  spawnDust(x, y, count = 4) {
    for (let i = 0; i < count; i++) {
      this.dustParticles.push({
        x: x,
        y: y,
        vx: (Math.random() - 0.5) * 40,
        vy: -Math.random() * 25,
        life: 1.0,
        decay: 2.5 + Math.random() * 1.5,
        size: 1.5 + Math.random() * 1.5,
        color: this.groundType === 'shadow' ? '#c77dff' : '#94a3b8'
      });
    }
  }

  /**
   * Main Physics & State Update (Frame Independent)
   */
  update(dt, input, solidBoxes, shadowEdges, levelWidth, levelHeight) {
    if (this.isDead) return;

    this.animTime += dt;

    // 1. Update Grace Timers
    if (this.isGrounded) {
      this.coyoteTimer = this.coyoteTime;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }

    if (input.jumpPressed) {
      this.jumpBufferTimer = this.jumpBuffer;
    } else {
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
    }

    // 2. Horizontal Movement Input
    let moveDir = 0;
    if (input.left) moveDir -= 1;
    if (input.right) moveDir += 1;

    if (moveDir !== 0) {
      this.facing = moveDir;
      this.vx += moveDir * this.accel * dt;
      if (Math.abs(this.vx) > this.moveSpeed) {
        this.vx = moveDir * this.moveSpeed;
      }
    } else {
      // Apply friction
      const frictionRate = this.isGrounded ? this.friction : this.airFriction;
      if (Math.abs(this.vx) > 0) {
        const sign = Math.sign(this.vx);
        this.vx -= sign * frictionRate * dt;
        if (sign !== Math.sign(this.vx)) this.vx = 0;
      }
    }

    // 3. Jump Execution (Buffered Jump + Coyote Time)
    if (this.jumpBufferTimer > 0) {
      if (this.coyoteTimer > 0) {
        this.jump();
      } else if (this.isWallSliding && this.wallDir !== 0) {
        this.wallJump();
      }
    }

    if (input.jumpReleased) {
      this.cutJump();
    }

    // 4. Gravity & Wall Slide
    this.vy += this.gravity * dt;

    if (this.isWallSliding && this.vy > this.wallSlideSpeed) {
      this.vy = this.wallSlideSpeed;
    }

    // 5. Integrate Position
    this.wasGrounded = this.isGrounded;
    this.isGrounded = false;
    this.isWallSliding = false;
    this.wallDir = 0;

    // Sub-stepping for ultra-reliable collision at high velocities
    const steps = 2;
    const subDt = dt / steps;

    for (let step = 0; step < steps; step++) {
      // Integrate X
      this.x += this.vx * subDt;
      // Clamp Level X Bounds
      if (this.x < 10) { this.x = 10; this.vx = 0; }
      if (this.x + this.w > levelWidth - 10) { this.x = levelWidth - 10 - this.w; this.vx = 0; }

      // Resolve solid platforms on X
      for (let i = 0; i < solidBoxes.length; i++) {
        Physics.resolveSolidCollision(this, solidBoxes[i]);
      }

      // Integrate Y
      this.y += this.vy * subDt;

      // Resolve solid platforms on Y
      for (let i = 0; i < solidBoxes.length; i++) {
        Physics.resolveSolidCollision(this, solidBoxes[i]);
      }

      // Resolve Walkable Shadow Surfaces
      for (let i = 0; i < shadowEdges.length; i++) {
        const landedOnShadow = Physics.resolveShadowSurface(this, shadowEdges[i]);
        if (landedOnShadow) {
          break;
        }
      }
    }

    // 6. Detect Landing Event (Audio & Visual squash)
    if (!this.wasGrounded && this.isGrounded) {
      this.squashX = 1.35;
      this.squashY = 0.72;
      this.spawnDust(this.x + this.w * 0.5, this.y + this.h, 5);

      if (window.audio) {
        if (this.groundType === 'shadow') {
          window.audio.playShadowStep();
        } else {
          window.audio.playLand();
        }
      }
    }

    // Squash & Stretch Spring Recovery
    this.squashX += (1.0 - this.squashX) * 12 * dt;
    this.squashY += (1.0 - this.squashY) * 12 * dt;

    // 7. Update Dynamic Cape / Scarf Trail
    const neckX = this.x + (this.facing === 1 ? 5 : this.w - 5);
    const neckY = this.y + 12;

    this.capeSegments[0] = { x: neckX, y: neckY };
    for (let i = 1; i < this.capeSegments.length; i++) {
      const prev = this.capeSegments[i - 1];
      const curr = this.capeSegments[i];

      // Flow opposite to facing and horizontal velocity
      const targetX = prev.x - this.facing * 7 - (this.vx * 0.04);
      const targetY = prev.y + 5 - (this.vy * 0.02);

      curr.x = Physics.lerp(curr.x, targetX, 0.45);
      curr.y = Physics.lerp(curr.y, targetY, 0.45);
    }

    // 8. Footstep Dust & Sound Timing
    if (this.isGrounded && Math.abs(this.vx) > 40) {
      if (Math.random() < 0.25) {
        this.spawnDust(this.x + this.w * 0.5, this.y + this.h, 1);
        if (window.audio && Math.random() < 0.35) {
          window.audio.playFootstep();
        }
      }
    }

    // 9. Update Dust Particles
    for (let i = this.dustParticles.length - 1; i >= 0; i--) {
      const p = this.dustParticles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= p.decay * dt;
      if (p.life <= 0) this.dustParticles.splice(i, 1);
    }

    // 10. Eye Blinking Cycle
    this.eyeBlinkTimer += dt;
    if (!this.isBlinking && this.eyeBlinkTimer > 3.0 + Math.random() * 2.0) {
      this.isBlinking = true;
      this.eyeBlinkTimer = 0;
    } else if (this.isBlinking && this.eyeBlinkTimer > 0.12) {
      this.isBlinking = false;
      this.eyeBlinkTimer = 0;
    }

    // 11. Abyss Void Kill Check
    if (this.y > levelHeight + 100) {
      this.kill();
    }
  }

  /**
   * Hazard Kill Trigger
   */
  kill() {
    if (this.isDead) return;
    this.isDead = true;

    if (window.audio) window.audio.playHazardDeath();
    if (window.lighting) {
      window.lighting.spawnBurst(this.x + this.w * 0.5, this.y + this.h * 0.5, '#ff3366', 24);
    }

    // Seamless quick respawn after 0.45s
    setTimeout(() => {
      this.respawn();
    }, 450);
  }

  // ==========================================================================
  // RENDERING — Highly Visible, Illuminated Indie Protagonist
  // ==========================================================================

  render(ctx) {
    if (this.isDead) return;

    ctx.save();

    // 1. Render Dust Particles
    this.dustParticles.forEach(p => {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fillStyle = p.color;
      ctx.globalAlpha = p.life * 0.7;
      ctx.fill();
    });
    ctx.restore();

    const centerX = this.x + this.w * 0.5;
    const centerY = this.y + this.h * 0.5;
    const bottomY = this.y + this.h;

    // 2. Personal Radiant Light Aura (Ensures character is always bright & visible anywhere!)
    ctx.save();
    const auraGrad = ctx.createRadialGradient(
      centerX, centerY, 6,
      centerX, centerY, 56
    );
    auraGrad.addColorStop(0, 'rgba(0, 240, 255, 0.45)');
    auraGrad.addColorStop(0.4, 'rgba(192, 132, 252, 0.22)');
    auraGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');

    ctx.fillStyle = auraGrad;
    ctx.beginPath();
    ctx.arc(centerX, centerY, 56, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 3. Floating Player Beacon Marker (Chic indie diamond above player's head)
    ctx.save();
    const markerBob = Math.sin(this.animTime * 5) * 3;
    const markerY = this.y - 12 + markerBob;

    ctx.fillStyle = '#00f0ff';
    ctx.shadowColor = '#00f0ff';
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.moveTo(centerX, markerY - 5);
    ctx.lineTo(centerX + 4, markerY);
    ctx.lineTo(centerX, markerY + 5);
    ctx.lineTo(centerX - 4, markerY);
    ctx.closePath();
    ctx.fill();

    // White core sparkle
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(centerX, markerY, 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    // Squash & Stretch Transform
    ctx.translate(centerX, bottomY);
    ctx.scale(this.squashX, this.squashY);
    ctx.translate(-centerX, -bottomY);

    // 4. Render Dynamic Flowing Cape / Scarf (Vibrant Amethyst & Cyan)
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(this.capeSegments[0].x, this.capeSegments[0].y);
    for (let i = 1; i < this.capeSegments.length; i++) {
      ctx.lineTo(this.capeSegments[i].x, this.capeSegments[i].y);
    }
    // Radiant outer glow
    ctx.strokeStyle = '#d946ef';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.shadowColor = '#c084fc';
    ctx.shadowBlur = 14;
    ctx.stroke();

    // Core bright cyber neon line
    ctx.strokeStyle = '#00f0ff';
    ctx.lineWidth = 3;
    ctx.stroke();

    // White specular highlight
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();

    // 5. Render Character Legs & Boots
    const runCycle = Math.sin(this.animTime * 14);
    const legOffset = (this.isGrounded && Math.abs(this.vx) > 30) ? runCycle * 6 : 0;

    // Left & Right Legs (Dark indigo with glowing cyan boots)
    const legW = 6;
    const legH = 12;
    const leg1X = this.x + 3 + (this.facing === 1 ? legOffset : -legOffset);
    const leg2X = this.x + 13 - (this.facing === 1 ? legOffset : -legOffset);
    const legY = this.y + 24;

    // Dark pants
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(leg1X, legY, legW, legH);
    ctx.fillRect(leg2X, legY, legW, legH);

    // Bright Glowing Boots
    ctx.save();
    ctx.fillStyle = '#00f0ff';
    ctx.shadowColor = '#00f0ff';
    ctx.shadowBlur = 8;
    ctx.fillRect(leg1X - (this.facing === 1 ? 0 : 2), legY + 7, legW + 2, 5);
    ctx.fillRect(leg2X - (this.facing === 1 ? 0 : 2), legY + 7, legW + 2, 5);

    // Boot white tip
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(leg1X + (this.facing === 1 ? legW - 1 : 0), legY + 8, 2, 4);
    ctx.fillRect(leg2X + (this.facing === 1 ? legW - 1 : 0), legY + 8, 2, 4);
    ctx.restore();

    // 6. Torso & Tunic (Bright Celestial Cyan & White Sash)
    ctx.save();
    // Tunic body
    ctx.fillStyle = '#0284c7';
    ctx.strokeStyle = '#00f0ff';
    ctx.lineWidth = 1.8;
    ctx.shadowColor = '#00f0ff';
    ctx.shadowBlur = 6;

    ctx.beginPath();
    if (ctx.roundRect) {
      ctx.roundRect(this.x, this.y + 10, this.w, 17, [4, 4, 6, 6]);
    } else {
      ctx.rect(this.x, this.y + 10, this.w, 17);
    }
    ctx.fill();
    ctx.stroke();

    // Diagonal White Sash
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(this.x + 4, this.y + 10);
    ctx.lineTo(this.x + 9, this.y + 10);
    ctx.lineTo(this.x + this.w - 4, this.y + 24);
    ctx.lineTo(this.x + this.w - 9, this.y + 24);
    ctx.closePath();
    ctx.fill();

    // Gold Belt & Buckle
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(this.x, this.y + 22, this.w, 4);
    ctx.fillStyle = '#ffbe3b';
    ctx.fillRect(this.x + this.w * 0.5 - 2.5, this.y + 22, 5, 4);
    ctx.restore();

    // 7. Head & Hood (Illuminated Ivory White with Cyan Trim)
    ctx.save();
    // Hood base circle
    ctx.beginPath();
    ctx.arc(centerX, this.y + 9, 10, 0, Math.PI * 2);
    ctx.fillStyle = '#f8fafc';
    ctx.shadowColor = '#00f0ff';
    ctx.shadowBlur = 8;
    ctx.fill();

    // Hood trim
    ctx.strokeStyle = '#00f0ff';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Shadowed Face Visor Aperture
    ctx.fillStyle = '#090d16';
    ctx.beginPath();
    ctx.ellipse(
      centerX + this.facing * 3,
      this.y + 9,
      5, 6, 0, 0, Math.PI * 2
    );
    ctx.fill();
    ctx.restore();

    // 8. Glowing Brilliant Cyan Eyes (Radiant & Piercing)
    if (!this.isBlinking) {
      const eyeX = centerX + this.facing * 4;
      const eyeY = this.y + 8.5;

      ctx.save();
      // Outer eye glow
      ctx.beginPath();
      ctx.arc(eyeX, eyeY, 3, 0, Math.PI * 2);
      ctx.fillStyle = '#00f0ff';
      ctx.shadowColor = '#00f0ff';
      ctx.shadowBlur = 14;
      ctx.fill();

      // Sharp white specular core
      ctx.beginPath();
      ctx.arc(eyeX, eyeY, 1.2, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }
}

// Global Player Singleton
window.player = new Player();
