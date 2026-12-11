// The mini-games, opened over the valley when the couple walk through a door: Lulu
// Kitchen in the restaurant, Lulu Adventure at the orange balloon, Lulu Gold Rush in the
// mine. They're the same single-file games as on the arcade page; each pays coins into
// the shared wallet itself and says so with a message, which refreshes the cards.
import kitchenUrl from '../../minigames/kitchen/index.html?url';
import adventureUrl from '../../minigames/adventure/index.html?url';
import goldRushUrl from '../../minigames/gold-rush/index.html?url';
import { t } from './i18n/t';

const GAMES = { kitchen: kitchenUrl, adventure: adventureUrl, goldRush: goldRushUrl };
export type MiniGame = keyof typeof GAMES;

export function openMiniGame(game: MiniGame, done: () => void): void {
  const box = document.createElement('div');
  box.id = 'kitchen';
  box.innerHTML = `<iframe src="${GAMES[game]}" title="${t(`minigame.${game}`)}" allow="autoplay"></iframe>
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
