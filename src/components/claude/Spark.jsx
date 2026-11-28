// An original eight-ray spark in Claude's warm orange: a nod to Claude, not a copy of Anthropic's logo.
const RAYS = Array.from({ length: 8 }, (_, i) => ({ angle: i * 45, long: i % 2 === 0 }));

export default function Spark({ size = 16, color = "#d97757", className = "", title }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="-12 -12 24 24"
      className={className}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
    >
      {RAYS.map(({ angle, long }) => (
        <line
          key={angle}
          x1="0"
          y1={long ? -2 : -1.5}
          x2="0"
          y2={long ? -10.5 : -7}
          stroke={color}
          strokeWidth={long ? 2.6 : 2.2}
          strokeLinecap="round"
          transform={`rotate(${angle})`}
        />
      ))}
      <circle r="2.2" fill={color} />
    </svg>
  );
}
