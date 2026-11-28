const inrFormatter = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
const numFormatter = new Intl.NumberFormat("en-IN");

export const inr = (n: number) => inrFormatter.format(n);
export const num = (n: number) => numFormatter.format(n);
export const maskPhone = (p: string) => `${p.slice(0, 2)}XXXXXX${p.slice(-2)}`;
export const pct = (part: number, total: number) => (total ? Math.round((part / total) * 100) : 0);

export function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

export function duration(sec: number) {
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
}
