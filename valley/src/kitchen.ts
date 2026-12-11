// Lulu Kitchen, the mini-game, opened over the valley when the couple walk into the
// restaurant. It's the same single-file game as on the arcade page; it pays coins into
// the shared wallet itself and says so with a message, which refreshes the cards.
import kitchenUrl from '../../minigames/kitchen/index.html?url';
import { t } from './i18n/t';

export function openKitchen(done: () => void): void {
  const box = document.createElement('div');
  box.id = 'kitchen';
  box.innerHTML = `<iframe src="${kitchenUrl}" title="${t('kitchen.title')}" allow="autoplay"></iframe>
    <button class="btn back" type="button">${t('kitchen.back')}</button>`;
  document.body.appendChild(box);
  document.body.classList.add('in-kitchen');
  const close = () => {
    window.removeEventListener('keydown', esc);
    box.remove();
    document.body.classList.remove('in-kitchen');
    done();
  };
  const esc = (e: KeyboardEvent) => {
    if (e.key === 'Escape') close();
  };
  box.querySelector('button')!.addEventListener('click', close);
  window.addEventListener('keydown', esc);
  box.querySelector('iframe')!.focus();
}
