// The scroll-driven showcase: one display for every scent in the catalogue.
// Names, notes and occasions come from fragrances.js, so they are only written once. This file adds the mood and the look.
// The scroll length, bottle turns, navigation and panels all follow from this list.
import { SCENTS } from './fragrances.js';

/**
 * liquid, deep: the fragrance in the light and in its depths. glow: the air behind the bottle. light: the lamps. accent: text.
 * air: rays, water, smoke or haze (three/backdrop.js). ingredients: what floats around the bottle (three/ingredients.js).
 */
const LOOKS = {
  'midnight-oud': ['Dark, smoky and composed.', { liquid: '#6F78F0', deep: '#1B1A78', glow: '#3B40A6', light: '#C9CEFF', accent: '#A3A9FF', air: 'smoke', ingredients: 'oud' }],
  'velvet-rose': ['Romantic, plush and confident.', { liquid: '#F0587F', deep: '#94103F', glow: '#A52D57', light: '#FFC4D4', accent: '#F78FAB', air: 'haze', ingredients: 'rose' }],
  'ocean-mist': ['Cool, crisp and wide awake.', { liquid: '#4CC4F2', deep: '#0B55AE', glow: '#1577BE', light: '#A9E6FF', accent: '#6CCBF0', air: 'water', ingredients: 'droplets' }],
  'amber-noir': ['Rich, glowing and slow.', { liquid: '#F0922A', deep: '#8A3503', glow: '#A85F1A', light: '#FFD08A', accent: '#F2AE5C', air: 'smoke', ingredients: 'resin' }],
  'citrus-bloom': ['Bright, sunny and upbeat.', { liquid: '#FFC629', deep: '#E07F00', glow: '#D29A26', light: '#FFE1A0', accent: '#F5C74E', air: 'rays', ingredients: 'citrus' }],
  'royal-musk': ['Quiet, polished and close.', { liquid: '#EBCB97', deep: '#9A6A34', glow: '#8E7450', light: '#FFEBCB', accent: '#E8CDA2', air: 'haze', ingredients: 'musk' }],
  'lavender-dreams': ['Calm, soft and unhurried.', { liquid: '#A987F5', deep: '#5527B0', glow: '#6B4DBA', light: '#DDCEFF', accent: '#C3A8FF', air: 'haze', ingredients: 'lavender' }],
  'urban-fresh': ['Clean, quick and alert.', { liquid: '#3FD0C2', deep: '#066E70', glow: '#17857F', light: '#B4FFF3', accent: '#62D8CC', air: 'rays', ingredients: 'tea' }],
  'emerald-vetiver': ['Green, earthy and grounded.', { liquid: '#3CC47C', deep: '#075C36', glow: '#1B8050', light: '#BFFFD6', accent: '#66D49A', air: 'rays', ingredients: 'vetiver' }],
  'rain-jasmine': ['Airy, dewy and graceful.', { liquid: '#C4EBDA', deep: '#4E9C86', glow: '#5C9A88', light: '#EDFFF8', accent: '#BFE3D2', air: 'water', ingredients: 'jasmine' }],
  'saffron-ember': ['Bold, spiced and magnetic.', { liquid: '#F2502B', deep: '#8C1206', glow: '#A8331A', light: '#FFB48F', accent: '#FF8A6B', air: 'smoke', ingredients: 'ember' }],
  'cedar-smoke': ['Dry, warm and easygoing.', { liquid: '#C67E4C', deep: '#5C2A10', glow: '#7E4D2C', light: '#FFD2AC', accent: '#DDA277', air: 'smoke', ingredients: 'cedar' }],
};

const sentence = (items) => { const s = items.map((x, i) => (i && x !== 'Sunday' ? x[0].toLowerCase() + x.slice(1) : x)); return `${s.slice(0, -1).join(', ')} and ${s.at(-1)}.`; };

export const SHOWCASE = SCENTS.filter((s) => LOOKS[s.id]).map((s) => ({
  id: s.id, name: s.name, tagline: s.line, family: s.families.join(' / '),
  notes: { top: s.notes.top, heart: s.notes.middle, base: s.notes.base },
  mood: LOOKS[s.id][0], suited: sentence(s.occasions),
  product: s.id, // "Explore fragrance" opens this product
  look: LOOKS[s.id][1],
}));

export const FINALE = { title: 'Find Your Signature Scent', text: 'Twelve scents to try by the spray, or to take home as a bottle.', button: 'Explore the collection' };

/** How much scroll each part of the story takes, in steps. One step is one screen on desktop and less on phones (see showcase.css). */
export const PACE = { hold: 0.28, turn: 0.38, finale: 0.6, rest: 0.25 };
const n = SHOWCASE.length;
export const startOf = (i) => i * (PACE.hold + PACE.turn);
/** Where a fragrance is fully in view. Clicking its name scrolls here. */
export const stopOf = (i) => startOf(i) + PACE.hold * 0.62;
export const FINALE_AT = n * PACE.hold + (n - 1) * PACE.turn;
export const STEPS = FINALE_AT + PACE.finale + PACE.rest;
