// The board for the workbench and the storage: what's in the backpack, what's kept
// here, and buttons to move things across.
import type { CropId, FarmSave } from '../farm/logic';
import { closePanel, root } from '../farm/ui';
import { t } from '../i18n/t';
import { itemLook, itemName } from './items';
import { keptOnFloor, TOOLS, toolItem } from './store';

type Pile = Record<string, number>;

export interface StoreRoom {
  floor: '1f' | '2f';
  bag: () => Pile;
  farm: () => FarmSave;
  kept: () => Pile;
  save: (bag: Pile, farm: FarmSave, kept: Pile) => void;
}

// one count for an item in the backpack, whichever save it lives in
function inBag(r: StoreRoom, item: string): number {
  if (item.startsWith('seed:')) return r.farm().seeds[item.slice(5) as CropId] ?? 0;
  if (item.startsWith('produce:')) return r.farm().produce[item.slice(8) as CropId] ?? 0;
  return r.bag()[item] ?? 0;
}

function items(r: StoreRoom): string[] {
  if (r.floor === '1f') return TOOLS.map(toolItem);
  const f = r.farm();
  const all = new Set<string>(['wood']);
  for (const [k, n] of Object.entries(f.seeds)) if (n) all.add(`seed:${k}`);
  for (const [k, n] of Object.entries(f.produce)) if (n) all.add(`produce:${k}`);
  for (const [k, n] of Object.entries(r.bag())) if (n) all.add(k);
  for (const [k, n] of Object.entries(r.kept())) if (n) all.add(k);
  return [...all].filter((i) => keptOnFloor('2f', i));
}

// move n of an item into (or out of) the room, in whichever save holds it
function shift(r: StoreRoom, item: string, n: number, putIn: boolean) {
  const have = putIn ? inBag(r, item) : (r.kept()[item] ?? 0);
  if (n <= 0 || n > have) return;
  const toBag = putIn ? -n : n;
  const kept = { ...r.kept(), [item]: (r.kept()[item] ?? 0) - toBag };
  let farm = r.farm();
  const bag = { ...r.bag() };
  if (item.startsWith('seed:')) {
    const c = item.slice(5) as CropId;
    farm = { ...farm, seeds: { ...farm.seeds, [c]: (farm.seeds[c] ?? 0) + toBag } };
  } else if (item.startsWith('produce:')) {
    const c = item.slice(8) as CropId;
    farm = { ...farm, produce: { ...farm.produce, [c]: (farm.produce[c] ?? 0) + toBag } };
  } else {
    bag[item] = (bag[item] ?? 0) + toBag;
  }
  r.save(bag, farm, kept);
}

export function openStore(r: StoreRoom): void {
  const el = root();
  el.hidden = false;
  const title = t(r.floor === '1f' ? 'store.bench' : 'store.storage');
  const list = items(r);
  const rows = list
    .map((item) => {
      const a = inBag(r, item);
      const b = r.kept()[item] ?? 0;
      const btn = (what: string, n: number, label: string, off: boolean) =>
        `<button class="btn" data-do="${what}" data-item="${item}" data-n="${n}" ${off ? 'disabled' : ''}>${label}</button>`;
      return `<div class="row"><span class="ic" style="${itemLook(item, 44)}"></span><b>${itemName(item)}</b>
        <span class="note">${t('store.inBag')} <span class="num">${a}</span> · ${t('store.kept')} <span class="num">${b}</span></span>
        ${btn('put', 1, t('store.put'), !a)}${btn('put', a, t('store.putAll'), !a)}${btn('take', 1, t('store.take'), !b)}${btn('take', b, t('store.takeAll'), !b)}</div>`;
    })
    .join('');
  el.innerHTML = `<section class="board" role="dialog" aria-label="${title}">
    <header><h2>${title}</h2><button class="x" data-do="close" aria-label="${t('farm.close')}">×</button></header>
    <div class="rows"><p class="note">${t(r.floor === '1f' ? 'store.benchNote' : 'store.storageNote')}</p>${rows || `<p class="empty">${t('store.empty')}</p>`}</div></section>`;
  el.querySelectorAll<HTMLElement>('[data-do]').forEach((b) =>
    b.addEventListener('click', () => {
      const what = b.dataset.do;
      if (what === 'close') return closePanel();
      shift(r, b.dataset.item!, Number(b.dataset.n), what === 'put');
      openStore(r);
    }),
  );
}
