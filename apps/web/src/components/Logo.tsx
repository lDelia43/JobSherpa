export function Logo({ size = 30 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 30 30" fill="none" aria-hidden>
      <circle cx="6" cy="24" r="3" fill="#8FA692" />
      <circle cx="15" cy="13" r="3" fill="#8CA3B0" />
      <circle cx="24" cy="6" r="3.4" fill="#D9A882" />
      <path
        d="M6 24 Q9 15 15 13 Q21 11 24 6"
        stroke="#C9C2B2"
        strokeWidth="1.6"
        strokeDasharray="2 3.5"
        fill="none"
      />
    </svg>
  );
}
