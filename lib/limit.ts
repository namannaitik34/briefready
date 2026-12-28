/**
 * Keeps one visitor, or a busy day, from using up the AI credit. Counts live in
 * memory, so each server instance has its own: the hard stop is the spending
 * limit set in the Claude Console.
 */
const HOUR = 3_600_000;

export function makeLimiter(perVisitorHour: number, perDay: number) {
  const visits = new Map<string, number[]>();
  let day: number[] = [];
  return (visitor: string, now = Date.now()): boolean => {
    day = day.filter((t) => now - t < 24 * HOUR);
    const mine = (visits.get(visitor) ?? []).filter((t) => now - t < HOUR);
    if (mine.length >= perVisitorHour || day.length >= perDay) return false;
    if (visits.size > 5000) visits.clear();
    visits.set(visitor, [...mine, now]);
    day.push(now);
    return true;
  };
}
