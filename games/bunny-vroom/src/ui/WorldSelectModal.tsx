import React from 'react';
import { ENDLESS_STAGE, getWorldById, STAGES } from '../data/worlds';
import { soundManager } from '../engine/SoundManager';
import { SaveData } from '../store/saveStore';

interface WorldSelectModalProps {
  save: SaveData;
  selectedStageId: string;
  onSelectStage: (stageId: string, startImmediately: boolean) => void;
  onClose: () => void;
}

export const WorldSelectModal: React.FC<WorldSelectModalProps> = ({
  save,
  selectedStageId,
  onSelectStage,
  onClose,
}) => {
  const allStages = [...STAGES, ENDLESS_STAGE];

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
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span style={{ fontSize: 28 }}>🗺️</span>
            <div>
              <h2 style={{ margin: 0, fontSize: 24, fontWeight: 900 }}>
                어디로 드라이브 갈까요?
              </h2>
              <div style={{ fontSize: 13, fontWeight: 700, opacity: 0.78 }}>
                원하는 여행 코스를 누르면 바로 출발해요!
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

        <div
          className="scroll-clean"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
            gap: 12,
            padding: '4px 2px 8px',
          }}
        >
          {allStages.map((st, idx) => {
            const world = getWorldById(st.worldId);
            const rec = save.stageRecords[st.id];
            const isSelected = selectedStageId === st.id;

            return (
              <button
                key={st.id}
                onClick={() => {
                  soundManager.playButton();
                  onSelectStage(st.id, true);
                }}
                style={{
                  appearance: 'none',
                  textAlign: 'left',
                  cursor: 'pointer',
                  fontFamily: 'inherit',
                  color: '#4A332A',
                  background: `linear-gradient(180deg, ${world.palette.skyBottom} 0%, ${world.palette.grassLight} 100%)`,
                  border: isSelected ? '4.5px solid #FF8C42' : '3.5px solid #4A332A',
                  borderRadius: 22,
                  padding: '12px 14px',
                  boxShadow: '0 5px 0 rgba(74, 51, 42, 0.24)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span
                    style={{
                      background: world.badgeColor,
                      color: '#FFF',
                      border: '2px solid #4A332A',
                      borderRadius: 999,
                      padding: '2px 10px',
                      fontSize: 12,
                      fontWeight: 900,
                    }}
                  >
                    {st.isEndless ? '♾️ 무한모드' : `코스 ${idx + 1}`}
                  </span>
                  {rec?.cleared && (
                    <span style={{ fontSize: 18 }} title="도착 성공!">
                      👑
                    </span>
                  )}
                </div>

                <div style={{ fontSize: 20, fontWeight: 900, marginTop: 2 }}>
                  {world.emoji} {st.name}
                </div>
                <div style={{ fontSize: 12, fontWeight: 700, opacity: 0.85 }}>
                  {st.isEndless
                    ? '시간 제한 없이 끝없이 별을 모아요!'
                    : `${world.name} · 목표 ${st.distance}m`}
                </div>
                <div
                  style={{
                    marginTop: 4,
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    fontSize: 13,
                    fontWeight: 900,
                  }}
                >
                  <span>최고 ⭐ {rec?.bestStars ?? 0}</span>
                  <span
                    style={{
                      background: '#FFFDF7',
                      border: '2px solid #4A332A',
                      borderRadius: 999,
                      padding: '2px 10px',
                    }}
                  >
                    출발 ▸
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
