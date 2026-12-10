const files = import.meta.glob<string>('./assets/sprites/*.png', {
  eager: true,
  query: '?url',
  import: 'default',
});

export const sprites = Object.fromEntries(
  Object.entries(files).map(([path, url]) => [path.split('/').pop()!.replace('.png', ''), url]),
);

export const CROP_FRAME = 32;
