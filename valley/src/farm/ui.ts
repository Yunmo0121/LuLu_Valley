// The farm's pop-up boards: seeds, bag, tasks, shop and settings. Plain HTML over the
// game so text stays sharp and buttons are big enough for a finger.
import { t } from '../i18n/t';
import type { Player } from '../logic/types';
import { images } from '../map/maps';
import { iconUrl } from './art';
import { CROP_IDS, CROPS, TASKS, taskProgress, type CropId, type FarmSave } from './logic';

export interface FarmUi {
  farm: () => FarmSave;
  seed: () => CropId;
  payer: () => Player;
  wallet: () => number;
  muted: () => boolean;
  pick: (crop: CropId) => void;
  buy: (crop: CropId, n: number) => boolean;
  sell: (crop: CropId, n: number) => boolean;
  claim: (id: string) => boolean;
  swap: () => void;
  toggleSound: () => boolean;
  back: () => void;
}

type Key = Parameters<typeof t>[0];
export const cropLabel = (crop: CropId) => t(`farm.crop.${crop}` as Key);

let current: { name: string; ui: FarmUi } | null = null;
let line = 'shop.hello';

export function root(): HTMLElement {
  let el = document.getElementById('farmPanel');
  if (!el) {
    el = document.createElement('div');
    el.id = 'farmPanel';
    el.hidden = true;
    document.body.appendChild(el);
    el.addEventListener('click', (e) => {
      if (e.target === el) closePanel();
    });
  }
  return el;
}

export function closePanel(): boolean {
  const el = document.getElementById('farmPanel');
  const was = !!el && !el.hidden;
  if (el) el.hidden = true;
  current = null;
  return was;
}

export function openPanel(name: string, ui: FarmUi): void {
  if (name === 'xiaomai' && current?.name !== 'xiaomai') line = 'shop.hello';
  current = { name, ui };
  render();
}

function render() {
  if (!current) return;
  const { name, ui } = current;
  const el = root();
  el.hidden = false;
  const titles: Record<string, Key> = {
    seeds: 'farm.seedsTitle', bag: 'farm.bagTitle', tasks: 'farm.tasksTitle', shop: 'farm.shopTitle', settings: 'farm.settingsTitle',
    xiaomai: 'shop.name', sell: 'shop.sellTitle',
  };
  const body = { seeds, bag, sell: bag, tasks, shop, settings, xiaomai }[name as 'seeds']?.(ui) ?? '';
  el.innerHTML = `<section class="board" role="dialog" aria-label="${t(titles[name])}">
    <header><h2>${t(titles[name])}</h2><button class="x" data-do="close" aria-label="${t('farm.close')}">×</button></header>
    <div class="rows">${body}</div></section>`;
  el.querySelectorAll<HTMLElement>('[data-do]').forEach((b) =>
    b.addEventListener('click', () => {
      act(b.dataset.do!, b.dataset.crop as CropId, Number(b.dataset.n), b.dataset.id);
    }),
  );
}

function act(what: string, crop: CropId, n: number, id?: string) {
  if (!current) return;
  const ui = current.ui;
  if (what === 'close') return closePanel();
  if (what === 'pick') return ui.pick(crop);
  if (what === 'buy') ui.buy(crop, n);
  if (what === 'sell') ui.sell(crop, n);
  if (what === 'claim' && id) ui.claim(id);
  if (what === 'swap') ui.swap();
  if (what === 'sound') ui.toggleSound();
  if (what === 'shop') return openPanel('shop', ui);
  if (what === 'panel' && id) return openPanel(id, ui);
  if (what === 'chat') {
    const lines = t('shop.chat').split('\n');
    line = `shop.chat#${(lines.indexOf(chatLine()) + 1) % lines.length}`;
  }
  if (what === 'back') {
    closePanel();
    return ui.back();
  }
  render();
}

const icon = (crop: CropId) => `<img class="ic" src="${iconUrl(crop)}" alt="">`;
const coins = (n: number) => `<span class="price"><i class="coin"></i><span class="num">${n}</span></span>`;
const minutes = (crop: CropId) => {
  const m = CROPS[crop].stepMinutes * 3;
  if (m < 60) return t('minutes', { m });
  return m % 60 ? t('hours', { h: Math.floor(m / 60), m: m % 60 }) : t('farm.hoursOnly', { h: m / 60 });
};
const payerLine = (ui: FarmUi) =>
  `<p class="payer">${t('farm.payerLine', { name: ui.payer().name })} ${coins(ui.wallet())}
   <button class="btn small" data-do="swap">${t('farm.swap')}</button></p>`;

