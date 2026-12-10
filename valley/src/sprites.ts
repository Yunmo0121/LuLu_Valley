import type { Poses } from './logic/motion';
import type { PlayerId } from './logic/types';

const files = import.meta.glob<string>('./assets/sprites/*.png', {
  eager: true,
  query: '?url',
  import: 'default',
});

export const sprites = Object.fromEntries(
  Object.entries(files).map(([path, url]) => [path.split('/').pop()!.replace('.png', ''), url]),
);

export const CROP_FRAME = 32;

// 李耘噜 has a four-frame side walk; 叶炜噜 only single poses so far, so she hops instead.
export const POSES: Record<PlayerId, Poses> = {
  li: {
    front: 'li_front',
    back: 'li_back',
    side: 'li_side',
    sideFaces: 'left',
    walk: ['li_walk0', 'li_walk1', 'li_walk2', 'li_walk3'],
    walkFaces: 'right',
  },
  ye: { front: 'ye_front', back: 'ye_back', side: 'ye_side', sideFaces: 'left', walk: [], walkFaces: 'left' },
};
