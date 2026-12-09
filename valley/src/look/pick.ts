import looks from '../data/looks.json';
import type { Look } from './types';

export function lookFrom(search: string): Look {
  const name = new URLSearchParams(search).get('look') ?? 'sunny';
  return (looks as Record<string, Look>)[name] ?? looks.sunny;
}
