// How a kept item looks and is called, wherever it's shown.
import { iconUrl } from '../farm/art';
import type { CropId } from '../farm/logic';
import { cropLabel } from '../farm/ui';
import { cropName, t } from '../i18n/t';
import { images, windmillProps } from '../map/maps';
import { CROP_FRAME, sprites } from '../sprites';

type Key = Parameters<typeof t>[0];

export function itemName(item: string): string {
  if (item.startsWith('seed:')) return t('store.seed', { crop: cropLabel(item.slice(5) as CropId) });
  if (item.startsWith('produce:')) return cropLabel(item.slice(8) as CropId);
  if (item.startsWith('tool_')) return t(`store.${item}` as Key);
  if (item === 'wood') return t('store.wood');
  return cropName(item);
}

// a CSS background for the item's picture
export function itemLook(item: string, size: number): string {
  const one = (url: string) => `background-image:url(${url});background-size:contain;background-repeat:no-repeat;background-position:center`;
  if (item.startsWith('seed:') || item.startsWith('produce:')) return one(iconUrl(item.slice(item.indexOf(':') + 1) as CropId));
  if (item.startsWith('tool_')) return one(windmillProps[`windmill/${item.slice(5)}.png`]);
  if (item === 'wood') return one(windmillProps['windmill/logs.png']);
  const fish = images[`${item}.png` as keyof typeof images];
  if (fish) return one(fish);
  // the valley's crops come as a strip of growth stages: show the ripe one
  const s = size / CROP_FRAME;
  return `background-image:url(${sprites[item]});background-size:${CROP_FRAME * 4 * s}px ${size}px;background-position:-${CROP_FRAME * 3 * s}px 0`;
}
