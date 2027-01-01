export type Art = "sunburst" | "rings" | "checker" | "waves" | "dots" | "stripes";

/** Big moving shapes behind a card's content. Colour comes from the card's ink. */
export function Backdrop({ art, color }: { art: Art; color: string }) {
  return (
    <div aria-hidden className={`backdrop backdrop-${art} pointer-events-none absolute`} style={{ "--art": color } as React.CSSProperties} />
  );
}
