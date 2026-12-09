import text from './text.json';

type Key = keyof typeof text;

export function t(key: Key, vars: Record<string, string | number> = {}): string {
  return text[key].replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k]));
}

export const cropName = (crop: string) => t(`crop.${crop}` as Key);
