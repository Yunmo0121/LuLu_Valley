import { cropName, t } from './i18n/t';
import type { Player, PlayerId } from './logic/types';

export interface HudView {
  players: Player[];
  active: PlayerId;
  wallets: Record<PlayerId, number>;
  bag: Record<string, number>;
  speed: number;
}

const $ = (id: string) => document.getElementById(id)!;

export function setupHud(onPick: (id: PlayerId) => void): void {
  $('wallets').addEventListener('click', (e) => {
    const id = (e.target as HTMLElement).closest<HTMLElement>('[data-id]')?.dataset.id;
    if (id) onPick(id as PlayerId);
  });
  $('title').textContent = t('title');
  $('subtitle').textContent = t('subtitle');
  $('back').textContent = t('back');
  $('help').textContent = t('help');
  $('narrow').textContent = t('desktopOnly');
}

export function drawHud(v: HudView): void {
  $('wallets').innerHTML = v.players
    .map((p) => {
      const cls = p.id === v.active ? 'chip on' : 'chip';
      return `<button class="${cls}" data-id="${p.id}">${t('coins', { name: p.name, coins: v.wallets[p.id] })}</button>`;
    })
    .join('');
  const items = Object.entries(v.bag).map(([crop, count]) => t('bagItem', { crop: cropName(crop), count }));
  const name = v.players.find((p) => p.id === v.active)!.name;
  const lines = [t('playing', { name }), items.length ? t('bag', { items: items.join('、') }) : t('bagEmpty')];
  if (v.speed !== 1) lines.push(t('speed', { speed: v.speed }));
  $('status').textContent = lines.join(' · ');
}

let toastTimer = 0;

export function showToast(msg: string): void {
  const el = $('toast');
  el.textContent = msg;
  el.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => el.classList.remove('on'), 2200);
}
