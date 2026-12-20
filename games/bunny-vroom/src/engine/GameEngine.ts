import { CharacterDef } from '../data/characters';
import { getWorldById, StageDef, WorldDef } from '../data/worlds';
import { soundManager } from './SoundManager';
import {
  drawFinishGate,
  drawItemSprite,
  drawMiniStar,
  drawObstacleSprite,
  drawRoadsideProp,
  ItemKind,
  ObstacleKind,
} from './SpriteArtwork';

export interface HudSnapshot {
  progress: number; // 0..1
  distance: number;
  targetDistance: number;
  hearts: number;
  maxHearts: number;
  hasShield: boolean;
  stars: number;
  combo: number;
  boostRemaining: number; // seconds
  magnetRemaining: number; // seconds
  speedRatio: number; // 0..1.6
  isEndless: boolean;
  isPaused: boolean;
}

export interface RunResult {
  cleared: boolean;
  starsCollected: number;
  xpEarned: number;
  distanceReached: number;
  jumpsScored: number;
}

interface TrackObstacle {
  id: number;
  z: number;
  x: number; // -0.78..0.78
  kind: ObstacleKind;
  moveDir: number;
  moveSpeed: number;
  hit: boolean;
  jumpedOver: boolean;
  smashed?: {
    vx: number;
    vy: number;
    sx: number;
    sy: number;
    rot: number;
    size: number;
    life: number;
  };
}

interface TrackItem {
  id: number;
  z: number;
  x: number;
  kind: ItemKind;
  collected: boolean;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  shape: 'circle' | 'star' | 'heart' | 'confetti';
  rot: number;
  vrot: number;
}

interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

interface ProjectedSeg {
  z: number;
  segIdx: number;
  screenX: number;
  screenY: number;
  roadHalfW: number;
  scale: number;
}

const SEG_LEN = 2.0;
const DRAW_DIST = 66;
const CAMERA_H = 1.85;
const CAMERA_DEPTH = 0.88;
const PLAYER_Z_OFFSET = 3.25; // distance in front of camera where car sits

