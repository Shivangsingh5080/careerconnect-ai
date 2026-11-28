const R = 52;
const C = 2 * Math.PI * R;

const colorFor = (score) => (score >= 80 ? "var(--good)" : score >= 60 ? "var(--action)" : score >= 40 ? "var(--marigold)" : "var(--bad)");

// A ring that fills in proportion to the score out of 100
export default function ScoreRing({ score, grade }) {
  const filled = (Math.max(0, Math.min(100, score)) / 100) * C;
  return (
    <div className="score-ring" role="img" aria-label={`Resume score ${score} out of 100, rated ${grade}`}>
      <svg viewBox="0 0 120 120" width="132" height="132" aria-hidden="true">
        <circle cx="60" cy="60" r={R} fill="none" stroke="var(--line)" strokeWidth="10" />
        <circle
          cx="60"
          cy="60"
          r={R}
          fill="none"
          stroke={colorFor(score)}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={`${filled} ${C}`}
          transform="rotate(-90 60 60)"
        />
      </svg>
      <div className="score-text">
        <strong>{score}</strong>
        <span>out of 100</span>
      </div>
    </div>
  );
}