export type Weather = 'clear' | 'mist' | 'rain';

// per calendar day, so both players get the same sky
export function weatherAt(date: Date, hour: number): Weather {
  const day = dayHash(date);
  if (day % 6 === 0) return 'rain';
  if (day % 3 === 1 && hour >= 5 && hour < 9.5) return 'mist';
  return 'clear';
}

function dayHash(d: Date): number {
  let h = d.getFullYear() * 372 + d.getMonth() * 31 + d.getDate();
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b);
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b);
  return (h ^ (h >>> 16)) >>> 0;
}

export function weatherFrom(search: string): Weather | undefined {
  const w = new URLSearchParams(search).get('weather');
  return w === 'clear' || w === 'mist' || w === 'rain' ? w : undefined;
}
