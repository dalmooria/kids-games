import React, { useState } from 'react';
import { CHARACTERS, getCharacterById } from '../data/characters';
import { getLevelProgress } from '../data/progression';
import { getStageById, getWorldById } from '../data/worlds';
import { soundManager } from '../engine/SoundManager';
import { SaveData } from '../store/saveStore';

interface TitleScreenProps {
  save: SaveData;
  selectedStageId: string;
  onStartPlay: () => void;
  onOpenGarage: () => void;
  onOpenWorldSelect: () => void;
  onOpenGift: () => void;
  onOpenParentGate: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  save,
  selectedStageId,
  onStartPlay,
  onOpenGarage,
  onOpenWorldSelect,
  onOpenGift,
  onOpenParentGate,
}) => {
  const char = getCharacterById(save.selectedCharacterId);
  const progress = getLevelProgress(save.totalXp);
  const nextChar = CHARACTERS.find((c) => c.unlockLevel === progress.level + 1);
  const stage = getStageById(selectedStageId);
  const world = getWorldById(stage.worldId);
  const hasPendingGift = save.pendingUnboxIds.length > 0;

  const [bubbleVisible, setBubbleVisible] = useState(false);
  const [honkBounce, setHonkBounce] = useState(false);

  const handleTapMascot = () => {
    soundManager.playHorn(char.hornNotes);
    setBubbleVisible(true);
    setHonkBounce(true);
    window.setTimeout(() => setHonkBounce(false), 380);
  };

  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        overflow: 'hidden',
        background: 'linear-gradient(180deg, #5BC0FF 0%, #D8F5FF 56%, #86EFAC 56%, #4ADE80 100%)',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: 'clamp(14px, 2.2vh, 24px) clamp(18px, 3vw, 36px)',
      }}
    >
      {/* Decorative soft clouds & sun */}
      <div
        style={{
          position: 'absolute',
          top: '4%',
          right: '14%',
          width: 96,
          height: 96,
          borderRadius: '50%',
          background: '#FDE047',
          boxShadow: '0 0 0 18px rgba(253, 224, 71, 0.28)',
          pointerEvents: 'none',
        }}
      />

      {/* Top Bar: Level XP pill + Stars + Parent Gear */}
      <div
        style={{
          position: 'relative',
          zIndex: 2,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
        }}
      >
        {/* Level & Next Cute Character Teaser */}
        <div
          className="card-kid"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            padding: '8px 16px',
            borderRadius: 999,
            borderWidth: 3,
          }}
        >
          <span
            style={{
              background: '#FF8C42',
              color: '#FFF',
              fontWeight: 900,
              fontSize: 17,
              padding: '4px 12px',
              borderRadius: 999,
              border: '2.5px solid #4A332A',
            }}
          >
            Lv.{progress.level}
          </span>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 140 }}>
            <div style={{ fontSize: 13, fontWeight: 800 }}>
              {progress.isMax
                ? '👑 최고 레벨 달성!'
                : nextChar
                  ? `다음 친구: ${nextChar.name} 🎁`
                  : '레벨업 진행 중!'}
            </div>
            <div
              style={{
                width: '100%',
                height: 11,
                background: '#E2E8F0',
                borderRadius: 999,
                border: '2px solid #4A332A',
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  width: `${Math.round(progress.ratio * 100)}%`,
                  height: '100%',
                  background: 'linear-gradient(90deg, #FACC15, #FB7185)',
                  transition: 'width 0.4s ease',
                }}
              />
            </div>
          </div>
          <span style={{ fontWeight: 900, fontSize: 18, marginLeft: 4 }}>
            ⭐ {save.totalStars}
          </span>
        </div>

        {/* Right top controls */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {hasPendingGift && (
            <button
              className="btn-kid btn-pink anim-pulse"
              onClick={() => {
                soundManager.playButton();
                onOpenGift();
              }}
              style={{ padding: '8px 18px', fontSize: 17 }}
            >
              🎁 새 친구 선물 열기!
            </button>
          )}
          <button
            className="btn-kid btn-cream"
            onClick={() => {
              soundManager.playButton();
              onOpenParentGate();
            }}
            style={{ padding: '8px 14px', fontSize: 18, borderRadius: 18 }}
            aria-label="어른용 설정"
            title="어른용 설정"
          >
            ⚙️
          </button>
        </div>
      </div>

      {/* Main Landscape Hero Two-Column Layout */}
      <div
        style={{
          position: 'relative',
          zIndex: 2,
          flex: 1,
          display: 'grid',
          gridTemplateColumns: '1.05fr 1.15fr',
          alignItems: 'center',
          gap: 'clamp(18px, 3vw, 40px)',
          maxWidth: 1120,
          width: '100%',
          margin: '0 auto',
        }}
      >
        {/* Left: Interactive Character Showcase Card */}
        <div
          onClick={handleTapMascot}
          className="card-kid"
          style={{
            background: char.cardBg,
            padding: 'clamp(14px, 2.2vh, 24px)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            position: 'relative',
            cursor: 'pointer',
          }}
        >
          {/* Cute speech bubble when tapped */}
          <div
            style={{
              background: '#FFFFFF',
              border: '3px solid #4A332A',
              borderRadius: 20,
              padding: '6px 14px',
              fontWeight: 800,
              fontSize: 15,
              marginBottom: 6,
              boxShadow: '0 3px 0 rgba(74,51,42,0.18)',
              transform: bubbleVisible ? 'scale(1)' : 'scale(0.96)',
              transition: 'transform 0.2s ease',
            }}
          >
            💬 {bubbleVisible ? char.cheerPhrase : '나를 톡! 눌러봐요!'}
          </div>

          <img
            src={char.frontSprite}
            alt={char.name}
            className="anim-float"
            style={{
              width: 'clamp(170px, 28vh, 250px)',
              height: 'clamp(170px, 28vh, 250px)',
              objectFit: 'contain',
              filter: 'drop-shadow(0 12px 10px rgba(74, 51, 42, 0.2))',
              transform: honkBounce ? 'scale(1.12)' : undefined,
              transition: 'transform 0.16s ease',
            }}
          />

          <div
            style={{
              marginTop: 6,
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              flexWrap: 'wrap',
              justifyContent: 'center',
            }}
          >
            <span
              style={{
                background: char.primaryColor,
                color: '#FFF',
                border: '2.5px solid #4A332A',
                borderRadius: 999,
                padding: '3px 12px',
                fontWeight: 900,
                fontSize: 16,
              }}
            >
              {char.name}
            </span>
            <span style={{ fontWeight: 900, fontSize: 16 }}>{char.carName}</span>
          </div>
          <div style={{ fontSize: 13, fontWeight: 700, opacity: 0.85, marginTop: 4 }}>
            ✨ {char.passiveLabel}
          </div>
        </div>

        {/* Right: Title Logo & Big Play Buttons */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 'clamp(12px, 2vh, 20px)',
          }}
        >
          <div style={{ textAlign: 'center' }}>
            <div
              style={{
                display: 'inline-block',
                background: '#FEF08A',
                border: '3px solid #4A332A',
                borderRadius: 999,
                padding: '4px 16px',
                fontWeight: 900,
                fontSize: 15,
                marginBottom: 8,
              }}
            >
              🥕 7살 친구들의 신나는 붕붕카 모험!
            </div>
            <h1
              style={{
                margin: 0,
                fontSize: 'clamp(34px, 5.2vw, 56px)',
                fontWeight: 900,
                lineHeight: 1.12,
                color: '#FFFFFF',
                WebkitTextStroke: '3px #4A332A',
                textShadow: '0 6px 0 #4A332A',
                letterSpacing: '-0.02em',
              }}
            >
              붕붕! 토끼와 친구들
            </h1>
          </div>

          {/* Current Selected Course Chip */}
          <button
            className="btn-kid btn-cream"
            onClick={() => {
              soundManager.playButton();
              onOpenWorldSelect();
            }}
            style={{
              width: '100%',
              maxWidth: 420,
              justifyContent: 'space-between',
              padding: '10px 20px',
              fontSize: 18,
            }}
          >
            <span>
              {world.emoji} {stage.name}
            </span>
            <span
              style={{
                fontSize: 14,
                background: world.badgeColor,
                color: '#FFF',
                padding: '4px 10px',
                borderRadius: 999,
                border: '2px solid #4A332A',
              }}
            >
              코스 바꾸기 ▸
            </span>
          </button>

          {/* HUGE Primary START Button */}
          <button
            className="btn-kid btn-primary anim-pulse"
            onClick={() => {
              soundManager.unlock();
              soundManager.playHorn(char.hornNotes);
              onStartPlay();
            }}
            style={{
              width: '100%',
              maxWidth: 420,
              padding: 'clamp(16px, 2.4vh, 22px) 28px',
              fontSize: 'clamp(26px, 3.6vw, 34px)',
              borderRadius: 32,
            }}
          >
            🚗 붕붕! 출발하기!
          </button>

          {/* Secondary Action Buttons */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: 12,
              width: '100%',
              maxWidth: 420,
            }}
          >
            <button
              className="btn-kid btn-pink"
              onClick={() => {
                soundManager.playButton();
                onOpenGarage();
              }}
              style={{ fontSize: 18, padding: '12px 14px', position: 'relative' }}
            >
              🐰 내 차고 ({save.unlockedCharacterIds.length}/{CHARACTERS.length})
              {hasPendingGift && (
                <span
                  style={{
                    position: 'absolute',
                    top: -10,
                    right: -8,
                    background: '#FDE047',
                    color: '#4A332A',
                    border: '2.5px solid #4A332A',
                    borderRadius: 999,
                    padding: '2px 8px',
                    fontSize: 13,
                  }}
                >
                  🎁 NEW!
                </span>
              )}
            </button>
            <button
              className="btn-kid btn-sky"
              onClick={() => {
                soundManager.playButton();
                onOpenWorldSelect();
              }}
              style={{ fontSize: 18, padding: '12px 14px' }}
            >
              🗺️ 여행 코스
            </button>
          </div>
        </div>
      </div>

      {/* Bottom cute tip bar */}
      <div
        style={{
          position: 'relative',
          zIndex: 2,
          textAlign: 'center',
          fontSize: 14,
          fontWeight: 800,
          color: '#1E4620',
          opacity: 0.9,
        }}
      >
        ⭐ 별을 모으고 레벨이 오르면 더 귀여운 토끼와 친구들을 만날 수 있어요!
      </div>
    </div>
  );
};
