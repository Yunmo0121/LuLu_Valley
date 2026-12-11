import { cropName, t } from './i18n/t';
import { phaseAt } from './logic/daylight';
import type { Player, PlayerId } from './logic/types';
import { images } from './map/maps';
import { CROP_FRAME, POSES, sprites } from './sprites';

export interface HudView {
  players: Player[];
  active: PlayerId;
  wallets: Record<PlayerId, number>;
  bag: Record<string, number>;
  speed: number;
  hour: number;
}

export interface HudActions {
  pick: (id: PlayerId) => void;
  toggleSound: () => boolean;
  muted: boolean;
}

const SLOTS = 6;
const ICON = 2;

const $ = (id: string) => document.getElementById(id)!;

export function setupHud(a: HudActions): void {
  $('cards').addEventListener('click', (e) => {
    const id = (e.target as HTMLElement).closest<HTMLElement>('[data-id]')?.dataset.id;
    if (id) a.pick(id as PlayerId);
  });
  $('title').textContent = t('title');
  $('subtitle').textContent = t('subtitle');
  $('back').textContent = t('back');
  $('narrow').textContent = t('desktopOnly');
  $('help').innerHTML = `<h2>${t('helpTitle')}</h2><ul>${t('help')
    .split('\n')
    .map((l) => `<li>${l}</li>`)
    .join('')}</ul>`;
  const help = $('helpBtn');
  help.addEventListener('click', () => {
    const open = $('help').hidden;
    $('help').hidden = !open;
    help.setAttribute('aria-expanded', String(open));
  });
  const sound = $('sound');
  const label = (muted: boolean) => (sound.textContent = muted ? t('soundOff') : t('soundOn'));
  label(a.muted);
  sound.addEventListener('click', () => label(a.toggleSound()));
}

export function drawHud(v: HudView): void {
  $('cards').innerHTML = v.players.map((p) => card(p, v)).join('');
  const name = v.players.find((p) => p.id === v.active)!.name;
  $('bagTitle').textContent = t('bagTitle', { name });
  const items = Object.entries(v.bag).filter(([, n]) => n > 0);
  const slots = Array.from({ length: SLOTS }, (_, i) => slot(items[i]));
  $('slots').innerHTML = slots.join('');
  $('slots').title = items.length ? '' : t('bagEmpty');
  const h = Math.floor(v.hour);
  const m = Math.floor((v.hour - h) * 60);
  const time = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  const speed = v.speed !== 1 ? `<small>${t('speed', { speed: v.speed })}</small>` : '';
  $('clock').innerHTML = `<span class="phase ${phaseAt(v.hour)}"></span><b>${t(`phase.${phaseAt(v.hour)}`)}</b><span class="num">${time}</span>${speed}`;
}

function card(p: Player, v: HudView): string {
  const on = p.id === v.active;
  const face = sprites[POSES[p.id].front];
  return `<button class="card ${p.id}${on ? ' on' : ''}" data-id="${p.id}" title="${t('switchTo', { name: p.name })}">
    <span class="face" style="background-image:url(${face})"></span>
    <span class="who"><b>${p.name}</b><span class="coins"><i class="coin"></i><span class="num">${t('coins', { coins: v.wallets[p.id] })}</span></span></span>
    ${on ? `<span class="lead">${t('leading')}</span>` : ''}
  </button>`;
}

function slot(item?: [string, number]): string {
  if (!item) return '<span class="slot"></span>';
  const [crop, count] = item;
  const size = CROP_FRAME * ICON;
  const fish = images[`${crop}.png` as keyof typeof images];
  if (crop.startsWith('fish_') && fish) {
    const look = `background-image:url(${fish});background-size:contain;background-repeat:no-repeat;background-position:center`;
    return `<span class="slot" title="${cropName(crop)}"><span class="icon fish" style="${look}"></span><span class="num">${count}</span></span>`;
  }
  const style = `background-image:url(${sprites[crop]});background-size:${size * 4}px ${size}px;background-position:-${size * 3}px 0`;
  return `<span class="slot" title="${cropName(crop)}"><span class="icon" style="${style}"></span><span class="num">${count}</span></span>`;
}

let toastTimer = 0;

export function showToast(msg: string): void {
  const el = $('toast');
  el.textContent = msg;
  el.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => el.classList.remove('on'), 2200);
}
