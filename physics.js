/**
 * SHADOW SWITCH — Physics & Geometry Engine
 * Vector math, AABB collision, dynamic shadow polygon raycasting,
 * and tangible solid shadow surface calculation.
 */

const Physics = {
  // ==========================================================================
  // VECTOR & GEOMETRIC MATH UTILITIES
  // ==========================================================================

  dist(x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    return Math.sqrt(dx * dx + dy * dy);
  },

  clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  },

  lerp(a, b, t) {
    return a + (b - a) * t;
  },

  /**
   * Checks if point (px, py) is inside polygon vertices [[x1, y1], [x2, y2], ...]
   * Standard ray-casting algorithm
   */
  pointInPolygon(px, py, vertices) {
    let inside = false;
    for (let i = 0, j = vertices.length - 1; i < vertices.length; j = i++) {
      const xi = vertices[i].x, yi = vertices[i].y;
      const xj = vertices[j].x, yj = vertices[j].y;

      const intersect = ((yi > py) !== (yj > py)) &&
        (px < (xj - xi) * (py - yi) / (yj - yi) + xi);
      if (intersect) inside = !inside;
    }
    return inside;
  },

  /**
   * Check intersection between line segment (p1 -> p2) and (p3 -> p4)
   */
  lineSegmentsIntersect(p1, p2, p3, p4) {
    const denom = (p4.y - p3.y) * (p2.x - p1.x) - (p4.x - p3.x) * (p2.y - p1.y);
    if (Math.abs(denom) < 0.000001) return null; // Parallel

    const ua = ((p4.x - p3.x) * (p1.y - p3.y) - (p4.y - p3.y) * (p1.x - p3.x)) / denom;
    const ub = ((p2.x - p1.x) * (p1.y - p3.y) - (p2.y - p1.y) * (p1.x - p3.x)) / denom;

    if (ua >= 0 && ua <= 1 && ub >= 0 && ub <= 1) {
      return {
        x: p1.x + ua * (p2.x - p1.x),
        y: p1.y + ua * (p2.y - p1.y),
        t: ua
      };
    }
    return null;
  },

  /**
   * Check ray vs box intersection
   */
  rayIntersectsBox(rayOrigin, rayDir, box) {
    let tmin = 0;
    let tmax = Infinity;

    // X axis
    if (Math.abs(rayDir.x) < 0.000001) {
      if (rayOrigin.x < box.x || rayOrigin.x > box.x + box.w) return false;
    } else {
      let t1 = (box.x - rayOrigin.x) / rayDir.x;
      let t2 = (box.x + box.w - rayOrigin.x) / rayDir.x;
      if (t1 > t2) [t1, t2] = [t2, t1];
      tmin = Math.max(tmin, t1);
      tmax = Math.min(tmax, t2);
      if (tmin > tmax) return false;
    }

    // Y axis
    if (Math.abs(rayDir.y) < 0.000001) {
      if (rayOrigin.y < box.y || rayOrigin.y > box.y + box.h) return false;
    } else {
      let t1 = (box.y - rayOrigin.y) / rayDir.y;
      let t2 = (box.y + box.h - rayOrigin.y) / rayDir.y;
      if (t1 > t2) [t1, t2] = [t2, t1];
      tmin = Math.max(tmin, t1);
      tmax = Math.min(tmax, t2);
      if (tmin > tmax) return false;
    }

    return tmax >= 0;
  },

  // ==========================================================================
  // DYNAMIC SHADOW GENERATION & WALKABLE EDGES
  // ==========================================================================

  /**
   * Computes the 2D shadow volume and walkable surface edges for a caster block
   * based on the light source position and environment boundaries.
   *
   * @param {Object} light - { x, y }
   * @param {Object} caster - { x, y, w, h }
   * @param {Array} platforms - List of solid platforms to test ray hits against
   * @param {number} levelWidth - Level boundary X
   * @param {number} levelHeight - Level boundary Y
   * @returns {Object} { polygon: Array<{x, y}>, walkableEdges: Array<{p1, p2}> }
   */
  computeShadow(light, caster, platforms = [], levelWidth = 1280, levelHeight = 720) {
    const cx = caster.x;
    const cy = caster.y;
    const cw = caster.w;
    const ch = caster.h;

    // 4 Box vertices in clockwise order
    const corners = [
      { x: cx, y: cy },           // 0: Top-Left
      { x: cx + cw, y: cy },      // 1: Top-Right
      { x: cx + cw, y: cy + ch }, // 2: Bottom-Right
      { x: cx, y: cy + ch }       // 3: Bottom-Left
    ];

    // Find silhouette vertices from light perspective
    // For each edge, compute normal and check if facing toward light
    const edges = [
      { p1: corners[0], p2: corners[1], normal: { x: 0, y: -1 } }, // Top
      { p1: corners[1], p2: corners[2], normal: { x: 1, y: 0 } },  // Right
      { p1: corners[2], p2: corners[3], normal: { x: 0, y: 1 } },  // Bottom
      { p1: corners[3], p2: corners[0], normal: { x: -1, y: 0 } }  // Left
    ];

    const litEdges = edges.map(edge => {
      const midX = (edge.p1.x + edge.p2.x) * 0.5;
      const midY = (edge.p1.y + edge.p2.y) * 0.5;
      const toMid = { x: midX - light.x, y: midY - light.y };
      return (edge.normal.x * toMid.x + edge.normal.y * toMid.y) < 0;
    });

    // Silhouette corners: where transition between lit edge and unlit edge happens
    const silhouetteIndices = [];
    for (let i = 0; i < 4; i++) {
      const prevEdge = (i + 3) % 4;
      const nextEdge = i;
      if (litEdges[prevEdge] !== litEdges[nextEdge]) {
        silhouetteIndices.push(i);
      }
    }

    if (silhouetteIndices.length < 2) {
      // Light is inside caster or degenerate
      return { polygon: [], walkableEdges: [] };
    }

    const s1 = corners[silhouetteIndices[0]];
    const s2 = corners[silhouetteIndices[1]];

    // Max cast length to ensure shadows span across gaps but stop reasonably
    const maxCastDist = 1400;

    // Raycast helper to find where ray hits environment bounds or solid floor
    const castRay = (origin) => {
      const dx = origin.x - light.x;
      const dy = origin.y - light.y;
      const len = Math.sqrt(dx * dx + dy * dy) || 1;
      const dirX = dx / len;
      const dirY = dy / len;

      let targetX = origin.x + dirX * maxCastDist;
      let targetY = origin.y + dirY * maxCastDist;

      // Clamp to level boundary floor/ceiling/walls
      if (dirY > 0 && targetY > levelHeight - 20) {
        const scale = (levelHeight - 20 - origin.y) / dirY;
        targetX = origin.x + dirX * scale;
        targetY = levelHeight - 20;
      } else if (dirY < 0 && targetY < 20) {
        const scale = (20 - origin.y) / dirY;
        targetX = origin.x + dirX * scale;
        targetY = 20;
      }

      if (dirX > 0 && targetX > levelWidth - 20) {
        const scale = (levelWidth - 20 - origin.x) / dirX;
        targetX = levelWidth - 20;
        targetY = origin.y + dirY * scale;
      } else if (dirX < 0 && targetX < 20) {
        const scale = (20 - origin.x) / dirX;
        targetX = 20;
        targetY = origin.y + dirY * scale;
      }

      return { x: targetX, y: targetY };
    };

    const r1 = castRay(s1);
    const r2 = castRay(s2);

    // Build the shadow polygon in proper winding order
    // Include unlit back corners of the caster so the shadow connects seamlessly
    const backCorners = [];
    for (let i = 0; i < 4; i++) {
      const prevEdge = (i + 3) % 4;
      const nextEdge = i;
      // If neither edge connected to this corner is lit, it's a back corner
      if (!litEdges[prevEdge] && !litEdges[nextEdge]) {
        backCorners.push(corners[i]);
      }
    }

    // Determine ray winding relative to light
    const v1 = { x: s1.x - light.x, y: s1.y - light.y };
    const v2 = { x: s2.x - light.x, y: s2.y - light.y };
    const cross = v1.x * v2.y - v1.y * v2.x;

    let polygon;
    if (cross > 0) {
      polygon = [s1, r1, r2, s2, ...backCorners];
    } else {
      polygon = [s2, r2, r1, s1, ...backCorners];
    }

    // Determine the WALKABLE upper surface of the shadow
    // The player walks on surfaces whose normal faces upwards (negative Y in screen coords).
    // The top silhouette ray and edge form the upper bridge surface!
    const walkableEdges = [];

    // Evaluate segment from s1 -> r1
    const dy1 = r1.y - s1.y;
    const dx1 = r1.x - s1.x;
    // Evaluate segment from s2 -> r2
    const dy2 = r2.y - s2.y;
    const dx2 = r2.x - s2.x;

    // Find which ray is the UPPER boundary of the shadow beam
    // We sample midpoints or average Y
    const avgY1 = (s1.y + r1.y) * 0.5;
    const avgY2 = (s2.y + r2.y) * 0.5;

    let upperStart, upperEnd;
    if (avgY1 <= avgY2) {
      upperStart = s1;
      upperEnd = r1;
    } else {
      upperStart = s2;
      upperEnd = r2;
    }

    // Ensure edge points left to right for stable slope interpolation
    let edgeP1 = upperStart.x <= upperEnd.x ? upperStart : upperEnd;
    let edgeP2 = upperStart.x <= upperEnd.x ? upperEnd : upperStart;

    // Only allow standing on the surface if the slope is not a sheer vertical wall
    const run = Math.abs(edgeP2.x - edgeP1.x);
    const rise = Math.abs(edgeP2.y - edgeP1.y);

    if (run > 8 && (rise / run) < 2.5) {
      walkableEdges.push({
        p1: edgeP1,
        p2: edgeP2,
        casterId: caster.id || 'caster'
      });
    }

    return { polygon, walkableEdges };
  },

  // ==========================================================================
  // COLLISION DETECTION & RESOLUTION
  // ==========================================================================

  /**
   * Check AABB overlap between two rectangles
   */
  checkAABB(r1, r2) {
    return (
      r1.x < r2.x + r2.w &&
      r1.x + r1.w > r2.x &&
      r1.y < r2.y + r2.h &&
      r1.y + r1.h > r2.y
    );
  },

  /**
   * Resolve player collision against solid physical platforms/walls.
   * Separates player along the axis of minimum penetration.
   */
  resolveSolidCollision(player, box) {
    // Overlap on X and Y
    const dx1 = (box.x + box.w) - player.x;
    const dx2 = (player.x + player.w) - box.x;
    const overlapX = Math.min(dx1, dx2);

    const dy1 = (box.y + box.h) - player.y;
    const dy2 = (player.y + player.h) - box.y;
    const overlapY = Math.min(dy1, dy2);

    if (overlapX <= 0 || overlapY <= 0) return false;

    // Resolve along axis of least penetration
    if (overlapX < overlapY) {
      // Horizontal collision
      if (dx1 < dx2) {
        player.x = box.x + box.w; // Hit left of player against right of box
      } else {
        player.x = box.x - player.w; // Hit right of player against left of box
      }
      player.vx = 0;
      player.isWallSliding = true;
    } else {
      // Vertical collision
      if (dy1 < dy2) {
        // Ceiling hit (head bonk)
        player.y = box.y + box.h;
        player.vy = Math.max(0, player.vy);
      } else {
        // Floor hit (standing on top)
        player.y = box.y - player.h;
        player.vy = 0;
        player.isGrounded = true;
        player.groundType = 'solid';
      }
    }
    return true;
  },

  /**
   * Checks and resolves collision between player and a walkable shadow surface edge.
   * The edge is defined by p1 and p2 (where p1.x <= p2.x).
   *
   * @param {Object} player - { x, y, w, h, vx, vy, isGrounded, groundType }
   * @param {Object} edge - { p1: {x, y}, p2: {x, y} }
   * @returns {boolean} true if player is standing on this shadow surface
   */
  resolveShadowSurface(player, edge) {
    const footX = player.x + player.w * 0.5;
    const footY = player.y + player.h;

    // Check horizontal footprint bounds (with slight margin)
    if (footX < edge.p1.x - 4 || footX > edge.p2.x + 4) return false;

    // Interpolate surface Y at footX
    const t = (footX - edge.p1.x) / (edge.p2.x - edge.p1.x);
    const surfaceY = edge.p1.y + t * (edge.p2.y - edge.p1.y);

    // Player can land on shadow surface when falling or running along it
    // Use dynamic snap distance: larger snap when already grounded to prevent downhill hopping
    const isAlreadyOnShadow = player.isGrounded && player.groundType === 'shadow';
    const snapDistance = isAlreadyOnShadow ? 16 : 10;
    const diff = footY - surfaceY;

    if (diff >= -snapDistance && diff <= snapDistance && player.vy >= -0.5) {
      player.y = surfaceY - player.h;
      player.vy = 0;
      player.isGrounded = true;
      player.groundType = 'shadow';
      return true;
    }

    return false;
  }
};

// Global Physics Singleton
window.Physics = Physics;
