import React, { useCallback, useEffect, useState } from 'react';
import { getCharacterById } from './data/characters';
import { getStageById, STAGES } from './data/worlds';
import { RunResult } from './engine/GameEngine';
import { soundManager } from './engine/SoundManager';
import {
  applyRunReward,
  completeUnbox,
  createDefaultSave,
  GameSettings,
  loadSave,
  persistSave,
  SaveData,
} from './store/saveStore';
import { hubCoinsOn } from './store/hub';
import { EXTEND_MINUTES, usePlayTimer } from './store/usePlayTimer';
import { GarageModal } from './ui/GarageModal';
import { GiftUnboxModal } from './ui/GiftUnboxModal';
import { ParentGateModal } from './ui/ParentGateModal';
import { ParentQuiz } from './ui/ParentQuiz';
import { PlayScreen } from './ui/PlayScreen';
import { ResultModal } from './ui/ResultModal';
import { TitleScreen } from './ui/TitleScreen';
import { WorldSelectModal } from './ui/WorldSelectModal';

type Screen = 'title' | 'playing';

export const App: React.FC = () => {
  const [save, setSave] = useState<SaveData>(() => loadSave());
  const [screen, setScreen] = useState<Screen>('title');
  const [selectedStageId, setSelectedStageId] = useState<string>(STAGES[0].id);
  const [runKey, setRunKey] = useState(0);

  const [showGarage, setShowGarage] = useState(false);
  const [showWorlds, setShowWorlds] = useState(false);
  const [showParentGate, setShowParentGate] = useState(false);
  const [unboxCharId, setUnboxCharId] = useState<string | null>(null);
  const [lastResult, setLastResult] = useState<RunResult | null>(null);

  const [portraitDismissed, setPortraitDismissed] = useState(false);
  const [askParent, setAskParent] = useState(false);

  // Gentle play timer (Parent Setting). 게임방의 코인 시간이 켜져 있으면 쓰지 않는다
  const {
    timeUp: sleepyTimeUp,
    extend: extendPlayTime,
    restart: restartPlayTimer,
  } = usePlayTimer(hubCoinsOn() ? null : save.settings.playTimerMinutes);

  // Sync audio settings
  useEffect(() => {
    soundManager.setSettings(save.settings.soundEnabled, save.settings.bgmEnabled);
  }, [save.settings.soundEnabled, save.settings.bgmEnabled]);

  const currentChar = getCharacterById(save.selectedCharacterId);
  const currentStage = getStageById(selectedStageId);
  const currentStageIdx = STAGES.findIndex((s) => s.id === selectedStageId);
  const hasNextStage = currentStageIdx >= 0 && currentStageIdx < STAGES.length - 1;

  const startStage = useCallback((stageId: string) => {
    setSelectedStageId(stageId);
    setLastResult(null);
    setShowGarage(false);
    setShowWorlds(false);
    setRunKey((k) => k + 1);
    setScreen('playing');
  }, []);

  const handleRunFinished = useCallback(
    (result: RunResult) => {
      setSave((prev) => {
        const { next } = applyRunReward(prev, {
          stageId: selectedStageId,
          cleared: result.cleared,
          starsCollected: result.starsCollected,
          xpEarned: result.xpEarned,
        });
        return next;
      });
      setLastResult(result);
    },
    [selectedStageId]
  );

  const handleUpdateSettings = (nextSettings: GameSettings) => {
    if (nextSettings.playTimerMinutes !== save.settings.playTimerMinutes) restartPlayTimer();
    setSave((prev) => {
      const next = { ...prev, settings: nextSettings };
      persistSave(next);
      return next;
    });
  };

  const handleSelectCharacter = (charId: string) => {
    setSave((prev) => {
      const next = { ...prev, selectedCharacterId: charId };
      persistSave(next);
      return next;
    });
  };

  const handleClaimUnbox = (equipNow: boolean) => {
    if (!unboxCharId) return;
    const claimedId = unboxCharId;
    setSave((prev) => completeUnbox(prev, claimedId, equipNow));
    setUnboxCharId(null);
    if (screen === 'playing' && lastResult) {
      // Jump straight into next stage or replay with the brand new cute character!
      const targetStage =
        lastResult.cleared && hasNextStage
          ? STAGES[currentStageIdx + 1].id
          : selectedStageId;
      startStage(targetStage);
    }
  };

  const handleGrantBonusXp = () => {
    setSave((prev) => {
      const { next } = applyRunReward(prev, {
        stageId: selectedStageId,
        cleared: false,
        starsCollected: 10,
        xpEarned: 50,
      });
      return next;
    });
  };

  const handleResetSave = () => {
    const fresh = createDefaultSave();
    persistSave(fresh);
    setSave(fresh);
    setSelectedStageId(STAGES[0].id);
    setScreen('title');
    setShowParentGate(false);
  };

  return (
    <div style={{ width: '100%', height: '100%', position: 'relative', overflow: 'hidden' }}>
      {screen === 'title' ? (
        <TitleScreen
          save={save}
          selectedStageId={selectedStageId}
          onStartPlay={() => startStage(selectedStageId)}
          onOpenGarage={() => setShowGarage(true)}
          onOpenWorldSelect={() => setShowWorlds(true)}
          onOpenGift={() => {
            if (save.pendingUnboxIds.length > 0) {
              setUnboxCharId(save.pendingUnboxIds[0]);
            }
          }}
          onOpenParentGate={() => setShowParentGate(true)}
        />
      ) : (
        <PlayScreen
          key={`${selectedStageId}-${runKey}`}
          character={currentChar}
          stage={currentStage}
          controlMode={save.settings.controlMode}
          easyMode={save.settings.easyMode}
          onFinish={handleRunFinished}
          onExitHome={() => {
            setLastResult(null);
            setScreen('title');
          }}
          onRestart={() => startStage(selectedStageId)}
        />
      )}

      {/* Stage Result Modal */}
      {screen === 'playing' && lastResult && !unboxCharId && (
        <ResultModal
          character={currentChar}
          result={lastResult}
          totalXpAfter={save.totalXp}
          hasNextStage={hasNextStage}
          pendingGiftCount={save.pendingUnboxIds.length}
          onOpenGift={() => {
            if (save.pendingUnboxIds.length > 0) {
              setUnboxCharId(save.pendingUnboxIds[0]);
            }
          }}
          onNextStage={() => {
            if (hasNextStage) {
              startStage(STAGES[currentStageIdx + 1].id);
            } else {
              startStage(selectedStageId);
            }
          }}
          onReplay={() => startStage(selectedStageId)}
          onHome={() => {
            setLastResult(null);
            setScreen('title');
          }}
        />
      )}

      {/* Garage Modal */}
      {showGarage && (
        <GarageModal
          save={save}
          onSelectCharacter={handleSelectCharacter}
          onOpenGiftFor={(id) => {
            setShowGarage(false);
            setUnboxCharId(id);
          }}
          onClose={() => setShowGarage(false)}
        />
      )}

      {/* World / Stage Select Modal */}
      {showWorlds && (
        <WorldSelectModal
          save={save}
          selectedStageId={selectedStageId}
          onSelectStage={(id, go) => {
            setSelectedStageId(id);
            if (go) startStage(id);
            else setShowWorlds(false);
          }}
          onClose={() => setShowWorlds(false)}
        />
      )}

      {/* 3-Tap Gift Box Character Unlock Modal */}
      {unboxCharId && (
        <GiftUnboxModal
          character={getCharacterById(unboxCharId)}
          onClaim={handleClaimUnbox}
        />
      )}

      {/* Parent Gate Settings Modal */}
      {showParentGate && (
        <ParentGateModal
          settings={save.settings}
          onUpdateSettings={handleUpdateSettings}
          onGrantBonusXp={handleGrantBonusXp}
          onResetSave={handleResetSave}
          onClose={() => setShowParentGate(false)}
        />
      )}

      {/* Gentle Sleepy Bunny Timer Modal */}
      {sleepyTimeUp && (
        <div className="modal-backdrop" style={{ zIndex: 90 }}>
          <div
            className="card-kid"
            style={{
              width: 'min(480px, 90vw)',
              padding: 28,
              textAlign: 'center',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 14,
            }}
          >
            <img
              src={currentChar.frontSprite}
              alt={currentChar.name}
              style={{ width: 150, height: 150, objectFit: 'contain' }}
            />
            <h2 style={{ margin: 0, fontSize: 28, fontWeight: 900 }}>
              🌙 {currentChar.name}가 조금 졸린가 봐요!
            </h2>
            <div style={{ fontSize: 17, fontWeight: 700, lineHeight: 1.5 }}>
              오늘 정말 신나게 달렸어!
              <br />
              우리 잠깐 눈을 쉬고, 내일 또 같이 모험하자! 💤
            </div>
            {askParent ? (
              <ParentQuiz
                onSolved={() => {
                  setAskParent(false);
                  extendPlayTime();
                }}
              />
            ) : (
              <button
                className="btn-kid btn-cream"
                style={{ fontSize: 15, padding: '8px 16px' }}
                onClick={() => setAskParent(true)}
              >
                보호자 확인: {EXTEND_MINUTES}분 더 하기
              </button>
            )}
          </div>
        </div>
      )}

      {/* Portrait Rotate Prompt (Tablet Landscape Primary) */}
      <div className={`portrait-overlay ${!portraitDismissed ? 'enabled' : ''}`}>
        <img
          src={currentChar.frontSprite}
          alt={currentChar.name}
          className="anim-float"
          style={{ width: 160, height: 160, objectFit: 'contain' }}
        />
        <div style={{ fontSize: 42 }}>📱🔄</div>
        <h2 style={{ margin: 0, fontSize: 26, fontWeight: 900 }}>
          태블릿을 가로로 돌려주세요!
        </h2>
        <div style={{ fontSize: 16, fontWeight: 700 }}>
          가로 화면으로 보면 도로와 토끼 친구가 훨씬 시원하게 보여요!
        </div>
        <button
          className="btn-kid btn-cream"
          style={{ fontSize: 15, padding: '8px 18px', marginTop: 8 }}
          onClick={() => setPortraitDismissed(true)}
        >
          이대로 볼게요
        </button>
      </div>
    </div>
  );
};
