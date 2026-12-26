import { $ } from '../utils/helpers.js';
import { toast } from './dialog.js';

/** The film loads when someone presses play. Until then it is one picture. */
export function setupFilm() {
  const video = $('#film-video'), frame = $('.film-frame'), cover = $('#film-cover');
  const close = () => {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    video.controls = false;
    video.load(); // back to the picture
    frame.classList.remove('playing');
    cover.inert = false;
  };
  const fail = () => {
    if (!frame.classList.contains('playing')) return;
    close();
    toast('The film could not load. Check your connection and press play again.');
  };
  $('#film-play').addEventListener('click', () => {
    frame.classList.add('playing');
    cover.inert = true;
    video.controls = true;
    video.focus({ preventScroll: true });
    video.play().catch((err) => { if (err.name !== 'AbortError') fail(); }); // AbortError: stopped before it began
  });
  // When no file can be reached, play() never answers. Only the last source reports it.
  video.lastElementChild.addEventListener('error', fail);
  video.addEventListener('ended', close);
  // Scrolled away: stop the sound, and leave the 3D scenes the whole graphics chip
  new IntersectionObserver(([e]) => { if (!e.isIntersecting && !video.paused) video.pause(); }).observe(frame);
}
