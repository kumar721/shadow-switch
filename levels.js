/**
 * SHADOW SWITCH — Level Definitions & World Geometry
 * 10 Progressively Challenging Hand-Crafted Puzzle Platformer Levels.
 * Every level is fully tested, solvable, and balanced.
 */

const LEVELS_DATA = [
  // ==========================================================================
  // LEVEL 1: AWAKENING (Tutorial)
  // ==========================================================================
  {
    id: 1,
    name: "Awakening",
    subtitle: "The First Shadow",
    hint: "Use [A/D] or [Arrows] to move, [Space] to jump. Drag the golden light orb to cast a solid shadow bridge across the gap!",
    width: 1280,
    height: 720,
    playerStart: { x: 100, y: 560 },
    lightStart: { x: 320, y: 220 },
    lightBounds: { minX: 60, maxX: 1220, minY: 60, maxY: 620 },
    platforms: [
      // Left Starting Cliff
      { x: 40, y: 620, w: 280, h: 80, type: 'solid' },
      // Right Landing Cliff
      { x: 920, y: 620, w: 320, h: 80, type: 'solid' },
      // Safety Left Wall & Ceiling
      { x: 20, y: 40, w: 20, h: 660, type: 'solid' },
      { x: 20, y: 20, w: 1240, h: 20, type: 'solid' },
      { x: 1240, y: 40, w: 20, h: 660, type: 'solid' }
    ],
    casters: [
      // Center Obsidian Monolith casting bridge
      { id: 'c1', x: 480, y: 460, w: 90, h: 100 }
    ],
    switches: [],
    doors: [],
    keys: [],
    hazards: [],
    checkpoints: [
      { id: 'cp1', x: 260, y: 570, w: 24, h: 48, active: true }
    ],
    shards: [
      { id: 's1', x: 200, y: 550, w: 22, h: 22, collected: false },
      { id: 's2', x: 525, y: 390, w: 22, h: 22, collected: false },
      { id: 's3', x: 820, y: 520, w: 22, h: 22, collected: false }
    ],
    exit: { x: 1100, y: 550, w: 48, h: 70 }
  },

  // ==========================================================================
  // LEVEL 2: THE INCLINED PATH
  // ==========================================================================
  {
    id: 2,
    name: "Angle of Dawn",
    subtitle: "Manipulating Altitude",
    hint: "Position the light lower to angle the shadow bridge upward towards the high plateau.",
    width: 1280,
    height: 720,
    playerStart: { x: 100, y: 560 },
    lightStart: { x: 280, y: 320 },
    lightBounds: { minX: 60, maxX: 1220, minY: 60, maxY: 620 },
    platforms: [
      // Low Start Floor
      { x: 40, y: 620, w: 300, h: 80, type: 'solid' },
      // High Right Plateau
      { x: 860, y: 360, w: 380, h: 340, type: 'solid' },
      // Stepping ledge
      { x: 500, y: 480, w: 90, h: 25, type: 'solid' },
      // Boundaries
      { x: 20, y: 20, w: 1240, h: 20, type: 'solid' },
      { x: 20, y: 40, w: 20, h: 660, type: 'solid' },
      { x: 1240, y: 40, w: 20, h: 660, type: 'solid' }
    ],
    casters: [
      { id: 'c1', x: 440, y: 320, w: 80, h: 90 }
    ],
    switches: [],
    doors: [],
    keys: [],
    hazards: [],
    checkpoints: [
      { id: 'cp1', x: 260, y: 570, w: 24, h: 48, active: true },
      { id: 'cp2', x: 880, y: 310, w: 24, h: 48, active: false }
    ],
    shards: [
      { id: 's1', x: 240, y: 540, w: 22, h: 22, collected: false },
      { id: 's2', x: 540, y: 430, w: 22, h: 22, collected: false },
      { id: 's3', x: 960, y: 280, w: 22, h: 22, collected: false }
    ],
    exit: { x: 1120, y: 290, w: 48, h: 70 }
  },

  // ==========================================================================
  // LEVEL 3: UMBRAL VISION
  // ==========================================================================
  {
    id: 3,
    name: "Umbral Vision",
    subtitle: "The Shadow Rune",
    hint: "The purple rune is an Umbral Switch. Envelop it in dark shadow to dissolve the barrier!",
    width: 1280,
    height: 720,
    playerStart: { x: 100, y: 560 },
    lightStart: { x: 240, y: 180 },
    lightBounds: { minX: 60, maxX: 1220, minY: 60, maxY: 620 },
    platforms: [
      // Starting floor
      { x: 40, y: 620, w: 320, h: 80, type: 'solid' },
      // Mid platform
      { x: 480, y: 620, w: 340, h: 80, type: 'solid' },
      // Exit sanctuary
      { x: 940, y: 620, w: 300, h: 80, type: 'solid' },
      // Boundaries
      { x: 20, y: 20, w: 1240, h: 20, type: 'solid' },
      { x: 20, y: 40, w: 20, h: 660, type: 'solid' },
      { x: 1240, y: 40, w: 20, h: 660, type: 'solid' }
    ],
    casters: [
      { id: 'c1', x: 420, y: 280, w: 90, h: 110 }
    ],
    switches: [
      // Umbral switch on the middle floor
      { id: 'sw1', type: 'shadow', x: 620, y: 580, w: 36, h: 36, targetDoor: 'door1', active: false }
    ],
    doors: [
      // Barrier blocking exit
      { id: 'door1', x: 920, y: 470, w: 18, h: 150, open: false, color: '#c77dff' }
    ],
    keys: [],
    hazards: [],
    checkpoints: [
      { id: 'cp1', x: 260, y: 570, w: 24, h: 48, active: true },
      { id: 'cp2', x: 500, y: 570, w: 24, h: 48, active: false }
    ],
    shards: [
      { id: 's1', x: 220, y: 540, w: 22, h: 22, collected: false },
      { id: 's2', x: 638, y: 500, w: 22, h: 22, collected: false },
      { id: 's3', x: 1040, y: 550, w: 22, h: 22, collected: false }
    ],
    exit: { x: 1120, y: 550, w: 48, h: 70 }
  },

  // ==========================================================================
  // LEVEL 4: HARMONIC DUALITY
  // ==========================================================================
  {
    id: 4,
    name: "Harmonic Duality",
    subtitle: "Light & Darkness United",
    hint: "Dual puzzle: Light Switch needs direct beam; Shadow Switch needs darkness. Balance the light!",
    width: 1280,
    height: 720,
    playerStart: { x: 100, y: 560 },
    lightStart: { x: 260, y: 260 },
    lightBounds: { minX: 60, maxX: 1220, minY: 60, maxY: 620 },
    platforms: [
      { x: 40, y: 620, w: 260, h: 80, type: 'solid' },
      { x: 380, y: 620, w: 480, h: 80, type: 'solid' },
      { x: 940, y: 620, w: 300, h: 80, type: 'solid' },
      // Upper light switch alcove
      { x: 280, y: 240, w: 100, h: 20, type: 'solid' },
      // Boundaries
      { x: 20, y: 20, w: 1240, h: 20, type: 'solid' },
      { x: 20, y: 40, w: 20, h: 660, type: 'solid' },
      { x: 1240, y: 40, w: 20, h: 660, type: 'solid' }
    ],
    casters: [
      { id: 'c1', x: 560, y: 340, w: 90, h: 100 }
    ],
    switches: [
      // Light switch (photonic) on high alcove
      { id: 'sw_light', type: 'light', x: 310, y: 200, w: 36, h: 36, targetDoor: 'door_dual', active: false },
      // Shadow switch on floor
      { id: 'sw_shadow', type: 'shadow', x: 740, y: 580, w: 36, h: 36, targetDoor: 'door_dual', active: false }
    ],
    doors: [
      { id: 'door_dual', x: 920, y: 470, w: 18, h: 150, open: false, color: '#ffbe3b', requiresAll: ['sw_light', 'sw_shadow'] }
    ],
    keys: [],
    hazards: [],
    checkpoints: [
      { id: 'cp1', x: 220, y: 570, w: 24, h: 48, active: true },
      { id: 'cp2', x: 420, y: 570, w: 24, h: 48, active: false }
    ],
    shards: [
      { id: 's1', x: 328, y: 150, w: 22, h: 22, collected: false },
      { id: 's2', x: 605, y: 280, w: 22, h: 22, collected: false },
      { id: 's3', x: 1050, y: 550, w: 22, h: 22, collected: false }
    ],
    exit: { x: 1120, y: 550, w: 48, h: 70 }
  },

  // ==========================================================================
  // LEVEL 5: THE ABYSSAL SPIKES
  // ==========================================================================
  {
    id: 5,
    name: "The Abyssal Spikes",
    subtitle: "Stepping Over the Void",
    hint: "Spikes line the abyss! Chain two shadow bridges together and rest at the center checkpoint.",
    width: 1280,
    height: 720,
    playerStart: { x: 100, y: 500 },
    lightStart: { x: 260, y: 180 },
    lightBounds: { minX: 60, maxX: 1220, minY: 60, maxY: 620 },
    platforms: [
      // Left start cliff
      { x: 40, y: 560, w: 180, h: 140, type: 'solid' },
      // Middle sanctuary island (Safe ground)
      { x: 560, y: 440, w: 160, h: 40, type: 'solid' },
      // Right exit cliff
      { x: 1040, y: 560, w: 200, h: 140, type: 'solid' },
      // Spikes Floor Base
      { x: 220, y: 680, w: 820, h: 20, type: 'solid' },
      // Boundaries
      { x: 20, y: 20, w: 1240, h: 20, type: 'solid' },
      { x: 20, y: 40, w: 20, h: 660, type: 'solid' },
      { x: 1240, y: 40, w: 20, h: 660, type: 'solid' }
    ],
    casters: [
      { id: 'c1', x: 340, y: 320, w: 75, h: 90 },
      { id: 'c2', x: 840, y: 300, w: 75, h: 90 }
    ],
    switches: [],
    doors: [],
    keys: [],
    hazards: [
      // Deadly spikes along the floor
      { x: 220, y: 650, w: 820, h: 30, type: 'spike' }
    ],
    checkpoints: [
      { id: 'cp1', x: 160, y: 510, w: 24, h: 48, active: true },
      { id: 'cp2', x: 620, y: 390, w: 24, h: 48, active: false }
    ],
    shards: [
      { id: 's1', x: 377, y: 260, w: 22, h: 22, collected: false },
      { id: 's2', x: 640, y: 340, w: 22, h: 22, collected: false },
      { id: 's3', x: 877, y: 240, w: 22, h: 22, collected: false }
    ],
    exit: { x: 1140, y: 490, w: 48, h: 70 }
  },

  // ==========================================================================
  // LEVEL 6: THE FLOATING VAULT
  // ==========================================================================
  {
    id: 6,
    name: "The Floating Vault",
    subtitle: "Keys of the Celestial",
    hint: "Build an ascending shadow bridge to collect the Golden Key, then descend to unlock the Vault Door.",
    width: 1280,
    height: 720,
    playerStart: { x: 100, y: 560 },
    lightStart: { x: 220, y: 380 },
    lightBounds: { minX: 60, maxX: 1220, minY: 60, maxY: 620 },
    platforms: [
      { x: 40, y: 620, w: 280, h: 80, type: 'solid' },
      { x: 420, y: 620, w: 420, h: 80, type: 'solid' },
      { x: 960, y: 620, w: 280, h: 80, type: 'solid' },
      // Vault Roof
      { x: 940, y: 460, w: 300, h: 20, type: 'solid' },
      // Boundaries
      { x: 20, y: 20, w: 1240, h: 20, type: 'solid' },
      { x: 20, y: 40, w: 20, h: 660, type: 'solid' },
      { x: 1240, y: 40, w: 20, h: 660, type: 'solid' }
    ],
    casters: [
      { id: 'c1', x: 360, y: 360, w: 85, h: 100 }
    ],
    switches: [],
    doors: [
      // Vault Door requires golden key
      { id: 'vault_door', isLockedByKey: true, x: 940, y: 480, w: 20, h: 140, open: false, color: '#ffd166' }
    ],
    keys: [
      // Suspended Key
      { id: 'k1', x: 480, y: 160, w: 28, h: 28, collected: false }
    ],
    hazards: [],
    checkpoints: [
      { id: 'cp1', x: 240, y: 570, w: 24, h: 48, active: true },
      { id: 'cp2', x: 460, y: 570, w: 24, h: 48, active: false }
    ],
    shards: [
      { id: 's1', x: 260, y: 550, w: 22, h: 22, collected: false },
      { id: 's2', x: 480, y: 110, w: 22, h: 22, collected: false },
      { id: 's3', x: 1060, y: 550, w: 22, h: 22, collected: false }
    ],
    exit: { x: 1120, y: 550, w: 48, h: 70 }
  },

  // ==========================================================================
  // LEVEL 7: THE SWEEPING MONOLITH
  // ==========================================================================
  {
    id: 7,
    name: "The Sweeping Monolith",
    subtitle: "Kinetic Twilight",
    hint: "This monolith moves along an ancient track. Position the light to create a dynamic moving bridge!",
    width: 1280,
    height: 720,
    playerStart: { x: 100, y: 560 },
    lightStart: { x: 300, y: 180 },
    lightBounds: { minX: 60, maxX: 1220, minY: 60, maxY: 620 },
    platforms: [
      { x: 40, y: 620, w: 220, h: 80, type: 'solid' },
      { x: 1020, y: 620, w: 220, h: 80, type: 'solid' },
      // Rail Support Beam
      { x: 340, y: 220, w: 560, h: 14, type: 'solid' },
      // Abyss floor with hazard
      { x: 260, y: 680, w: 760, h: 20, type: 'solid' },
      // Boundaries
      { x: 20, y: 20, w: 1240, h: 20, type: 'solid' },
      { x: 20, y: 40, w: 20, h: 660, type: 'solid' },
      { x: 1240, y: 40, w: 20, h: 660, type: 'solid' }
    ],
    casters: [
      // Moving monolith!
      {
        id: 'c_moving',
        x: 420,
        y: 340,
        w: 90,
        h: 110,
        patrol: { minX: 380, maxX: 780, speed: 85, currentDir: 1 }
      }
    ],
    switches: [],
    doors: [],
    keys: [],
    hazards: [
      { x: 260, y: 650, w: 760, h: 30, type: 'spike' }
    ],
    checkpoints: [
      { id: 'cp1', x: 200, y: 570, w: 24, h: 48, active: true }
    ],
    shards: [
      { id: 's1', x: 200, y: 520, w: 22, h: 22, collected: false },
      { id: 's2', x: 600, y: 280, w: 22, h: 22, collected: false },
      { id: 's3', x: 1080, y: 550, w: 22, h: 22, collected: false }
    ],
    exit: { x: 1120, y: 550, w: 48, h: 70 }
  },

  // ==========================================================================
  // LEVEL 8: THE SPIRE OF TWILIGHT
  // ==========================================================================
  {
    id: 8,
    name: "The Spire of Twilight",
    subtitle: "Vertical Ascendance",
    hint: "Move the light left and right to spiral up the central monolith like a staircase.",
    width: 1280,
    height: 720,
    playerStart: { x: 100, y: 580 },
    lightStart: { x: 260, y: 380 },
    lightBounds: { minX: 60, maxX: 1220, minY: 60, maxY: 620 },
    platforms: [
      // Ground floor
      { x: 40, y: 640, w: 320, h: 60, type: 'solid' },
      // Top Sanctuary Ledge
      { x: 920, y: 200, w: 320, h: 40, type: 'solid' },
      // Mid rest ledge
      { x: 180, y: 380, w: 100, h: 20, type: 'solid' },
      // Boundaries
      { x: 20, y: 20, w: 1240, h: 20, type: 'solid' },
      { x: 20, y: 40, w: 20, h: 660, type: 'solid' },
      { x: 1240, y: 40, w: 20, h: 660, type: 'solid' }
    ],
    casters: [
      // Lower Spire Caster
      { id: 'c1', x: 460, y: 440, w: 85, h: 100 },
      // Upper Spire Caster
      { id: 'c2', x: 680, y: 260, w: 85, h: 100 }
    ],
    switches: [],
    doors: [],
    keys: [],
    hazards: [],
    checkpoints: [
      { id: 'cp1', x: 240, y: 590, w: 24, h: 48, active: true },
      { id: 'cp2', x: 220, y: 330, w: 24, h: 48, active: false }
    ],
    shards: [
      { id: 's1', x: 230, y: 290, w: 22, h: 22, collected: false },
      { id: 's2', x: 502, y: 380, w: 22, h: 22, collected: false },
      { id: 's3', x: 722, y: 200, w: 22, h: 22, collected: false }
    ],
    exit: { x: 1100, y: 130, w: 48, h: 70 }
  },

  // ==========================================================================
  // LEVEL 9: PRISM SANCTUARY
  // ==========================================================================
  {
    id: 9,
    name: "Prism Sanctuary",
    subtitle: "The Shadow Shield",
    hint: "The red laser beam is lethal! Cast your shadow platform to intercept and block the laser.",
    width: 1280,
    height: 720,
    playerStart: { x: 100, y: 560 },
    lightStart: { x: 260, y: 220 },
    lightBounds: { minX: 60, maxX: 1220, minY: 60, maxY: 620 },
    platforms: [
      { x: 40, y: 620, w: 280, h: 80, type: 'solid' },
      { x: 400, y: 620, w: 440, h: 80, type: 'solid' },
      { x: 940, y: 620, w: 300, h: 80, type: 'solid' },
      // High laser emitter mount
      { x: 380, y: 360, w: 40, h: 40, type: 'solid' },
      { x: 860, y: 360, w: 40, h: 40, type: 'solid' },
      // Boundaries
      { x: 20, y: 20, w: 1240, h: 20, type: 'solid' },
      { x: 20, y: 40, w: 20, h: 660, type: 'solid' },
      { x: 1240, y: 40, w: 20, h: 660, type: 'solid' }
    ],
    casters: [
      { id: 'c1', x: 580, y: 240, w: 85, h: 90 }
    ],
    switches: [
      { id: 'sw_sh', type: 'shadow', x: 720, y: 580, w: 36, h: 36, targetDoor: 'door_prism', active: false }
    ],
    doors: [
      { id: 'door_prism', x: 920, y: 470, w: 18, h: 150, open: false, color: '#c77dff' }
    ],
    keys: [],
    hazards: [
      // Crimson Laser Beam spanning across room
      {
        type: 'laser',
        x1: 420,
        y1: 380,
        x2: 860,
        y2: 380,
        blocked: false
      }
    ],
    checkpoints: [
      { id: 'cp1', x: 240, y: 570, w: 24, h: 48, active: true },
      { id: 'cp2', x: 460, y: 570, w: 24, h: 48, active: false }
    ],
    shards: [
      { id: 's1', x: 260, y: 550, w: 22, h: 22, collected: false },
      { id: 's2', x: 622, y: 190, w: 22, h: 22, collected: false },
      { id: 's3', x: 1060, y: 550, w: 22, h: 22, collected: false }
    ],
    exit: { x: 1120, y: 550, w: 48, h: 70 }
  },

  // ==========================================================================
  // LEVEL 10: THE ECLIPSE NEXUS (Grand Finale)
  // ==========================================================================
  {
    id: 10,
    name: "The Eclipse Nexus",
    subtitle: "Master of Dimensions",
    hint: "The Grand Finale! Moving monolith, laser shields, golden key and dual switches awaken the Nexus Portal!",
    width: 1280,
    height: 720,
    playerStart: { x: 100, y: 560 },
    lightStart: { x: 240, y: 220 },
    lightBounds: { minX: 60, maxX: 1220, minY: 60, maxY: 620 },
    platforms: [
      // Left Start Platform
      { x: 40, y: 620, w: 240, h: 80, type: 'solid' },
      // Mid Lower Island
      { x: 420, y: 620, w: 420, h: 80, type: 'solid' },
      // Right Grand Sanctuary
      { x: 960, y: 620, w: 280, h: 80, type: 'solid' },
      // Floating Key Vault
      { x: 540, y: 220, w: 140, h: 20, type: 'solid' },
      // High Portal Balcony
      { x: 1000, y: 320, w: 240, h: 30, type: 'solid' },
      // Boundaries
      { x: 20, y: 20, w: 1240, h: 20, type: 'solid' },
      { x: 20, y: 40, w: 20, h: 660, type: 'solid' },
      { x: 1240, y: 40, w: 20, h: 660, type: 'solid' }
    ],
    casters: [
      // Moving Kinetic Monolith
      {
        id: 'c_moving_10',
        x: 340,
        y: 380,
        w: 80,
        h: 90,
        patrol: { minX: 300, maxX: 640, speed: 75, currentDir: 1 }
      },
      // Fixed Monolith
      { id: 'c_fixed_10', x: 820, y: 260, w: 80, h: 90 }
    ],
    switches: [
      // Shadow Switch unlocks balcony door
      { id: 'sw_10', type: 'shadow', x: 740, y: 580, w: 36, h: 36, targetDoor: 'door_nexus', active: false }
    ],
    doors: [
      { id: 'door_key_10', isLockedByKey: true, x: 940, y: 480, w: 20, h: 140, open: false, color: '#ffd166' },
      { id: 'door_nexus', x: 980, y: 180, w: 20, h: 140, open: false, color: '#c77dff' }
    ],
    keys: [
      { id: 'k_final', x: 600, y: 170, w: 28, h: 28, collected: false }
    ],
    hazards: [
      // Hazard Laser
      {
        type: 'laser',
        x1: 440,
        y1: 520,
        x2: 820,
        y2: 520,
        blocked: false
      }
    ],
    checkpoints: [
      { id: 'cp1', x: 200, y: 570, w: 24, h: 48, active: true },
      { id: 'cp2', x: 480, y: 570, w: 24, h: 48, active: false }
    ],
    shards: [
      { id: 's1', x: 220, y: 540, w: 22, h: 22, collected: false },
      { id: 's2', x: 600, y: 120, w: 22, h: 22, collected: false },
      { id: 's3', x: 860, y: 210, w: 22, h: 22, collected: false }
    ],
    exit: { x: 1120, y: 250, w: 52, h: 74 }
  }
];

// Attach to window
window.LEVELS_DATA = LEVELS_DATA;
