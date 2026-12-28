import '@fontsource/press-start-2p/latin-400.css';
import '@fontsource/silkscreen/latin-400.css';
import './style.css';
import { Game } from './core/Game';
import { TitleScene } from './scenes/TitleScene';
import { FONTS, forgetText } from './ui/pixels';

const canvas = document.querySelector<HTMLCanvasElement>('#game')!;
const game = new Game(canvas, () => new TitleScene());
game.goHome();
game.start();

// Canvas text doesn't trigger font loading by itself. Text drawn before then is redrawn.
void Promise.all(Object.values(FONTS).map((f) => document.fonts.load(`8px ${f}`)))
  .catch(() => undefined)
  .then(forgetText);

// Lets you poke at the running game from the console while developing.
if (import.meta.env.DEV) (window as unknown as { game: Game }).game = game;
