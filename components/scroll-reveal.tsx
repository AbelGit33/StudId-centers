import type { CSSProperties, HTMLAttributes } from "react";

type ScrollRevealProps = HTMLAttributes<HTMLDivElement> & { delay?: number };

export function ScrollReveal({ children, className, delay = 0, style, ...props }: ScrollRevealProps) {
  return (
    <div
      {...props}
      data-scroll-reveal=""
      className={className ? `scroll-reveal ${className}` : "scroll-reveal"}
      style={{ ...style, "--scroll-reveal-delay": `${delay}s` } as CSSProperties}
    >
      {children}
    </div>
  );
}
