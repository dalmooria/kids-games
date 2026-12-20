import React, { useState } from 'react';
import { CharacterDef } from '../data/characters';
import { soundManager } from '../engine/SoundManager';

interface GiftUnboxModalProps {
  character: CharacterDef;
  onClaim: (equipNow: boolean) => void;
}

export const GiftUnboxModal: React.FC<GiftUnboxModalProps> = ({
  character,
  onClaim,
}) => {
  const [taps, setTaps] = useState(0);
  const [shakeKey, setShakeKey] = useState(0);
  const opened = taps >= 3;

  const handleGiftTap = () => {
    if (opened) return;
    const next = taps + 1;
    setTaps(next);
    setShakeKey((k) => k + 1);
    if (next < 3) {
      soundManager.playGiftTap(next);
    } else {
      soundManager.playClearFanfare();
      window.setTimeout(() => soundManager.playHorn(character.hornNotes), 450);
    }
  };

  return (
    <div className="modal-backdrop">
      <div
        className="card-kid"
        style={{
          width: 'min(580px, 92vw)',
          padding: '26px 30px',
          textAlign: 'center',
          background: opened ? character.cardBg : '#FFFDF7',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 14,
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        {!opened ? (
          <>
            <div
              style={{
                background: '#FDE047',
                border: '3px solid #4A332A',
                borderRadius: 999,
                padding: '5px 18px',
                fontWeight: 900,
                fontSize: 17,
              }}
            >
              🎉 Lv.{character.unlockLevel} 레벨업 선물 도착!
            </div>

            <h2 style={{ margin: 0, fontSize: 28, fontWeight: 900 }}>
              선물 상자를 톡톡 눌러 열어보세요!
            </h2>

            {/* Interactive 3-tap Gift Box */}
            <button
              key={shakeKey}
              onClick={handleGiftTap}
              className={taps > 0 ? 'anim-gift-shake' : 'anim-float'}
              style={{
                appearance: 'none',
                border: 'none',
                background: 'transparent',
                cursor: 'pointer',
                fontSize: 140,
                lineHeight: 1.05,
                padding: 12,
                filter: 'drop-shadow(0 12px 10px rgba(74, 51, 42, 0.25))',
              }}
              aria-label="선물 상자 열기"
            >
              🎁
            </button>

            {/* 3 Tap Progress Dots */}
            <div style={{ display: 'flex', gap: 12 }}>
              {[1, 2, 3].map((step) => (
                <div
                  key={step}
                  style={{
                    width: 26,
                    height: 26,
                    borderRadius: '50%',
                    border: '3px solid #4A332A',
                    background: taps >= step ? '#FB7185' : '#E2E8F0',
                    transition: 'background 0.15s ease',
                  }}
                />
              ))}
            </div>

            <div style={{ fontSize: 18, fontWeight: 900, color: '#FF8C42' }}>
              {taps === 0 && '👆 3번 톡! 톡! 톡! 눌러줘요!'}
              {taps === 1 && '✨ 흔들흔들! 2번 더 톡!'}
              {taps === 2 && '🌟 와! 거의 다 열렸어! 한 번 더 톡!'}
            </div>
          </>
        ) : (
          <div
            className="anim-pop-reveal"
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 12,
              width: '100%',
            }}
          >
            <div
              style={{
                background: character.primaryColor,
                color: '#FFFFFF',
                border: '3px solid #4A332A',
                borderRadius: 999,
                padding: '5px 18px',
                fontWeight: 900,
                fontSize: 17,
              }}
            >
              ✨ 새로운 귀여운 친구가 왔어요! ✨
            </div>

            <img
              src={character.frontSprite}
              alt={character.name}
              className="anim-float"
              style={{
                width: 215,
                height: 215,
                objectFit: 'contain',
                filter: 'drop-shadow(0 14px 12px rgba(74, 51, 42, 0.22))',
              }}
            />

            <h2 style={{ margin: 0, fontSize: 32, fontWeight: 900 }}>
              {character.name} · {character.title}
            </h2>
            <div style={{ fontSize: 17, fontWeight: 800 }}>
              🚗 {character.carName} &nbsp;|&nbsp; ✨ {character.passiveLabel}
            </div>
            <div
              style={{
                background: '#FFFFFF',
                border: '2.5px solid #4A332A',
                borderRadius: 18,
                padding: '8px 16px',
                fontSize: 16,
                fontWeight: 800,
              }}
            >
              💬 &ldquo;{character.cheerPhrase}&rdquo;
            </div>

            <button
              className="btn-kid btn-primary"
              onClick={() => {
                soundManager.playHorn(character.hornNotes);
                onClaim(true);
              }}
              style={{ width: '100%', maxWidth: 380, fontSize: 22, marginTop: 6 }}
            >
              🚗 {character.name} 타고 바로 달리기!
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
