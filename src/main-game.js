import './styles/main.css';
import { Game } from './game/Game.js';

window.addEventListener('DOMContentLoaded', () => {
  // eslint-disable-next-line no-new
  new Game(document.getElementById('app'));
});
