import React from 'react';
import { CHARACTERS, CharacterDef } from '../data/characters';
import { getLevelProgress } from '../data/progression';
import { RunResult } from '../engine/GameEngine';
import { soundManager } from '../engine/SoundManager';

interface ResultModalProps {
  character: CharacterDef;
  result: RunResult;
  totalXpAfter: number;
  hasNextStage: boolean;
  pendingGiftCount: number;
  onOpenGift: () => void;
  onNextStage: () => void;
  onReplay: () => void;
  onHome: () => void;
}

export const ResultModal: React.FC<ResultModalProps> = ({
  character,
  result,
  totalXpAfter,
  hasNextStage,
  pendingGiftCount,
  onOpenGift,
  onNextStage,
  onReplay,
  onHome,
}) => {
  const prog = getLevelProgress(totalXpAfter);
  const nextChar = CHARACTERS.find((c) => c.unlockLevel === prog.level + 1);

  return (
    <div className="modal-backdrop">
      <div
        className="card-kid anim-pop-reveal"
        style={{
          width: 'min(680px, 94vw)',
          padding: '22px 28px',
          display: 'grid',
          gridTemplateColumns: '0.9fr 1.15fr',
          gap: 22,
          alignItems: 'center',
        }}
      >
        {/* Left: Cheering Character Portrait */}
        <div
          style={{
            background: character.cardBg,
            border: '3.5px solid #4A332A',
            borderRadius: 26,
            padding: 16,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
          }}
        >
          <img
            src={character.frontSprite}
            alt={character.name}
            className="anim-float"
            style={{
              width: 175,
              height: 175,
              objectFit: 'contain',
              filter: 'drop-shadow(0 10px 8px rgba(74,51,42,0.2))',
            }}
          />
          <div
            style={{
              marginTop: 8,
              background: '#FFFFFF',
              border: '2.5px solid #4A332A',
              borderRadius: 16,
              padding: '6px 12px',
              fontSize: 14,
              fontWeight: 800,
            }}
          >
            {result.cleared
              ? '우와! 정말 멋지게 도착했어! 🎉'
              : '괜찮아! 모은 별은 다 챙겼어! 💪'}
          </div>
        </div>

        {/* Right: Rewards & Action Buttons */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <h2
            style={{
              margin: 0,
              fontSize: 30,
              fontWeight: 900,
              color: result.cleared ? '#FF8C42' : '#38BDF8',
              textShadow: '0 2px 0 rgba(74,51,42,0.16)',
            }}
          >
            {result.cleared ? '🎉 도착 성공! 최고야!' : '🚗 잘 달렸어요!'}
          </h2>

          {/* Stats Pills */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <div
              style={{
                background: '#FEF9C3',
                border: '3px solid #4A332A',
                borderRadius: 18,
                padding: '10px 14px',
                textAlign: 'center',
              }}
            >
              <div style={{ fontSize: 13, fontWeight: 800 }}>모은 별</div>
              <div style={{ fontSize: 26, fontWeight: 900 }}>⭐ {result.starsCollected}</div>
            </div>
            <div
              style={{
                background: '#FFE4E6',
                border: '3px solid #4A332A',
                borderRadius: 18,
                padding: '10px 14px',
                textAlign: 'center',
              }}
            >
              <div style={{ fontSize: 13, fontWeight: 800 }}>오른 경험치</div>
              <div style={{ fontSize: 26, fontWeight: 900 }}>+{result.xpEarned} XP</div>
            </div>
          </div>

          {/* Level Progress Bar */}
          <div
            style={{
              background: '#F8FAFC',
              border: '3px solid #4A332A',
              borderRadius: 18,
              padding: '10px 14px',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontWeight: 900,
                fontSize: 14,
                marginBottom: 6,
              }}
            >
              <span>🌟 Lv.{prog.level}</span>
              <span>
                {prog.isMax
                  ? '모든 귀여운 친구 해금!'
                  : nextChar
                    ? `다음 친구: ${nextChar.name} (${Math.round(prog.ratio * 100)}%)`
                    : `${Math.round(prog.ratio * 100)}%`}
              </span>
            </div>
            <div
              style={{
                width: '100%',
                height: 16,
                background: '#E2E8F0',
                borderRadius: 999,
                border: '2.5px solid #4A332A',
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  width: `${Math.round(prog.ratio * 100)}%`,
                  height: '100%',
                  background: 'linear-gradient(90deg, #FACC15, #FB7185)',
                  transition: 'width 0.5s ease',
                }}
              />
            </div>
          </div>

          {/* BIG GIFT BOX CTA if a new cute character was unlocked! */}
          {pendingGiftCount > 0 ? (
            <button
              className="btn-kid btn-pink anim-pulse"
              onClick={() => {
                soundManager.playButton();
                onOpenGift();
              }}
              style={{ width: '100%', fontSize: 22, padding: '16px 20px' }}
            >
              🎁 우와! 새 친구 선물 열기!
            </button>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {result.cleared && hasNextStage ? (
                <button
                  className="btn-kid btn-primary"
                  onClick={() => {
                    soundManager.playButton();
                    onNextStage();
                  }}
                  style={{ width: '100%', fontSize: 22 }}
                >
                  🚀 다음 코스로 출발!
                </button>
              ) : (
                <button
                  className="btn-kid btn-primary"
                  onClick={() => {
                    soundManager.playButton();
                    onReplay();
                  }}
                  style={{ width: '100%', fontSize: 22 }}
                >
                  🔄 다시 달리기!
                </button>
              )}

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <button
                  className="btn-kid btn-sun"
                  onClick={() => {
                    soundManager.playButton();
                    onReplay();
                  }}
                  style={{ fontSize: 17, padding: '10px 14px' }}
                >
                  🔄 한 번 더!
                </button>
                <button
                  className="btn-kid btn-cream"
                  onClick={() => {
                    soundManager.playButton();
                    onHome();
                  }}
                  style={{ fontSize: 17, padding: '10px 14px' }}
                >
                  🏠 홈으로
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
