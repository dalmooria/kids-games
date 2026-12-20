import React, { useState } from 'react';
import { soundManager } from '../engine/SoundManager';
import { ControlMode, GameSettings } from '../store/saveStore';
import { hubCoinsOn } from '../store/hub';
import { ParentQuiz } from './ParentQuiz';

interface ParentGateModalProps {
  settings: GameSettings;
  onUpdateSettings: (next: GameSettings) => void;
  onGrantBonusXp: () => void;
  onResetSave: () => void;
  onClose: () => void;
}

export const ParentGateModal: React.FC<ParentGateModalProps> = ({
  settings,
  onUpdateSettings,
  onGrantBonusXp,
  onResetSave,
  onClose,
}) => {
  const [unlocked, setUnlocked] = useState(false);

  const toggle = (patch: Partial<GameSettings>) => {
    soundManager.playButton();
    onUpdateSettings({ ...settings, ...patch });
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="card-kid"
        onClick={(e) => e.stopPropagation()}
        style={{
          width: 'min(540px, 92vw)',
          maxHeight: '90vh',
          padding: '22px 26px',
          display: 'flex',
          flexDirection: 'column',
          gap: 14,
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 style={{ margin: 0, fontSize: 22, fontWeight: 900 }}>⚙️ 어른용 설정</h2>
          <button
            className="btn-kid btn-cream"
            onClick={onClose}
            style={{ padding: '6px 14px', fontSize: 16 }}
          >
            닫기 ✕
          </button>
        </div>

        {!unlocked ? (
          <ParentQuiz onSolved={() => setUnlocked(true)} />
        ) : (
          <div className="scroll-clean" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {/* Control Mode */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
              <div>
                <div style={{ fontWeight: 900, fontSize: 16 }}>태블릿 조작 방식</div>
                <div style={{ fontSize: 12, opacity: 0.75 }}>아이가 편한 조작법을 골라주세요</div>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                {(['buttons', 'drag'] as ControlMode[]).map((mode) => (
                  <button
                    key={mode}
                    className={`btn-kid ${settings.controlMode === mode ? 'btn-primary' : 'btn-cream'}`}
                    style={{ fontSize: 14, padding: '8px 14px' }}
                    onClick={() => toggle({ controlMode: mode })}
                  >
                    {mode === 'buttons' ? '큰 버튼형' : '손가락 드래그'}
                  </button>
                ))}
              </div>
            </div>

            {/* Easy Mode */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontWeight: 900, fontSize: 16 }}>아주 쉬움 모드 (7살 보조)</div>
                <div style={{ fontSize: 12, opacity: 0.75 }}>속도를 느리게 하고 하트를 1개 더 줍니다</div>
              </div>
              <button
                className={`btn-kid ${settings.easyMode ? 'btn-mint' : 'btn-cream'}`}
                style={{ fontSize: 15, padding: '8px 16px' }}
                onClick={() => toggle({ easyMode: !settings.easyMode })}
              >
                {settings.easyMode ? '켜짐 ON' : '꺼짐 OFF'}
              </button>
            </div>

            {/* Sound & BGM */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ fontWeight: 900, fontSize: 16 }}>효과음 / 배경음악</div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  className={`btn-kid ${settings.soundEnabled ? 'btn-sky' : 'btn-cream'}`}
                  style={{ fontSize: 14, padding: '8px 14px' }}
                  onClick={() => toggle({ soundEnabled: !settings.soundEnabled })}
                >
                  효과음 {settings.soundEnabled ? '🔊' : '🔇'}
                </button>
                <button
                  className={`btn-kid ${settings.bgmEnabled ? 'btn-sky' : 'btn-cream'}`}
                  style={{ fontSize: 14, padding: '8px 14px' }}
                  onClick={() => toggle({ bgmEnabled: !settings.bgmEnabled })}
                >
                  BGM {settings.bgmEnabled ? '🎵' : '🔇'}
                </button>
              </div>
            </div>

            {/* Play Timer (게임방의 코인 시간이 켜져 있으면 숨김) */}
            {!hubCoinsOn() && (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <div>
                  <div style={{ fontWeight: 900, fontSize: 16 }}>오늘의 놀이 약속 타이머</div>
                  <div style={{ fontSize: 12, opacity: 0.75 }}>시간이 되면 토끼가 졸려하며 마무리해요</div>
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  {[null, 10, 15, 20].map((m) => (
                    <button
                      key={String(m)}
                      className={`btn-kid ${settings.playTimerMinutes === m ? 'btn-sun' : 'btn-cream'}`}
                      style={{ fontSize: 13, padding: '6px 11px' }}
                      onClick={() => toggle({ playTimerMinutes: m })}
                    >
                      {m === null ? '끄기' : `${m}분`}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <hr style={{ border: 'none', borderTop: '2px dashed #CBD5E1', width: '100%' }} />

            {/* Helper actions for parents */}
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}>
              <button
                className="btn-kid btn-pink"
                style={{ fontSize: 14, padding: '9px 14px', flex: 1 }}
                onClick={() => {
                  soundManager.playStar(5);
                  onGrantBonusXp();
                }}
              >
                🎁 보너스 경험치 +50 (선물 체험)
              </button>
              <button
                className="btn-kid btn-cream"
                style={{ fontSize: 14, padding: '9px 14px' }}
                onClick={() => {
                  if (window.confirm('저장된 캐릭터와 기록을 처음으로 되돌릴까요?')) {
                    onResetSave();
                  }
                }}
              >
                초기화
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
