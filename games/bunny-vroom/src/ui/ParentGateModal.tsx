import React, { useMemo, useState } from 'react';
import { soundManager } from '../engine/SoundManager';
import { ControlMode, GameSettings } from '../store/saveStore';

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
  const quiz = useMemo(() => {
    const a = 4 + Math.floor(Math.random() * 5);
    const b = 3 + Math.floor(Math.random() * 6);
    const answer = a + b;
    const choices = [answer, answer + 2, answer - 1].sort(() => Math.random() - 0.5);
    return { a, b, answer, choices };
  }, []);

  const [unlocked, setUnlocked] = useState(false);
  const [wrongMsg, setWrongMsg] = useState(false);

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
          <div style={{ textAlign: 'center', padding: '12px 0' }}>
            <div style={{ fontSize: 16, fontWeight: 800, marginBottom: 14 }}>
              보호자 확인: 아래 덧셈의 정답을 눌러주세요
            </div>
            <div style={{ fontSize: 34, fontWeight: 900, marginBottom: 16 }}>
              {quiz.a} + {quiz.b} = ?
            </div>
            <div style={{ display: 'flex', justifyContent: 'center', gap: 14 }}>
              {quiz.choices.map((val) => (
                <button
                  key={val}
                  className="btn-kid btn-sky"
                  style={{ minWidth: 84, fontSize: 24 }}
                  onClick={() => {
                    if (val === quiz.answer) {
                      soundManager.playStar(3);
                      setUnlocked(true);
                    } else {
                      soundManager.playBump();
                      setWrongMsg(true);
                    }
                  }}
                >
                  {val}
                </button>
              ))}
            </div>
            {wrongMsg && (
              <div style={{ marginTop: 12, color: '#FB7185', fontWeight: 800 }}>
                다시 한 번 눌러주세요!
              </div>
            )}
          </div>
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

            {/* Play Timer */}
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
