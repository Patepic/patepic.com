const PETAL = "M0 0C-34 -22 -46 -62 -20 -92L0 -76L20 -92C46 -62 34 -22 0 0Z";
const PETAL_ANGLES = [0, 72, 144, 216, 288];

export const Blossom = ({ className = "", detailed = false, ...props }) => (
  <svg className={className} viewBox="-110 -110 220 220" aria-hidden="true" fill="currentColor" strokeLinejoin="round" {...props}>
    {PETAL_ANGLES.map((a) => <path key={a} d={PETAL} transform={`rotate(${a})`} />)}
    {detailed && (
      <g fill="var(--color-gold)" stroke="none">
        {PETAL_ANGLES.map((a) => (
          <g key={a} transform={`rotate(${a + 36})`}>
            <path d="M0 -12V-36" fill="none" stroke="var(--color-gold)" strokeWidth="5" strokeLinecap="round" />
            <circle cx="0" cy="-40" r="5" />
          </g>
        ))}
        <circle r="11" />
      </g>
    )}
  </svg>
);

/** One sakura petal, the same shape the blossoms are made of: the falling kind. */
export const Petal = ({ className = "", ...props }) => (
  <svg className={className} viewBox="-48 -96 96 100" aria-hidden="true" fill="currentColor" {...props}>
    <path d={PETAL} />
  </svg>
);
