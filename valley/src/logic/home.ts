// The capybaras start in a tent and build up from there.
export const HOMES = ['tent', 'cottage', 'house'] as const;

export type Home = (typeof HOMES)[number];

export function homeFrom(search: string): Home | undefined {
  const home = new URLSearchParams(search).get('home');
  return HOMES.find((h) => h === home);
}
