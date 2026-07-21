const RING_COLORS = {
  high: '#8FA692',
  mid: '#8CA3B0',
  low: '#C9C2B2',
};

function ringColor(match: number): string {
  if (match >= 85) return RING_COLORS.high;
  if (match >= 65) return RING_COLORS.mid;
  return RING_COLORS.low;
}

export function MatchRing({ match, size = 62, fontSize = 21 }: { match: number; size?: number; fontSize?: number }) {
  const color = ringColor(match);
  const deg = Math.round((match / 100) * 360);
  return (
    <div
      className="match-ring"
      role="img"
      aria-label={`${match}% de afinidad con tu perfil`}
      style={{
        width: size,
        height: size,
        background: `conic-gradient(${color} ${deg}deg, var(--border-soft) ${deg}deg)`,
      }}
    >
      <span style={{ fontSize }}>{match}</span>
    </div>
  );
}
