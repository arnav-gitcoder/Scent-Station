import {
  createElement, ShoppingBag, SprayCan, ChevronLeft, ChevronRight, RotateCcw, Compass, Pointer, QrCode, Search, Heart, X, Plus, Minus,
  Trash2, Star, MapPin, Navigation, Radio, Hand, Droplets, CreditCard, Activity, Layers, Check, ArrowLeft, Copy, Mail, Play,
} from 'lucide';

const ICONS = {
  bag: ShoppingBag, spray: SprayCan, left: ChevronLeft, right: ChevronRight, reset: RotateCcw, discover: Compass, select: Pointer, qr: QrCode,
  search: Search, heart: Heart, close: X, plus: Plus, minus: Minus, trash: Trash2, star: Star, pin: MapPin, go: Navigation, iot: Radio,
  hand: Hand, level: Droplets, card: CreditCard, pulse: Activity, layers: Layers, check: Check, back: ArrowLeft, copy: Copy, mail: Mail, play: Play,
};

/** Markup for an icon, for use inside template strings. */
export const icon = (name) => {
  const svg = createElement(ICONS[name], { 'stroke-width': 1.6, 'aria-hidden': 'true' });
  svg.classList.add('ico');
  return svg.outerHTML;
};
export function fillIcons(root = document) {
  root.querySelectorAll('i[data-icon]').forEach((el) => { el.outerHTML = icon(el.dataset.icon); });
}