export class GameEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private character: CharacterDef;
  private stage: StageDef;
  private world: WorldDef;
  private easyMode: boolean;

  private onHudUpdate: (hud: HudSnapshot) => void;
  private onRunFinished: (result: RunResult) => void;

  private spriteImg: HTMLImageElement | null = null;
  private spriteLoaded = false;

  private rafId: number | null = null;
  private lastTs = 0;
  private elapsed = 0;
  private hudThrottle = 0;

  // Player state
  private playerZ = 0;
  private playerX = 0; // normalized road X: -0.85 .. +0.85
  private playerVx = 0;
  private speed = 0;
  private jumpY = 0;
  private jumpVy = 0;
  private jumpBufferTimer = 0;
  private squashY = 1;
  private squashX = 1;

  private hearts: number;
  private maxHearts: number;
  private hasShield: boolean;
  private invulnTimer = 0;
  private bumpTimer = 0;
  private boostTimer = 0;
  private magnetTimer = 0;

  private stars = 0;
  private starCombo = 0;
  private starComboTimer = 0;
  private jumpsScored = 0;

  // Track entities
  private obstacles: TrackObstacle[] = [];
  private items: TrackItem[] = [];
  private particles: Particle[] = [];
  private floatingTexts: FloatingText[] = [];
  private nextEntityId = 1;
  private generatedUntilZ = 36;

  // Input state
  private inputLeft = false;
  private inputRight = false;
  private dragTargetX: number | null = null;

  // Lifecycle state
  private paused = false;
  private finished = false;
  private finishCelebrateTimer = 0;
  private finishCleared = false;
  private destroyed = false;

  // Cached screen size
  private viewW = 1024;
  private viewH = 640;

  constructor(opts: {
    canvas: HTMLCanvasElement;
    character: CharacterDef;
    stage: StageDef;
    easyMode: boolean;
    onHudUpdate: (hud: HudSnapshot) => void;
    onRunFinished: (result: RunResult) => void;
  }) {
    this.canvas = opts.canvas;
    const context = this.canvas.getContext('2d');
    if (!context) {
      throw new Error('Could not initialize 2D canvas context');
    }
    this.ctx = context;
    this.character = opts.character;
    this.stage = opts.stage;
    this.world = getWorldById(opts.stage.worldId);
    this.easyMode = opts.easyMode;
    this.onHudUpdate = opts.onHudUpdate;
    this.onRunFinished = opts.onRunFinished;

    this.maxHearts = this.character.stats.maxHearts + (this.easyMode ? 1 : 0);
    this.hearts = this.maxHearts;
    this.hasShield = this.character.stats.startShield;
    this.speed = this.getTargetBaseSpeed() * 0.55;

    this.loadCharacterSprite();
    this.generateTrackAhead(260);
    this.handleResize();
    this.bindKeyboard();
  }

  private getTargetBaseSpeed(): number {
    const base = this.stage.baseSpeed * (this.easyMode ? 0.82 : 1.0);
    if (this.stage.isEndless) {
      return Math.min(34, base + this.playerZ * 0.0025);
    }
    return base;
  }

  private loadCharacterSprite(): void {
    const img = new Image();
    img.src = this.character.backSprite;
    img.onload = () => {
      this.spriteImg = img;
      this.spriteLoaded = true;
    };
  }

  public handleResize = (): void => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = this.canvas.getBoundingClientRect();
    this.viewW = Math.max(320, rect.width || window.innerWidth);
    this.viewH = Math.max(240, rect.height || window.innerHeight);
    this.canvas.width = Math.round(this.viewW * dpr);
    this.canvas.height = Math.round(this.viewH * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  private onKeyDown = (e: KeyboardEvent): void => {
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
      this.inputLeft = true;
      this.dragTargetX = null;
    } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
      this.inputRight = true;
      this.dragTargetX = null;
    } else if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
      e.preventDefault();
      this.triggerJump();
    }
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') this.inputLeft = false;
    else if (e.code === 'ArrowRight' || e.code === 'KeyD') this.inputRight = false;
  };

  private bindKeyboard(): void {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('resize', this.handleResize);
  }

  public setLeftPressed(pressed: boolean): void {
    this.inputLeft = pressed;
    if (pressed) this.dragTargetX = null;
  }

  public setRightPressed(pressed: boolean): void {
    this.inputRight = pressed;
    if (pressed) this.dragTargetX = null;
  }

  public setDragNormalizedX(normX: number | null): void {
    if (normX === null) {
      this.dragTargetX = null;
    } else {
      this.dragTargetX = Math.max(-0.82, Math.min(0.82, normX));
    }
  }

  public triggerJump(): void {
    if (this.paused || this.finished) return;
    soundManager.unlock();
    this.jumpBufferTimer = 0.18; // generous input buffer for 7-year-old
  }

  public setPaused(p: boolean): void {
    this.paused = p;
    this.emitHud();
  }

  public start(): void {
    soundManager.startBgm();
    this.lastTs = performance.now();
    this.emitHud();
    const tick = (ts: number) => {
      if (this.destroyed) return;
      const dt = Math.min(0.05, Math.max(0.001, (ts - this.lastTs) / 1000));
      this.lastTs = ts;
      if (!this.paused) {
        this.update(dt);
      }
      this.render();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  public destroy(): void {
    this.destroyed = true;
    soundManager.stopBgm();
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
    }
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('resize', this.handleResize);
  }

  private curveAt(segIdx: number): number {
    const ci = this.stage.curveIntensity;
    if (segIdx < 16) return 0; // straight calm intro
    if (!this.stage.isEndless && segIdx * SEG_LEN > this.stage.distance - 65) return 0; // straight into finish gate!
    return (
      (Math.sin(segIdx * 0.042) * 0.65 + Math.sin(segIdx * 0.017 + 1.2) * 0.45) *
      ci
    );
  }

  private hillAt(segIdx: number): number {
    if (segIdx < 12) return 0;
    return Math.sin(segIdx * 0.06) * 0.6 * this.stage.hillIntensity;
  }

  private generateTrackAhead(targetZ: number): void {
    const lanes = [-0.62, 0, 0.62];
    const interval = this.stage.obstacleInterval * (this.easyMode ? 1.22 : 1.0);
    const maxZ = this.stage.isEndless ? targetZ : Math.min(targetZ, this.stage.distance - 48);

    while (this.generatedUntilZ < maxZ) {
      const z = this.generatedUntilZ;
      const roll = Math.random();

      // Always keep patterns 100% fair and kid-readable!
      if (roll < 0.24) {
        // Jumpable log in 1 or 2 lanes with inviting golden stars right over it!
        const lane = lanes[Math.floor(Math.random() * lanes.length)];
        this.obstacles.push({
          id: this.nextEntityId++,
          z,
          x: lane,
          kind: 'log',
          moveDir: 0,
          moveSpeed: 0,
          hit: false,
          jumpedOver: false,
        });
        // Trail of 3 stars leading over the log
        for (let s = -1; s <= 1; s++) {
          this.items.push({
            id: this.nextEntityId++,
            z: z + s * 6.5,
            x: lane,
            kind: 'star',
            collected: false,
          });
        }
      } else if (roll < 0.50) {
        // Puddle / ice hole in 1 lane + safe star line in an open lane
        const blockedIdx = Math.floor(Math.random() * 3);
        const safeIdx = (blockedIdx + 1 + Math.floor(Math.random() * 2)) % 3;
        this.obstacles.push({
          id: this.nextEntityId++,
          z,
          x: lanes[blockedIdx],
          kind: 'puddle',
          moveDir: 0,
          moveSpeed: 0,
          hit: false,
          jumpedOver: false,
        });
        for (let s = 0; s < 3; s++) {
          this.items.push({
            id: this.nextEntityId++,
            z: z - 8 + s * 7.5,
            x: lanes[safeIdx],
            kind: 'star',
            collected: false,
          });
        }
      } else if (roll < 0.78) {
        // Tall cute rock/snowman/cookie in 1 lane (or rarely 2 lanes later, always leaving >=1 open lane)
        const openIdx = Math.floor(Math.random() * 3);
        const doubleBlock = !this.easyMode && z > 180 && Math.random() < 0.32;
        for (let i = 0; i < 3; i++) {
          if (i === openIdx) continue;
          if (!doubleBlock && i === (openIdx + 2) % 3) continue;
          this.obstacles.push({
            id: this.nextEntityId++,
            z,
            x: lanes[i],
            kind: 'rock',
            moveDir: 0,
            moveSpeed: 0,
            hit: false,
            jumpedOver: false,
          });
        }
        // Stars guiding the child smoothly into the open lane!
        for (let s = 0; s < 3; s++) {
          this.items.push({
            id: this.nextEntityId++,
            z: z - 10 + s * 7.5,
            x: lanes[openIdx],
            kind: 'star',
            collected: false,
          });
        }
      } else if (Math.random() < this.stage.movingObstacleChance) {
        // Cute slow moving friend (waddling duck / rolling snowball / beach crab)
        const startLeft = Math.random() < 0.5;
        this.obstacles.push({
          id: this.nextEntityId++,
          z,
          x: startLeft ? -0.62 : 0.62,
          kind: 'moving',
          moveDir: startLeft ? 1 : -1,
          moveSpeed: 0.34,
          hit: false,
          jumpedOver: false,
        });
      } else {
        // Bonus Star Rainbow Arc (pure fun!)
        const lane = lanes[Math.floor(Math.random() * 3)];
        for (let s = 0; s < 4; s++) {
          this.items.push({
            id: this.nextEntityId++,
            z: z - 6 + s * 6,
            x: lane,
            kind: 'star',
            collected: false,
          });
        }
      }

      // Periodically spawn super-fun powerups (Rainbow Booster, Magnet Balloon, Heart Candy)
      const pRoll = Math.random();
      if (pRoll < 0.14) {
        const lane = lanes[Math.floor(Math.random() * 3)];
        this.items.push({
          id: this.nextEntityId++,
          z: z + interval * 0.48,
          x: lane,
          kind: 'rainbow',
          collected: false,
        });
      } else if (pRoll < 0.24) {
        const lane = lanes[Math.floor(Math.random() * 3)];
        this.items.push({
          id: this.nextEntityId++,
          z: z + interval * 0.48,
          x: lane,
          kind: 'magnet',
          collected: false,
        });
      } else if (pRoll < 0.31) {
        const lane = lanes[Math.floor(Math.random() * 3)];
        this.items.push({
          id: this.nextEntityId++,
          z: z + interval * 0.48,
          x: lane,
          kind: 'heart',
          collected: false,
        });
      }

      this.generatedUntilZ += interval * (0.88 + Math.random() * 0.24);
    }
  }

  private update(dt: number): void {
    this.elapsed += dt;

    // Celebration phase after finish / gentle stop
    if (this.finished) {
      this.finishCelebrateTimer -= dt;
      if (this.finishCleared) {
        this.speed = Math.max(6, this.speed * (1 - dt * 1.4));
        this.playerZ += this.speed * dt;
        // Occasional celebratory fireworks particles
        if (Math.random() < dt * 18) {
          this.spawnConfetti(
            this.viewW * (0.2 + Math.random() * 0.6),
            this.viewH * (0.18 + Math.random() * 0.35),
            6
          );
        }
      }
      this.updateParticles(dt);
      this.updateFloatingTexts(dt);
      if (this.finishCelebrateTimer <= 0) {
        this.finishCelebrateTimer = 9999; // fire callback once
        soundManager.stopBgm();
        const starXp = Math.round(this.stars * 2 * this.character.stats.starExpMultiplier);
        const clearBonus = this.finishCleared ? this.stage.clearXpBonus : 0;
        const endlessBonus = this.stage.isEndless ? Math.floor(this.playerZ / 35) : 0;
        this.onRunFinished({
          cleared: this.finishCleared,
          starsCollected: this.stars,
          xpEarned: starXp + clearBonus + endlessBonus,
          distanceReached: Math.round(this.playerZ),
          jumpsScored: this.jumpsScored,
        });
      }
      return;
    }

    // Timers
    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.bumpTimer > 0) this.bumpTimer = Math.max(0, this.bumpTimer - dt);
    if (this.boostTimer > 0) this.boostTimer = Math.max(0, this.boostTimer - dt);
    if (this.magnetTimer > 0) this.magnetTimer = Math.max(0, this.magnetTimer - dt);
    if (this.starComboTimer > 0) {
      this.starComboTimer -= dt;
      if (this.starComboTimer <= 0) this.starCombo = 0;
    }

    // Forward speed calculation
    const targetBase = this.getTargetBaseSpeed();
    const desiredSpeed =
      this.boostTimer > 0
        ? targetBase * 1.52
        : this.bumpTimer > 0
          ? targetBase * 0.42
          : targetBase;
    this.speed += (desiredSpeed - this.speed) * Math.min(1, dt * 4.5);
    this.playerZ += this.speed * dt;

    // Endless track streaming
    if (this.playerZ + 220 > this.generatedUntilZ) {
      this.generateTrackAhead(this.playerZ + 260);
    }

    // Steering physics (smooth & super responsive for 7-year-old)
    const steerAccel = this.world.isIcy && !this.character.stats.iceGrip ? 8.5 : 16.0;
    const steerDamp = this.world.isIcy && !this.character.stats.iceGrip ? 5.2 : 11.5;
    const maxSteerVx = 1.68;

    if (this.dragTargetX !== null) {
      const diff = this.dragTargetX - this.playerX;
      this.playerVx = Math.max(-maxSteerVx * 1.3, Math.min(maxSteerVx * 1.3, diff * 10));
    } else {
      const dir = (this.inputRight ? 1 : 0) - (this.inputLeft ? 1 : 0);
      if (dir !== 0) {
        this.playerVx += dir * steerAccel * dt;
        this.playerVx = Math.max(-maxSteerVx, Math.min(maxSteerVx, this.playerVx));
      } else {
        this.playerVx *= Math.max(0, 1 - steerDamp * dt);
        if (Math.abs(this.playerVx) < 0.02) this.playerVx = 0;
      }
    }

    // Gentle curve drift sensation (very mild so a 7-year-old never feels pushed unfairly)
    const curSeg = Math.floor(this.playerZ / SEG_LEN);
    const curvePush = this.curveAt(curSeg) * 0.09 * (this.speed / 24);
    this.playerX += (this.playerVx - curvePush) * dt;
    if (this.playerX < -0.84) {
      this.playerX = -0.84;
      this.playerVx = Math.max(0, this.playerVx);
    } else if (this.playerX > 0.84) {
      this.playerX = 0.84;
      this.playerVx = Math.min(0, this.playerVx);
    }

    // Jump physics with buffered input
    if (this.jumpBufferTimer > 0) {
      this.jumpBufferTimer -= dt;
      if (this.jumpY <= 0.01) {
        this.jumpVy = 6.9 * this.character.stats.jumpMultiplier;
        this.jumpBufferTimer = 0;
        this.squashX = 0.84;
        this.squashY = 1.22;
        soundManager.playJump();
      }
    }

    if (this.jumpY > 0 || this.jumpVy !== 0) {
      const prevY = this.jumpY;
      this.jumpY += this.jumpVy * dt;
      // Slightly floatier lunar/fairy feel for Luna during boost!
      const gravity =
        this.character.id === 'luna' && this.boostTimer > 0 ? 15.5 : 19.5;
      this.jumpVy -= gravity * dt;
      if (this.jumpY <= 0) {
        this.jumpY = 0;
        this.jumpVy = 0;
        if (prevY > 0.05) {
          this.squashX = 1.18;
          this.squashY = 0.84;
        }
      }
    }

    // Spring squash-and-stretch back to (1, 1)
    this.squashX += (1 - this.squashX) * Math.min(1, dt * 12);
    this.squashY += (1 - this.squashY) * Math.min(1, dt * 12);

    // Update moving obstacles & smashed flying obstacles
    const playerWorldZ = this.playerZ + PLAYER_Z_OFFSET;
    for (const obs of this.obstacles) {
      if (obs.smashed) {
        obs.smashed.sx += obs.smashed.vx * dt;
        obs.smashed.sy += obs.smashed.vy * dt;
        obs.smashed.vy += 900 * dt;
        obs.smashed.rot += 11 * dt;
        obs.smashed.life -= dt;
        continue;
      }
      if (obs.kind === 'moving' && !obs.hit) {
        obs.x += obs.moveDir * obs.moveSpeed * dt;
        if (obs.x > 0.72) {
          obs.x = 0.72;
          obs.moveDir = -1;
        } else if (obs.x < -0.72) {
          obs.x = -0.72;
          obs.moveDir = 1;
        }
      }

      // Collision check against player
      const dz = obs.z - playerWorldZ;
      if (!obs.hit && dz < 1.35 && dz > -1.35) {
        const dx = Math.abs(obs.x - this.playerX);
        const hitHalfW = obs.kind === 'log' ? 0.33 : 0.25;
        if (dx < hitHalfW) {
          const canJumpOver =
            obs.kind === 'puddle' || obs.kind === 'log' || obs.kind === 'moving';
          const clearedByJump =
            (obs.kind === 'puddle' && this.jumpY > 0.22) ||
            (obs.kind === 'log' && this.jumpY > 0.36) ||
            (obs.kind === 'moving' && this.jumpY > 0.45);

          if (canJumpOver && clearedByJump) {
            if (!obs.jumpedOver) {
              obs.jumpedOver = true;
              this.jumpsScored++;
              this.stars += 2;
              soundManager.playJumpBonus();
              this.spawnFloatingText(
                this.getPlayerScreenX(),
                this.getPlayerScreenY() - 120,
                '점프 멋져! +2 ⭐',
                '#FDE047'
              );
              this.spawnBurst(this.getPlayerScreenX(), this.getPlayerScreenY() - 50, '#FDE047', 8, 'star');
            }
          } else if (this.boostTimer > 0) {
            // Rainbow Boost smashes obstacles away in hilarious cartoon style!
            obs.hit = true;
            soundManager.playSmash();
            const px = this.getPlayerScreenX();
            const py = this.getPlayerScreenY() - 30;
            obs.smashed = {
              sx: px,
              sy: py,
              vx: (obs.x >= this.playerX ? 1 : -1) * (240 + Math.random() * 180),
              vy: -480 - Math.random() * 180,
              rot: 0,
              size: 74,
              life: 1.1,
            };
            this.stars += 1;
            this.spawnBurst(px, py, '#F472B6', 12, 'star');
            this.spawnFloatingText(px, py - 55, '팡! 날아갔다! ⭐', '#F472B6');
          } else if (this.invulnTimer <= 0) {
            obs.hit = true;
            this.handleObstacleBump();
          }
        }
      }
    }

    // Update & collect items (with magnet pull!)
    const magnetActive = this.magnetTimer > 0;
    const pickupWidth = (magnetActive ? 0.85 : 0.36) + this.character.stats.magnetBonus;
    for (const item of this.items) {
      if (item.collected) continue;
      const dz = item.z - playerWorldZ;

      // Magnet visually pulls nearby stars smoothly toward the car!
      if (magnetActive && item.kind === 'star' && dz > -1 && dz < 22) {
        item.x += (this.playerX - item.x) * Math.min(1, dt * 8);
      }

      if (dz < 2.2 && dz > -2.0 && Math.abs(item.x - this.playerX) < pickupWidth) {
        item.collected = true;
        this.collectItem(item);
      }
    }

    // Prune passed entities
    this.obstacles = this.obstacles.filter(
      (o) => (o.smashed ? o.smashed.life > 0 : o.z > this.playerZ - 10)
    );
    this.items = this.items.filter((it) => !it.collected && it.z > this.playerZ - 10);

    // Character trail particles
    this.emitCharacterTrail(dt);
    this.updateParticles(dt);
    this.updateFloatingTexts(dt);

    // Check finish gate
    if (!this.stage.isEndless && this.playerZ >= this.stage.distance) {
      this.finished = true;
      this.finishCleared = true;
      this.finishCelebrateTimer = 1.65;
      soundManager.playClearFanfare();
      this.spawnConfetti(this.viewW * 0.5, this.viewH * 0.35, 36);
      this.spawnFloatingText(this.viewW * 0.5, this.viewH * 0.34, '🎉 도착! 최고야! 🎉', '#FDE047');
      this.emitHud();
      return;
    }

    // Periodic HUD update to React (~15Hz)
    this.hudThrottle += dt;
    if (this.hudThrottle >= 0.065) {
      this.hudThrottle = 0;
      this.emitHud();
    }
  }

  private handleObstacleBump(): void {
    const px = this.getPlayerScreenX();
    const py = this.getPlayerScreenY() - 55;

    if (this.hasShield) {
      this.hasShield = false;
      this.invulnTimer = 1.6;
      soundManager.playSmash();
      this.spawnBurst(px, py, '#60A5FA', 14, 'star');
      this.spawnFloatingText(px, py - 45, '보호막이 막아줬어! 🛡️', '#38BDF8');
      this.emitHud();
      return;
    }

    this.hearts = Math.max(0, this.hearts - 1);
    this.invulnTimer = 1.75;
    this.bumpTimer = 0.7;
    this.starCombo = 0;
    this.squashX = 1.24;
    this.squashY = 0.78;
    soundManager.playBump();
    this.spawnBurst(px, py, '#FBBF24', 10, 'star');
    this.spawnFloatingText(px, py - 45, '앗! 뿅!', '#FB7185');
    this.emitHud();

    if (this.hearts <= 0) {
      // Gentle kid-friendly stop (never harsh game over!)
      this.finished = true;
      this.finishCleared = false;
      this.finishCelebrateTimer = 1.05;
      this.spawnFloatingText(
        this.viewW * 0.5,
        this.viewH * 0.42,
        '조금만 쉬었다 다시 가자!',
        '#FFFBEB'
      );
    }
  }

  private collectItem(item: TrackItem): void {
    const px = this.getPlayerScreenX();
    const py = this.getPlayerScreenY() - 75;

    if (item.kind === 'star') {
      this.stars += 1;
      soundManager.playStar(this.starCombo);
      this.starCombo = Math.min(12, this.starCombo + 1);
      this.starComboTimer = 1.8;
      this.spawnBurst(px, py, '#FDE047', 6, 'star');
      if (this.starCombo >= 4 && this.starCombo % 3 === 1) {
        this.spawnFloatingText(px, py - 24, `반짝 콤보 x${this.starCombo}! ✨`, '#FDE047');
      }
    } else if (item.kind === 'rainbow') {
      this.boostTimer = 4.2 + this.character.stats.boostDurationBonus;
      soundManager.playRainbowBoost();
      this.spawnConfetti(px, py, 20);
      this.spawnFloatingText(px, py - 35, '무지개 부스터! 🌈', '#F472B6');
    } else if (item.kind === 'magnet') {
      this.magnetTimer = 6.5;
      soundManager.playMagnet();
      this.spawnBurst(px, py, '#38BDF8', 12, 'star');
      this.spawnFloatingText(px, py - 35, '반짝 자석 ON! 🧲', '#38BDF8');
    } else if (item.kind === 'heart') {
      if (this.hearts < this.maxHearts) {
        this.hearts += 1;
        this.spawnFloatingText(px, py - 35, '하트 뿅! 회복 💗', '#FB7185');
      } else {
        this.stars += 3;
        this.spawnFloatingText(px, py - 35, '하트 보너스 +3 ⭐', '#FB7185');
      }
      soundManager.playHeal();
      this.spawnBurst(px, py, '#FB7185', 10, 'heart');
    }
    this.emitHud();
  }

  private emitCharacterTrail(dt: number): void {
    const rate = this.boostTimer > 0 ? 45 : 14;
    if (Math.random() > dt * rate) return;

    const px = this.getPlayerScreenX();
    const py = this.getPlayerScreenY() - 14 - this.jumpY * 56;
    const spreadX = (Math.random() - 0.5) * 44;

    if (this.boostTimer > 0) {
      const colors = ['#FB7185', '#FBBF24', '#4ADE80', '#38BDF8', '#A78BFA'];
      this.particles.push({
        x: px + spreadX,
        y: py,
        vx: (Math.random() - 0.5) * 40,
        vy: 55 + Math.random() * 60,
        size: 8 + Math.random() * 8,
        life: 0.45,
        maxLife: 0.45,
        color: colors[Math.floor(Math.random() * colors.length)],
        shape: 'star',
        rot: Math.random() * Math.PI,
        vrot: 4,
      });
      return;
    }

    const t = this.character.trailType;
    const cfg: Record<
      typeof t,
      { colors: string[]; shape: Particle['shape'] }
    > = {
      carrot: { colors: ['#FB923C', '#4ADE80', '#FDE047'], shape: 'circle' },
      snow: { colors: ['#FFFFFF', '#BAE6FD', '#7DD3FC'], shape: 'star' },
      heart: { colors: ['#FB7185', '#F9A8D4', '#FFF1F2'], shape: 'heart' },
      cloud: { colors: ['#FFFFFF', '#DBEAFE', '#BAE6FD'], shape: 'circle' },
      star: { colors: ['#FDE047', '#C4B5FD', '#38BDF8'], shape: 'star' },
      rainbow: {
        colors: ['#FB7185', '#FDE047', '#4ADE80', '#38BDF8', '#C084FC'],
        shape: 'heart',
      },
    };
    const chosen = cfg[t];
    this.particles.push({
      x: px + spreadX,
      y: py,
      vx: (Math.random() - 0.5) * 24,
      vy: 30 + Math.random() * 35,
      size: 6 + Math.random() * 5,
      life: 0.48,
      maxLife: 0.48,
      color: chosen.colors[Math.floor(Math.random() * chosen.colors.length)],
      shape: chosen.shape,
      rot: Math.random() * Math.PI,
      vrot: 3,
    });
  }

  private spawnBurst(
    x: number,
    y: number,
    color: string,
    count: number,
    shape: Particle['shape']
  ): void {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 70 + Math.random() * 140;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 45,
        size: 7 + Math.random() * 6,
        life: 0.55 + Math.random() * 0.2,
        maxLife: 0.75,
        color,
        shape,
        rot: Math.random() * Math.PI,
        vrot: (Math.random() - 0.5) * 8,
      });
    }
  }

  private spawnConfetti(x: number, y: number, count: number): void {
    const colors = ['#FB7185', '#FBBF24', '#4ADE80', '#38BDF8', '#A78BFA', '#FB923C'];
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 90 + Math.random() * 220;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 120,
        size: 7 + Math.random() * 6,
        life: 0.9 + Math.random() * 0.5,
        maxLife: 1.4,
        color: colors[i % colors.length],
        shape: i % 3 === 0 ? 'star' : 'confetti',
        rot: Math.random() * Math.PI,
        vrot: (Math.random() - 0.5) * 12,
      });
    }
  }

  private spawnFloatingText(x: number, y: number, text: string, color: string): void {
    this.floatingTexts.push({
      x,
      y,
      text,
      color,
      life: 1.0,
      maxLife: 1.0,
    });
  }

  private updateParticles(dt: number): void {
    for (const p of this.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.shape === 'confetti') p.vy += 260 * dt;
      p.rot += p.vrot * dt;
      p.life -= dt;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
  }

  private updateFloatingTexts(dt: number): void {
    for (const ft of this.floatingTexts) {
      ft.y -= 52 * dt;
      ft.life -= dt;
    }
    this.floatingTexts = this.floatingTexts.filter((ft) => ft.life > 0);
  }

  private getHorizonY(): number {
    return this.viewH * 0.4;
  }

  private getPlayerScreenY(): number {
    const scale = CAMERA_DEPTH / PLAYER_Z_OFFSET;
    return this.getHorizonY() + CAMERA_H * scale * this.viewH * 0.96;
  }

  private getPlayerRoadHalfW(): number {
    const scale = CAMERA_DEPTH / PLAYER_Z_OFFSET;
    return this.viewW * 0.94 * scale;
  }

  private getPlayerScreenX(): number {
    const halfW = this.viewW * 0.5;
    const roadHalfW = this.getPlayerRoadHalfW();
    const camShift = -this.playerX * 0.16 * roadHalfW;
    return halfW + camShift + this.playerX * roadHalfW;
  }

  private emitHud(): void {
    const progress = this.stage.isEndless
      ? (this.playerZ % 500) / 500
      : Math.min(1, this.playerZ / this.stage.distance);
    this.onHudUpdate({
      progress,
      distance: Math.round(this.playerZ),
      targetDistance: this.stage.distance,
      hearts: this.hearts,
      maxHearts: this.maxHearts,
      hasShield: this.hasShield,
      stars: this.stars,
      combo: this.starCombo,
      boostRemaining: this.boostTimer,
      magnetRemaining: this.magnetTimer,
      speedRatio: this.speed / this.stage.baseSpeed,
      isEndless: Boolean(this.stage.isEndless),
      isPaused: this.paused,
    });
  }

  // ==================== RENDERING (Antarctic Adventure Pseudo-3D 2D) ====================
  private render(): void {
    const ctx = this.ctx;
    const w = this.viewW;
    const h = this.viewH;
    const horizonY = this.getHorizonY();
    const pal = this.world.palette;

    // 1. Sky gradient
    const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY + 24);
    skyGrad.addColorStop(0, pal.skyTop);
    skyGrad.addColorStop(1, pal.skyBottom);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, horizonY + 30);

    // 2. Cute Sun / Aurora / Sky Stars + Drifting Clouds + Parallax Hills
    const curSegFloat = this.playerZ / SEG_LEN;
    const skyParallax = Math.sin(curSegFloat * 0.042) * 32 * this.stage.curveIntensity;
    this.renderSkyDecor(ctx, w, horizonY, skyParallax);

    // 3. Build Pseudo-3D segment projection table (near -> far)
    const baseSeg = Math.floor(this.playerZ / SEG_LEN);
    const segFrac = (this.playerZ - baseSeg * SEG_LEN) / SEG_LEN;
    const proj: ProjectedSeg[] = [];

    let dx = 0;
    let xOff = 0;
    let yHill = 0;

    for (let n = 0; n <= DRAW_DIST; n++) {
      const segIdx = baseSeg + n;
      const distAhead = (n - segFrac) * SEG_LEN + 1.4;
      const z = Math.max(0.9, distAhead);
      const scale = CAMERA_DEPTH / z;

      const curve = this.curveAt(segIdx);
      dx += curve * 0.014;
      xOff += dx;
      yHill = this.hillAt(segIdx);

      const roadHalfW = w * 0.94 * scale;
      const camShift = -this.playerX * 0.16 * roadHalfW;
      const screenX = w * 0.5 + camShift + xOff * roadHalfW * 0.65;
      const screenY =
        horizonY + (CAMERA_H - yHill * 0.45) * scale * h * 0.96;

      proj.push({
        z: segIdx * SEG_LEN,
        segIdx,
        screenX,
        screenY,
        roadHalfW,
        scale,
      });
    }

    // 4. Fill base ground below horizon
    ctx.fillStyle = pal.grassDark;
    ctx.fillRect(0, horizonY, w, h - horizonY);

    // Pre-bucket entities by segment index for clean far->near Painter's Algorithm!
    const obsBySeg = new Map<number, TrackObstacle[]>();
    for (const o of this.obstacles) {
      if (o.smashed) continue;
      const sIdx = Math.floor(o.z / SEG_LEN);
      if (sIdx >= baseSeg && sIdx < baseSeg + DRAW_DIST) {
        let arr = obsBySeg.get(sIdx);
        if (!arr) {
          arr = [];
          obsBySeg.set(sIdx, arr);
        }
        arr.push(o);
      }
    }

    const itemBySeg = new Map<number, TrackItem[]>();
    for (const it of this.items) {
      if (it.collected) continue;
      const sIdx = Math.floor(it.z / SEG_LEN);
      if (sIdx >= baseSeg && sIdx < baseSeg + DRAW_DIST) {
        let arr = itemBySeg.get(sIdx);
        if (!arr) {
          arr = [];
          itemBySeg.set(sIdx, arr);
        }
        arr.push(it);
      }
    }

    const finishSegIdx = this.stage.isEndless
      ? -999
      : Math.floor(this.stage.distance / SEG_LEN);

    // 5. Draw road segments & roadside props & entities (FAR -> NEAR)
    for (let n = DRAW_DIST - 1; n >= 0; n--) {
      const pFar = proj[n + 1];
      const pNear = proj[n];

      // Skip if off-bottom or flipped
      if (pNear.screenY < horizonY - 2) continue;

      const stripe = Math.floor(pNear.segIdx / 3) % 2 === 0;

      // Ground band (grass / snow / sand / clouds)
      ctx.fillStyle = stripe ? pal.grassLight : pal.grassDark;
      ctx.fillRect(
        0,
        Math.floor(pFar.screenY),
        w,
        Math.ceil(pNear.screenY - pFar.screenY) + 1.5
      );

      // Cute rumble curbs (left & right stripes)
      const curbNear = pNear.roadHalfW * 1.13;
      const curbFar = pFar.roadHalfW * 1.13;
      ctx.fillStyle = stripe ? pal.rumbleLight : pal.rumbleDark;
      this.drawTrap(
        ctx,
        pFar.screenX,
        pFar.screenY,
        curbFar,
        pNear.screenX,
        pNear.screenY,
        curbNear
      );

      // Main road surface
      ctx.fillStyle = stripe ? pal.roadLight : pal.roadDark;
      this.drawTrap(
        ctx,
        pFar.screenX,
        pFar.screenY,
        pFar.roadHalfW,
        pNear.screenX,
        pNear.screenY,
        pNear.roadHalfW
      );

      // Two crisp dashed 3-lane dividers
      if (stripe) {
        ctx.fillStyle = pal.laneLine;
        for (const laneFrac of [-0.33, 0.33]) {
          const lineWFar = Math.max(1, pFar.roadHalfW * 0.025);
          const lineWNear = Math.max(1.5, pNear.roadHalfW * 0.025);
          this.drawTrap(
            ctx,
            pFar.screenX + pFar.roadHalfW * laneFrac,
            pFar.screenY,
            lineWFar,
            pNear.screenX + pNear.roadHalfW * laneFrac,
            pNear.screenY,
            lineWNear
          );
        }
      }

      // Checkered finish line on the road surface
      if (pNear.segIdx === finishSegIdx) {
        const squares = 10;
        for (let sq = 0; sq < squares; sq++) {
          ctx.fillStyle = sq % 2 === 0 ? '#1E293B' : '#FFFFFF';
          const t0 = -1 + (sq * 2) / squares;
          const t1 = -1 + ((sq + 1) * 2) / squares;
          ctx.beginPath();
          ctx.moveTo(pFar.screenX + pFar.roadHalfW * t0, pFar.screenY);
          ctx.lineTo(pFar.screenX + pFar.roadHalfW * t1, pFar.screenY);
          ctx.lineTo(pNear.screenX + pNear.roadHalfW * t1, pNear.screenY);
          ctx.lineTo(pNear.screenX + pNear.roadHalfW * t0, pNear.screenY);
          ctx.closePath();
          ctx.fill();
        }
      }

      // Roadside storybook props every 5 segments
      if (pNear.segIdx > 4 && pNear.segIdx % 5 === 0) {
        const propSize = pNear.roadHalfW * 0.56;
        const leftX = pNear.screenX - pNear.roadHalfW * 1.62;
        const rightX = pNear.screenX + pNear.roadHalfW * 1.62;
        drawRoadsideProp(ctx, this.world.propType, leftX, pNear.screenY, propSize, pNear.segIdx);
        drawRoadsideProp(
          ctx,
          this.world.propType,
          rightX,
          pNear.screenY,
          propSize,
          pNear.segIdx + 1
        );
      }

      // Finish Gate Arch!
      if (pNear.segIdx === finishSegIdx) {
        drawFinishGate(ctx, pNear.screenX, pNear.screenY, pNear.roadHalfW, this.world.goalLabel);
      }

      // Obstacles in this segment
      const segObs = obsBySeg.get(pNear.segIdx);
      if (segObs) {
        for (const obs of segObs) {
          const f = Math.max(0, Math.min(1, (obs.z - pNear.z) / SEG_LEN));
          const sx = pNear.screenX + (pFar.screenX - pNear.screenX) * f;
          const sy = pNear.screenY + (pFar.screenY - pNear.screenY) * f;
          const rhw = pNear.roadHalfW + (pFar.roadHalfW - pNear.roadHalfW) * f;
          const objX = sx + obs.x * rhw;
          const obsW = rhw * (obs.kind === 'log' ? 0.56 : 0.44);
          drawObstacleSprite(ctx, obs.kind, this.world.obstacleStyle, objX, sy, obsW, this.elapsed);
        }
      }

      // Items in this segment
      const segItems = itemBySeg.get(pNear.segIdx);
      if (segItems) {
        for (const it of segItems) {
          const f = Math.max(0, Math.min(1, (it.z - pNear.z) / SEG_LEN));
          const sx = pNear.screenX + (pFar.screenX - pNear.screenX) * f;
          const sy = pNear.screenY + (pFar.screenY - pNear.screenY) * f;
          const rhw = pNear.roadHalfW + (pFar.roadHalfW - pNear.roadHalfW) * f;
          const itX = sx + it.x * rhw;
          const itSize = rhw * (it.kind === 'star' ? 0.25 : 0.31);
          drawItemSprite(ctx, it.kind, itX, sy, itSize, this.elapsed);
        }
      }
    }

    // 6. Trail particles behind the car
    this.renderParticles(ctx);

    // 7. Player 2D Character & Car Sprite!
    this.renderPlayer(ctx);

    // 8. Smashed flying obstacles (spinning playfully over the car)
    for (const obs of this.obstacles) {
      if (!obs.smashed) continue;
      ctx.save();
      ctx.translate(obs.smashed.sx, obs.smashed.sy);
      ctx.rotate(obs.smashed.rot);
      ctx.globalAlpha = Math.max(0, obs.smashed.life);
      drawObstacleSprite(ctx, obs.kind, this.world.obstacleStyle, 0, 0, obs.smashed.size, this.elapsed);
      ctx.restore();
    }

    // 9. Rainbow Boost Screen Speed-Lines!
    if (this.boostTimer > 0) {
      this.renderBoostSpeedLines(ctx, w, h);
    }

    // 10. Floating cute popup texts
    this.renderFloatingTexts(ctx);
  }

  private renderSkyDecor(
    ctx: CanvasRenderingContext2D,
    w: number,
    horizonY: number,
    parallax: number
  ): void {
    const pal = this.world.palette;

    // Smiling warm sun
    const sunX = w * 0.82 - parallax * 0.35;
    const sunY = horizonY * 0.34;
    const sunR = Math.min(w, this.viewH) * 0.062;
    ctx.save();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.beginPath();
    ctx.arc(sunX, sunY, sunR * 1.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = pal.sunColor;
    ctx.beginPath();
    ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Antarctic Aurora Ribbon!
    if (this.world.id === 'antarctic' || this.world.id === 'sky') {
      ctx.save();
      ctx.globalAlpha = 0.28;
      const grad = ctx.createLinearGradient(0, 0, w, 0);
      grad.addColorStop(0, '#38BDF8');
      grad.addColorStop(0.5, '#A78BFA');
      grad.addColorStop(1, '#F472B6');
      ctx.strokeStyle = grad;
      ctx.lineWidth = 22;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let x = 0; x <= w; x += 40) {
        const y =
          horizonY * 0.32 +
          Math.sin(x * 0.008 + this.elapsed * 0.9) * 18;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.restore();
    }

    // Fluffy drifting storybook clouds (separate subpaths so no notch artifacts!)
    ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
    for (let i = 0; i < 5; i++) {
      const cx =
        (((i * 0.24 * w + this.elapsed * (8 + i * 2) - parallax * 0.4) % (w + 180)) +
          (w + 180)) %
          (w + 180) -
        90;
      const cy = horizonY * (0.2 + (i % 3) * 0.16);
      const r = 20 + (i % 3) * 8;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx - r * 0.85, cy + r * 0.22, r * 0.72, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx + r * 0.85, cy + r * 0.22, r * 0.72, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.roundRect(cx - r * 1.1, cy + r * 0.18, r * 2.2, r * 0.76, r * 0.35);
      ctx.fill();
    }

    // Distant rounded storybook hills (2 layers)
    this.drawHills(ctx, w, horizonY, pal.hillFar, 0.16 * this.viewH, 0.0045, parallax * 0.55);
    this.drawHills(ctx, w, horizonY, pal.hillNear, 0.095 * this.viewH, 0.007, parallax * 0.9);
  }

  private drawHills(
    ctx: CanvasRenderingContext2D,
    w: number,
    horizonY: number,
    color: string,
    amp: number,
    freq: number,
    offset: number
  ): void {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, horizonY + 8);
    for (let x = 0; x <= w + 24; x += 24) {
      const h =
        Math.abs(Math.sin((x + offset) * freq)) * amp +
        Math.abs(Math.cos((x + offset) * freq * 0.55)) * amp * 0.35;
      ctx.lineTo(x, horizonY - h + 8);
    }
    ctx.lineTo(w, horizonY + 8);
    ctx.closePath();
    ctx.fill();
  }

  private drawTrap(
    ctx: CanvasRenderingContext2D,
    x1: number,
    y1: number,
    hw1: number,
    x2: number,
    y2: number,
    hw2: number
  ): void {
    // Overlap y2 slightly (+1.4px) to eliminate 1px subpixel hairline seams between road slices
    const y2Pad = y2 + 1.4;
    ctx.beginPath();
    ctx.moveTo(x1 - hw1, y1);
    ctx.lineTo(x1 + hw1, y1);
    ctx.lineTo(x2 + hw2, y2Pad);
    ctx.lineTo(x2 - hw2, y2Pad);
    ctx.closePath();
    ctx.fill();
  }

  private renderPlayer(ctx: CanvasRenderingContext2D): void {
    const px = this.getPlayerScreenX();
    const groundY = this.getPlayerScreenY();
    const jumpPixels = this.jumpY * (this.viewH * 0.115);

    // Base size scales nicely with tablet landscape height
    const baseSize = Math.min(this.viewW * 0.22, this.viewH * 0.31);

    // 1. Ground shadow (stays on road while car jumps — essential Antarctic Adventure depth cue!)
    const shadowScale = Math.max(0.45, 1 - this.jumpY * 0.28);
    ctx.save();
    ctx.fillStyle = 'rgba(30, 41, 59, 0.28)';
    ctx.beginPath();
    ctx.ellipse(
      px,
      groundY + 4,
      baseSize * 0.39 * shadowScale,
      baseSize * 0.11 * shadowScale,
      0,
      0,
      Math.PI * 2
    );
    ctx.fill();
    ctx.restore();

    // 2. Bouncy driving animation + steering lean + blink on invuln
    const bounce =
      this.jumpY > 0.01 ? 0 : Math.sin(this.playerZ * 0.95) * 3.2;
    const tilt = this.playerVx * 0.075;
    const blinkHide =
      this.invulnTimer > 0 && Math.floor(this.invulnTimer * 14) % 2 === 0;

    ctx.save();
    ctx.translate(px, groundY - jumpPixels + bounce);

    // Rainbow Boost Glow Aura behind car
    if (this.boostTimer > 0) {
      const auraR = baseSize * (0.58 + Math.sin(this.elapsed * 18) * 0.05);
      const aura = ctx.createRadialGradient(0, -baseSize * 0.42, auraR * 0.2, 0, -baseSize * 0.42, auraR);
      aura.addColorStop(0, 'rgba(254, 240, 138, 0.72)');
      aura.addColorStop(0.55, 'rgba(244, 114, 182, 0.35)');
      aura.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, -baseSize * 0.42, auraR, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.rotate(tilt);
    ctx.scale(this.squashX, this.squashY);

    if (blinkHide) {
      ctx.globalAlpha = 0.55;
    }

    // Draw our bespoke 2D kawaii rear-view character illustration!
    if (this.spriteLoaded && this.spriteImg) {
      ctx.drawImage(
        this.spriteImg,
        -baseSize * 0.5,
        -baseSize * 0.93,
        baseSize,
        baseSize
      );
    } else {
      // Crisp fallback while image loads
      ctx.fillStyle = this.character.primaryColor;
      ctx.beginPath();
      ctx.roundRect(-baseSize * 0.35, -baseSize * 0.55, baseSize * 0.7, baseSize * 0.5, 24);
      ctx.fill();
    }

    // Cute Shield Bubble
    if (this.hasShield) {
      ctx.strokeStyle = '#38BDF8';
      ctx.fillStyle = 'rgba(125, 211, 252, 0.2)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, -baseSize * 0.44, baseSize * 0.52, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Floating Magnet indicator above car
    if (this.magnetTimer > 0) {
      const my = -baseSize * 1.02 + Math.sin(this.elapsed * 8) * 5;
      ctx.font = `bold ${Math.round(baseSize * 0.2)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText('🧲', 0, my);
    }

    ctx.restore();
  }

  private renderParticles(ctx: CanvasRenderingContext2D): void {
    for (const p of this.particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      if (p.shape === 'star') {
        drawMiniStar(ctx, 0, 0, p.size, p.color, 1.2);
      } else if (p.shape === 'heart') {
        const s = p.size * 0.75;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.moveTo(0, s * 0.85);
        ctx.bezierCurveTo(-s * 1.3, s * 0.1, -s, -s, 0, -s * 0.3);
        ctx.bezierCurveTo(s, -s, s * 1.3, s * 0.1, 0, s * 0.85);
        ctx.fill();
      } else if (p.shape === 'confetti') {
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size * 0.6, -p.size * 0.35, p.size * 1.2, p.size * 0.7);
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 0.65, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  private renderBoostSpeedLines(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    for (let i = 0; i < 10; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const t = (this.elapsed * 3.8 + i * 0.23) % 1;
      const sx = w * 0.5 + side * (w * 0.25 + t * w * 0.32);
      const sy = h * (0.25 + ((i * 19) % 60) * 0.01);
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + side * 42, sy + 14);
      ctx.stroke();
    }
    ctx.restore();
  }

  private renderFloatingTexts(ctx: CanvasRenderingContext2D): void {
    for (const ft of this.floatingTexts) {
      const alpha = Math.min(1, (ft.life / ft.maxLife) * 1.4);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = '900 24px "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.strokeStyle = '#4A332A';
      ctx.lineWidth = 6;
      ctx.lineJoin = 'round';
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }
  }
}