function seeds(ui: FarmUi): string {
  const s = ui.farm().seeds;
  const rows = CROP_IDS.map((c) => {
    const n = s[c] ?? 0;
    const on = c === ui.seed() ? ' on' : '';
    return `<div class="row${on}">${icon(c)}<b>${cropLabel(c)}</b><span class="count num">×${n}</span>
      ${n ? `<button class="btn" data-do="pick" data-crop="${c}">${t('farm.use')}</button>` : `<button class="btn" data-do="shop">${t('farm.toShop')}</button>`}</div>`;
  });
  return rows.join('');
}

function bag(ui: FarmUi): string {
  const p = ui.farm().produce;
  const have = CROP_IDS.filter((c) => (p[c] ?? 0) > 0);
  if (!have.length) return `<p class="empty">${t('farm.bagEmpty')}</p>`;
  return (
    payerLine(ui) +
    have
      .map((c) => {
        const n = p[c]!;
        return `<div class="row">${icon(c)}<b>${cropLabel(c)}</b><span class="count num">×${n}</span>${coins(CROPS[c].sell)}
        <button class="btn" data-do="sell" data-crop="${c}" data-n="1">${t('farm.sellOne')}</button>
        <button class="btn" data-do="sell" data-crop="${c}" data-n="${n}">${t('farm.sellAll')}</button></div>`;
      })
      .join('')
  );
}

function shop(ui: FarmUi): string {
  return (
    payerLine(ui) +
    CROP_IDS.map((c) => {
      const info = CROPS[c];
      return `<div class="row">${icon(c)}<b>${cropLabel(c)}</b>
        <span class="note">${t('farm.grows', { time: minutes(c) })} · ${t('farm.yield', { n: info.yield })}</span>${coins(info.seed)}
        <button class="btn" data-do="buy" data-crop="${c}" data-n="1">${t('farm.buyOne')}</button>
        <button class="btn" data-do="buy" data-crop="${c}" data-n="5">${t('farm.buyFive')}</button></div>`;
    }).join('')
  );
}

function tasks(ui: FarmUi): string {
  const f = ui.farm();
  return TASKS.map((task) => {
    const got = Math.min(task.goal, taskProgress(f, task.stat));
    const done = f.claimed.includes(task.id);
    const ready = !done && got >= task.goal;
    const btn = done
      ? `<span class="done">${t('farm.claimed')}</span>`
      : `<button class="btn" data-do="claim" data-id="${task.id}" ${ready ? '' : 'disabled'}>${t('farm.claim')}</button>`;
    return `<div class="row task"><b>${t(`farm.task.${task.id}` as Key, { n: task.goal })}</b>
      <span class="bar"><i style="width:${(got / task.goal) * 100}%"></i></span><span class="count num">${got}/${task.goal}</span>${coins(task.reward)}${btn}</div>`;
  }).join('');
}

function settings(ui: FarmUi): string {
  return `<div class="row"><b>${t(ui.muted() ? 'soundOff' : 'soundOn')}</b><button class="btn" data-do="sound">${t('farm.toggle')}</button></div>
    <div class="row"><b>${t('farm.payerLine', { name: ui.payer().name })}</b><button class="btn" data-do="swap">${t('farm.swap')}</button></div>
    <div class="row"><b>${t('farm.back')}</b><button class="btn" data-do="back">${t('farm.go')}</button></div>
    <p class="note">${t('farm.help')}</p>`;
}

function chatLine(): string {
  if (!line.startsWith('shop.chat#')) return '';
  return t('shop.chat').split('\n')[Number(line.slice(10))];
}

// Xiaomai behind her counter: her face is cut from the shop's painting, not redrawn
function xiaomai(): string {
  const said = line === 'shop.hello' ? t('shop.hello') : chatLine();
  return `<div class="talk"><span class="face" style="background-image:url(${images['wheat_shop_interior_composite.png']})"></span>
      <p class="said">${said}</p></div>
    <div class="row choices">
      <button class="btn" data-do="panel" data-id="shop">${t('shop.buy')}</button>
      <button class="btn" data-do="panel" data-id="sell">${t('shop.sell')}</button>
      <button class="btn" data-do="chat">${t('shop.chatBtn')}</button>
      <button class="btn" data-do="close">${t('shop.bye')}</button>
    </div>`;
}
