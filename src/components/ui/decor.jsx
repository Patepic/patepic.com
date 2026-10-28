export const PETAL = "M0 0C-34 -22 -46 -62 -20 -92L0 -76L20 -92C46 -62 34 -22 0 0Z";
export const PETAL_ANGLES = [0, 72, 144, 216, 288];

export const Blossom = ({ className = "", detailed = false, ...props }) => (
  <svg className={className} viewBox="-110 -110 220 220" aria-hidden="true" fill="currentColor" strokeLinejoin="round" {...props}>
    {PETAL_ANGLES.map((a) => <path key={a} d={PETAL} transform={`rotate(${a})`} />)}
    {detailed && (
      <g fill="var(--color-honey)" stroke="none">
        {PETAL_ANGLES.map((a) => (
          <g key={a} transform={`rotate(${a + 36})`}>
            <path d="M0 -12V-36" fill="none" stroke="var(--color-honey)" strokeWidth="5" strokeLinecap="round" />
            <circle cx="0" cy="-40" r="5" />
          </g>
        ))}
        <circle r="11" />
      </g>
    )}
  </svg>
);

export const PokerChip = ({ className = "" }) => (
  <svg className={className} viewBox="0 0 1000 1000" aria-hidden="true">
    <g fill="none" stroke="currentColor">
      <circle cx="500" cy="500" r="478" strokeWidth="14" />
      <circle cx="500" cy="500" r="430" strokeWidth="72" strokeDasharray="169 168.7" />
      <circle cx="500" cy="500" r="352" strokeWidth="12" />
      <circle cx="500" cy="500" r="306" strokeWidth="8" strokeDasharray="16 16" />
      <g transform="translate(500 505) scale(2.1)" fill="currentColor" stroke="none">
        {PETAL_ANGLES.map((a) => <path key={a} d={PETAL} transform={`rotate(${a})`} />)}
      </g>
    </g>
  </svg>
);
