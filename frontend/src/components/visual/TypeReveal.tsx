interface TypeRevealProps {
  text: string;
  delayMs?: number;
  speedMs?: number;
  className?: string;
}

/**
 * Recreates the crisp staggered letter scale-pop reveal from laptop.mp4 (00:01–00:03).
 */
export function TypeReveal({
  text,
  delayMs = 0,
  speedMs = 46,
  className = "",
}: TypeRevealProps) {
  return (
    <span className={className} aria-label={text}>
      {Array.from(text).map((char, index) => (
        <span
          key={index}
          aria-hidden="true"
          className="animate-letter-in"
          style={{
            animationDelay: `${delayMs + index * speedMs}ms`,
          }}
        >
          {char === " " ? "\u00A0" : char}
        </span>
      ))}
    </span>
  );
}
