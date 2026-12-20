import React from 'react';
import { CHARACTERS, CharacterDef } from '../data/characters';
import { getLevelForXp } from '../data/progression';
import { soundManager } from '../engine/SoundManager';
import { SaveData } from '../store/saveStore';

interface GarageModalProps {
  save: SaveData;
  onSelectCharacter: (id: string) => void;
  onOpenGiftFor: (id: string) => void;
  onClose: () => void;
}

export const GarageModal: React.FC<GarageModalProps> = ({
  save,
  onSelectCharacter,
  onOpenGiftFor,
  onClose,
}) => {
  const currentLevel = getLevelForXp(save.totalXp);

  const handleCardClick = (ch: CharacterDef, unlocked: boolean, pending: boolean) => {
    if (pending) {
      soundManager.playButton();
      onOpenGiftFor(ch.id);
      return;
    }
    if (!unlocked) {
      soundManager.playBump();
      return;
    }
    soundManager.playHorn(ch.hornNotes);
    onSelectCharacter(ch.id);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="card-kid"
        onClick={(e) => e.stopPropagation()}
        style={{
          width: 'min(960px, 95vw)',
          maxHeight: '90vh',
          display: 'flex',
          flexDirection: 'column',
          padding: '18px 22px',
          gap: 14,
        }}
      >
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span style={{ fontSize: 28 }}>🐰</span>
            <div>
              <h2 style={{ margin: 0, fontSize: 24, fontWeight: 900 }}>
                귀여운 친구들 차고
              </h2>
              <div style={{ fontSize: 13, fontWeight: 700, opacity: 0.78 }}>
                현재 Lv.{currentLevel} — 레벨이 오를수록 더 귀여운 친구가 찾아와요!
              </div>
            </div>
          </div>
          <button
            className="btn-kid btn-cream"
            onClick={() => {
              soundManager.playButton();
              onClose();
            }}
            style={{ padding: '8px 18px', fontSize: 18 }}
          >
            닫기 ✕
          </button>
        </div>

        {/* 3x2 Landscape Grid of all 6 Characters */}
        <div
          className="scroll-clean"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
            gap: 14,
            padding: '4px 2px 8px',
          }}
        >
          {CHARACTERS.map((ch) => {
            const unlocked = save.unlockedCharacterIds.includes(ch.id);
            const pending = save.pendingUnboxIds.includes(ch.id);
            const selected = save.selectedCharacterId === ch.id;

            return (
              <div
                key={ch.id}
                onClick={() => handleCardClick(ch, unlocked, pending)}
                style={{
                  background: unlocked ? ch.cardBg : '#F1F5F9',
                  border: selected
                    ? `4.5px solid ${ch.primaryColor}`
                    : '3.5px solid #4A332A',
                  borderRadius: 24,
                  padding: '12px 12px 14px',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  textAlign: 'center',
                  position: 'relative',
                  cursor: 'pointer',
                  boxShadow: selected
                    ? `0 0 0 4px rgba(255, 140, 66, 0.25), 0 6px 0 #4A332A`
                    : '0 5px 0 rgba(74, 51, 42, 0.22)',
                  transition: 'transform 0.12s ease',
                }}
              >
                {/* Top Level / Status Pill */}
                <div
                  style={{
                    width: '100%',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: 4,
                  }}
                >
                  <span
                    style={{
                      background: unlocked ? ch.primaryColor : '#94A3B8',
                      color: '#FFF',
                      fontSize: 12,
                      fontWeight: 900,
                      padding: '2px 9px',
                      borderRadius: 999,
                      border: '2px solid #4A332A',
                    }}
                  >
                    Lv.{ch.unlockLevel}
                  </span>
                  {selected && (
                    <span
                      style={{
                        background: '#4ADE80',
                        color: '#4A332A',
                        fontSize: 12,
                        fontWeight: 900,
                        padding: '2px 9px',
                        borderRadius: 999,
                        border: '2px solid #4A332A',
                      }}
                    >
                      탑승 중! ✓
                    </span>
                  )}
                  {pending && (
                    <span
                      className="anim-pulse"
                      style={{
                        background: '#FDE047',
                        color: '#4A332A',
                        fontSize: 12,
                        fontWeight: 900,
                        padding: '2px 9px',
                        borderRadius: 999,
                        border: '2px solid #4A332A',
                      }}
                    >
                      🎁 선물 열기!
                    </span>
                  )}
                </div>

                {/* Character Illustration */}
                <div
                  style={{
                    width: 118,
                    height: 118,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    position: 'relative',
                  }}
                >
                  <img
                    src={ch.frontSprite}
                    alt={ch.name}
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'contain',
                      filter: unlocked
                        ? 'drop-shadow(0 6px 6px rgba(74, 51, 42, 0.18))'
                        : 'brightness(0.18) contrast(0.9) opacity(0.55)',
                    }}
                  />
                  {!unlocked && (
                    <div
                      style={{
                        position: 'absolute',
                        fontSize: 34,
                        filter: 'drop-shadow(0 3px 0 #4A332A)',
                      }}
                    >
                      {pending ? '🎁' : '🔒'}
                    </div>
                  )}
                </div>

                {/* Name & Perk */}
                <div style={{ fontWeight: 900, fontSize: 17, marginTop: 4 }}>
                  {unlocked ? `${ch.name} · ${ch.title}` : `??? (${ch.title})`}
                </div>
                <div style={{ fontSize: 12, fontWeight: 700, opacity: 0.82, marginTop: 2 }}>
                  {unlocked
                    ? ch.passiveLabel
                    : pending
                      ? '눌러서 선물 상자를 열어보세요!'
                      : `Lv.${ch.unlockLevel}이 되면 선물 상자로 도착해요!`}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
