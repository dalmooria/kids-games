import React, { useState } from 'react';
import { soundManager } from '../engine/SoundManager';

function makeQuiz() {
  const a = 4 + Math.floor(Math.random() * 5);
  const b = 3 + Math.floor(Math.random() * 6);
  const answer = a + b;
  const choices = [answer, answer + 2, answer - 1].sort(() => Math.random() - 0.5);
  return { a, b, answer, choices };
}

/** 보호자 확인용 덧셈 문제. 틀리면 새 문제로 바뀐다. */
export const ParentQuiz: React.FC<{ onSolved: () => void }> = ({ onSolved }) => {
  const [quiz, setQuiz] = useState(makeQuiz);
  const [wrongMsg, setWrongMsg] = useState(false);

  return (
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
                onSolved();
              } else {
                soundManager.playBump();
                setWrongMsg(true);
                setQuiz(makeQuiz());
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
  );
};
