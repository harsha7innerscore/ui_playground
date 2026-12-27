export const nf = new Intl.NumberFormat("en-US");

export function formatHours(h: number | null): string {
  if (h === null) return "n/a";
  if (h < 1) return `${Math.max(1, Math.round(h * 60))} min`;
  if (h < 48) return `${Math.round(h * 10) / 10} hrs`.replace(".0 ", " ");
  return `${Math.round(h / 24)} days`;
}

export function formatDate(iso: string): string {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-US", { month: "long", day: "numeric", timeZone: "UTC" });
}

export function pct(n: number): string {
  return `${Math.round(n * 100)}%`;
}
