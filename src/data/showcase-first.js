// The four illustrative profiles the showcase first ran with. Nothing loads this file.
// To bring one back, copy its entry into SHOWCASE in showcase.js. Its still picture is already in public/images/showcase.

export const FIRST_PROFILES = [
  {
    id: 'citrus-burst', name: 'Citrus Burst', tagline: 'A fresh start. Every single day.',
    family: 'Citrus / Fresh',
    notes: { top: ['Bergamot', 'Lemon', 'Mandarin'], heart: ['Neroli', 'Orange Blossom'], base: ['White Musk', 'Light Woods'] },
    mood: 'Fresh, energetic and uplifting.',
    suited: 'Everyday wear, daytime outings and warm weather.',
    shopFilter: 'Fresh', // the store filter that "Explore fragrance" opens
    look: { liquid: '#FFC629', deep: '#E07F00', glow: '#E0A128', light: '#FFE1A0', accent: '#F5C74E', air: 'rays', ingredients: 'citrus' },
  },
  {
    id: 'ocean-drift', name: 'Ocean Drift', tagline: 'Carry the calm of the ocean.',
    family: 'Aquatic / Fresh',
    notes: { top: ['Sea Breeze', 'Bergamot'], heart: ['Lavender', 'Marine Accord'], base: ['Cedarwood', 'Musk'] },
    mood: 'Cool, crisp and refreshing.',
    suited: 'Casual wear, travel and summer days.',
    shopFilter: 'Fresh',
    look: { liquid: '#4CC4F2', deep: '#0B55AE', glow: '#1577BE', light: '#A9E6FF', accent: '#6CCBF0', air: 'water', ingredients: 'droplets' },
  },
  {
    id: 'velvet-oud', name: 'Velvet Oud', tagline: 'A presence that stays.',
    family: 'Woody / Oriental',
    notes: { top: ['Saffron', 'Spices'], heart: ['Rose', 'Oud'], base: ['Amber', 'Patchouli', 'Sandalwood'] },
    mood: 'Rich, warm and sophisticated.',
    suited: 'Evening occasions, celebrations and special events.',
    shopFilter: 'Woody',
    look: { liquid: '#E07A1C', deep: '#6B2204', glow: '#96531D', light: '#FFC27A', accent: '#DE9A54', air: 'smoke', ingredients: 'spice' },
  },
  {
    id: 'bloom-essence', name: 'Bloom Essence', tagline: 'Let your presence bloom.',
    family: 'Floral / Soft',
    notes: { top: ['Peony', 'Fresh Citrus'], heart: ['Jasmine', 'Rose'], base: ['Vanilla', 'White Musk'] },
    mood: 'Soft, elegant and expressive.',
    suited: 'Everyday wear, gatherings and special moments.',
    shopFilter: 'Floral',
    look: { liquid: '#FFA9BF', deep: '#DB4F86', glow: '#B04A7E', light: '#FFD3E4', accent: '#F3A3C2', air: 'haze', ingredients: 'petals' },
  },
];
