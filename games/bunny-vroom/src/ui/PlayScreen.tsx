import React, { useEffect, useRef, useState } from 'react';
import { CharacterDef } from '../data/characters';
import { StageDef, getWorldById } from '../data/worlds';
import { GameEngine, HudSnapshot, RunResult } from '../engine/GameEngine';
import { soundManager } from '../engine/SoundManager';
import { ControlMode } from '../store/saveStore';

interface PlayScreenProps {
  character: CharacterDef;
  stage: StageDef;
  controlMode: ControlMode;
  easyMode: boolean;
  onFinish: (result: RunResult) => void;
  onExitHome: () => void;
  onRestart: () => void;
}

export const PlayScreen: React.FC<PlayScreenProps> = ({
  character,
  stage,
  controlMode,
  easyMode,
  onFinish,
  onExitHome,
  onRestart,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const world = getWorldById(stage.worldId);

  const [hud, setHud] = useState<HudSnapshot>({
    progress: 0,
    distance: 0,
    targetDistance: stage.distance,
    hearts: character.stats.maxHearts + (easyMode ? 1 : 0),
    maxHearts: character.stats.maxHearts + (easyMode ? 1 : 0),
    hasShield: character.stats.startShield,
    stars: 0,
    combo: 0,
    boostRemaining: 0,
    magnetRemaining: 0,
    speedRatio: 1,
    isEndless: Boolean(stage.isEndless),
    isPaused: false,
  });

  const [leftActive, setLeftActive] = useState(false);
  const [rightActive, setRightActive] = useState(false);
  const [jumpActive, setJumpActive] = useState(false);
  const dragPointerId = useRef<number | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = new GameEngine({
      canvas,
      character,
      stage,
      easyMode,
      onHudUpdate: (snap) => setHud(snap),
      onRunFinished: (res) => onFinish(res),
    });
    engineRef.current = engine;
    engine.start();

    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, [character, stage, easyMode, onFinish]);

  const setLeft = (pressed: boolean) => {
    setLeftActive(pressed);
    engineRef.current?.setLeftPressed(pressed);
  };

  const setRight = (pressed: boolean) => {
    setRightActive(pressed);
    engineRef.current?.setRightPressed(pressed);
  };

  const pressJump = () => {
    setJumpActive(true);
    engineRef.current?.triggerJump();
    window.setTimeout(() => setJumpActive(false), 140);
  };

  const handleTogglePause = () => {
    soundManager.playButton();
    engineRef.current?.setPaused(!hud.isPaused);
  };

  // Drag steering handler (for Mode B: finger drag)
  const updateDragFromClientX = (clientX: number) => {
    const w = window.innerWidth || 1024;
    // Map middle 64% of screen width cleanly to [-0.82, +0.82]
    const norm = ((clientX / w) - 0.5) * 2.4;
    engineRef.current?.setDragNormalizedX(norm);
  };

  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        overflow: 'hidden',
        touchAction: 'none',
      }}
      onPointerDown={(e) => {
        if (controlMode !== 'drag') return;
        // Avoid right jump button zone
        if (e.clientX > window.innerWidth * 0.78 && e.clientY > window.innerHeight * 0.58) return;
        if (e.clientY < 86) return;
        dragPointerId.current = e.pointerId;
        updateDragFromClientX(e.clientX);
      }}
      onPointerMove={(e) => {
        if (controlMode !== 'drag') return;
        if (dragPointerId.current === e.pointerId) {
          updateDragFromClientX(e.clientX);
        }
      }}
      onPointerUp={(e) => {
        if (dragPointerId.current === e.pointerId) {
          dragPointerId.current = null;
          engineRef.current?.setDragNormalizedX(null);
        }
      }}
      onPointerCancel={(e) => {
        if (dragPointerId.current === e.pointerId) {
          dragPointerId.current = null;
          engineRef.current?.setDragNormalizedX(null);
        }
      }}
    >
      {/* Fullscreen 2D Pseudo-3D Game Canvas */}
      <canvas
        ref={canvasRef}
        style={{
          display: 'block',
          width: '100%',
          height: '100%',
        }}
      />

      {/* TOP HUD BAR */}
      <div
        style={{
          position: 'absolute',
          top: 12,
          left: 16,
          right: 16,
          zIndex: 10,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          pointerEvents: 'none',
        }}
      >
        {/* Left: Pause + Hearts + Shield */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, pointerEvents: 'auto' }}>
          <button
            className="btn-kid btn-cream"
            onClick={handleTogglePause}
            style={{
              width: 52,
              height: 52,
              padding: 0,
              borderRadius: 18,
              fontSize: 20,
            }}
            aria-label="일시정지"
          >
            ⏸
          </button>

          <div
            className="card-kid"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 4,
              padding: '6px 14px',
              borderRadius: 999,
              borderWidth: 3,
              fontSize: 22,
            }}
          >
            {Array.from({ length: hud.maxHearts }).map((_, idx) => (
              <span
                key={idx}
                style={{
                  opacity: idx < hud.hearts ? 1 : 0.22,
                  transform: idx < hud.hearts ? 'scale(1)' : 'scale(0.85)',
                  transition: 'all 0.2s ease',
                }}
              >
                ❤️
              </span>
            ))}
            {hud.hasShield && (
              <span style={{ marginLeft: 4 }} title="보호막">
                🛡️
              </span>
            )}
          </div>
        </div>

        {/* Center: Antarctic Adventure Style Progress Bar! */}
        <div
          className="card-kid"
          style={{
            flex: 1,
            maxWidth: 420,
            padding: '8px 16px',
            borderRadius: 999,
            borderWidth: 3,
            display: 'flex',
            alignItems: 'center',
            gap: 10,
          }}
        >
          <span style={{ fontSize: 18 }}>{world.emoji}</span>
          <div
            style={{
              position: 'relative',
              flex: 1,
              height: 16,
              background: '#E2E8F0',
              borderRadius: 999,
              border: '2.5px solid #4A332A',
            }}
          >
            <div
              style={{
                width: `${Math.round(hud.progress * 100)}%`,
                height: '100%',
                borderRadius: 999,
                background:
                  hud.boostRemaining > 0
                    ? 'linear-gradient(90deg, #FB7185, #FACC15, #4ADE80, #38BDF8, #A78BFA)'
                    : 'linear-gradient(90deg, #FB923C, #FACC15)',
                transition: 'width 0.1s linear',
              }}
            />
            {/* Tiny moving character icon on the progress bar */}
            <img
              src={character.frontSprite}
              alt=""
              style={{
                position: 'absolute',
                top: '50%',
                left: `${Math.round(hud.progress * 100)}%`,
                transform: 'translate(-50%, -55%)',
                width: 34,
                height: 34,
                objectFit: 'contain',
                filter: 'drop-shadow(0 2px 2px rgba(0,0,0,0.28))',
              }}
            />
          </div>
          <span style={{ fontSize: 20, fontWeight: 900 }}>
            {hud.isEndless ? `${hud.distance}m` : '🏁'}
          </span>
        </div>

        {/* Right: Stars Counter & Active Powerup Badges */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {hud.boostRemaining > 0 && (
            <div
              className="card-kid anim-pulse"
              style={{
                padding: '6px 12px',
                borderRadius: 999,
                borderWidth: 3,
                background: 'linear-gradient(90deg, #FDE047, #F472B6)',
                fontWeight: 900,
                fontSize: 16,
              }}
            >
              🌈 {hud.boostRemaining.toFixed(1)}s
            </div>
          )}
          {hud.magnetRemaining > 0 && (
            <div
              className="card-kid"
              style={{
                padding: '6px 12px',
                borderRadius: 999,
                borderWidth: 3,
                background: '#BAE6FD',
                fontWeight: 900,
                fontSize: 16,
              }}
            >
              🧲 {hud.magnetRemaining.toFixed(0)}s
            </div>
          )}
          <div
            className="card-kid"
            style={{
              padding: '7px 16px',
              borderRadius: 999,
              borderWidth: 3,
              fontWeight: 900,
              fontSize: 22,
              display: 'flex',
              alignItems: 'center',
              gap: 6,
            }}
          >
            <span>⭐</span>
            <span>{hud.stars}</span>
          </div>
        </div>
      </div>

      {/* BOTTOM TABLET LANDSCAPE CONTROLS */}
      {controlMode === 'buttons' ? (
        <div
          style={{
            position: 'absolute',
            bottom: 'clamp(16px, 3vh, 28px)',
            left: 'clamp(16px, 2.8vw, 34px)',
            right: 'clamp(16px, 2.8vw, 34px)',
            zIndex: 12,
            display: 'flex',
            alignItems: 'flex-end',
            justifyContent: 'space-between',
            pointerEvents: 'none',
          }}
        >
          {/* Left Thumb: Big Left / Right Steering Buttons */}
          <div style={{ display: 'flex', gap: 'clamp(14px, 2.2vw, 24px)', pointerEvents: 'auto' }}>
            <button
              className={`touch-pad-btn ${leftActive ? 'active' : ''}`}
              onPointerDown={(e) => {
                e.preventDefault();
                e.currentTarget.setPointerCapture(e.pointerId);
                setLeft(true);
              }}
              onPointerUp={(e) => {
                e.preventDefault();
                setLeft(false);
              }}
              onPointerCancel={() => setLeft(false)}
              aria-label="왼쪽으로 이동"
            >
              ◀
            </button>
            <button
              className={`touch-pad-btn ${rightActive ? 'active' : ''}`}
              onPointerDown={(e) => {
                e.preventDefault();
                e.currentTarget.setPointerCapture(e.pointerId);
                setRight(true);
              }}
              onPointerUp={(e) => {
                e.preventDefault();
                setRight(false);
              }}
              onPointerCancel={() => setRight(false)}
              aria-label="오른쪽으로 이동"
            >
              ▶
            </button>
          </div>

          {/* Right Thumb: Huge Friendly Jump Button */}
          <button
            className={`touch-jump-btn ${jumpActive ? 'active' : ''}`}
            style={{ pointerEvents: 'auto' }}
            onPointerDown={(e) => {
              e.preventDefault();
              pressJump();
            }}
            aria-label="점프"
          >
            <span style={{ fontSize: 'clamp(30px, 4vw, 42px)', lineHeight: 1 }}>⬆</span>
            <span style={{ fontSize: 'clamp(16px, 2.2vw, 22px)', marginTop: 2 }}>점프!</span>
          </button>
        </div>
      ) : (
        /* Mode B: Drag Steering Hint + Right Jump Button */
        <div
          style={{
            position: 'absolute',
            bottom: 'clamp(16px, 3vh, 28px)',
            left: 24,
            right: 28,
            zIndex: 12,
            display: 'flex',
            alignItems: 'flex-end',
            justifyContent: 'space-between',
            pointerEvents: 'none',
          }}
        >
          <div
            style={{
              background: 'rgba(255, 253, 247, 0.8)',
              border: '3px solid #4A332A',
              borderRadius: 999,
              padding: '8px 18px',
              fontWeight: 900,
              fontSize: 15,
            }}
          >
            👆 화면을 좌우로 쓱쓱 밀어서 운전해요!
          </div>

          <button
            className={`touch-jump-btn ${jumpActive ? 'active' : ''}`}
            style={{ pointerEvents: 'auto' }}
            onPointerDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
              pressJump();
            }}
            aria-label="점프"
          >
            <span style={{ fontSize: 'clamp(30px, 4vw, 42px)', lineHeight: 1 }}>⬆</span>
            <span style={{ fontSize: 'clamp(16px, 2.2vw, 22px)', marginTop: 2 }}>점프!</span>
          </button>
        </div>
      )}

      {/* PAUSE OVERLAY */}
      {hud.isPaused && (
        <div className="modal-backdrop">
          <div
            className="card-kid"
            style={{
              width: 'min(420px, 90vw)',
              padding: 26,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 14,
              textAlign: 'center',
            }}
          >
            <img
              src={character.frontSprite}
              alt={character.name}
              style={{ width: 120, height: 120, objectFit: 'contain' }}
            />
            <h2 style={{ margin: 0, fontSize: 28, fontWeight: 900 }}>잠깐 쉬는 시간!</h2>
            <button
              className="btn-kid btn-mint"
              style={{ width: '100%' }}
              onClick={handleTogglePause}
            >
              ▶ 계속 달리기!
            </button>
            <button
              className="btn-kid btn-sun"
              style={{ width: '100%' }}
              onClick={() => {
                soundManager.playButton();
                onRestart();
              }}
            >
              🔄 처음부터 다시 달리기
            </button>
            <button
              className="btn-kid btn-cream"
              style={{ width: '100%' }}
              onClick={() => {
                soundManager.playButton();
                onExitHome();
              }}
            >
              🏠 홈으로 가기
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
