// Demonstration catalogue. None of these are real products or existing brands.
// `spray` prices are for 2 to 3 sprays at the machine, `sizes` are take-home prices in rupees.

export const FORMATS = { perfume: 'Perfume', essence: 'Essence', deodorant: 'Deodorant' };

export const SCENTS = [
  {
    id: 'midnight-oud', name: 'Midnight Oud', format: 'perfume', families: ['Woody', 'Luxury-Inspired'],
    color: '#5B63D8', spray: 50, rating: 4.8, sizes: [['30 ml', 1890], ['50 ml', 2790], ['100 ml', 4290]],
    line: 'Dark resin and cool night air.',
    text: 'Oud smoke that settles instead of shouting. Black plum opens it, incense carries it, and a dry leather base keeps it close to the skin long after dinner.',
    notes: { top: ['Black plum', 'Saffron'], middle: ['Incense', 'Damask rose'], base: ['Oud', 'Leather', 'Patchouli'] },
    occasions: ['Late dinners', 'Winter weddings', 'Black tie'],
  },
  {
    id: 'velvet-rose', name: 'Velvet Rose', format: 'perfume', families: ['Floral', 'Luxury-Inspired'],
    color: '#E0567F', spray: 50, rating: 4.7, sizes: [['30 ml', 1790], ['50 ml', 2590], ['100 ml', 3990]],
    line: 'A full rose, petals and stem.',
    text: 'Rose without the powder. Lychee keeps the opening bright, the heart is all petals, and a soft musk rounds off the edges so it wears easily from noon to night.',
    notes: { top: ['Lychee', 'Pink pepper'], middle: ['Rose absolute', 'Peony'], base: ['White musk', 'Cashmere wood'] },
    occasions: ['Date night', 'Sangeet', 'Brunch'],
  },
  {
    id: 'ocean-mist', name: 'Ocean Mist', format: 'deodorant', families: ['Fresh'],
    color: '#3E9BD1', spray: 20, rating: 4.5, sizes: [['75 ml', 299], ['150 ml', 449]],
    line: 'Salt, wind and wet stone.',
    text: 'The first breath after stepping out of the water. Sea salt and mint cool the skin, driftwood keeps it from smelling like laundry.',
    notes: { top: ['Sea salt', 'Mint'], middle: ['Water lily', 'Sage'], base: ['Driftwood', 'Ambergris accord'] },
    occasions: ['After the gym', 'Commutes', 'Humid days'],
  },
  {
    id: 'amber-noir', name: 'Amber Noir', format: 'perfume', families: ['Spicy', 'Woody', 'Luxury-Inspired'],
    color: '#E58A2B', spray: 50, rating: 4.8, sizes: [['30 ml', 1890], ['50 ml', 2690], ['100 ml', 4190]],
    line: 'Warm resin with a slow burn.',
    text: 'Golden amber lit from underneath by cardamom and cinnamon. It starts as spice, turns to honeyed resin, and finishes as warm skin.',
    notes: { top: ['Cardamom', 'Bergamot'], middle: ['Cinnamon', 'Labdanum'], base: ['Amber', 'Vanilla', 'Sandalwood'] },
    occasions: ['Evenings out', 'Festive nights', 'Cold weather'],
  },
  {
    id: 'citrus-bloom', name: 'Citrus Bloom', format: 'essence', families: ['Fresh', 'Floral'],
    color: '#E9B93A', spray: 20, rating: 4.4, sizes: [['10 ml', 690], ['20 ml', 1190]],
    line: 'Orange peel and its own flower.',
    text: 'The whole orange tree at once. Zest first, then neroli, then a light trace of green stem. One drop on each wrist lifts a slow afternoon.',
    notes: { top: ['Orange zest', 'Yuzu'], middle: ['Neroli', 'Orange blossom'], base: ['Petitgrain', 'Soft cedar'] },
    occasions: ['Morning lectures', 'Day trips', 'Summer'],
  },
  {
    id: 'royal-musk', name: 'Royal Musk', format: 'perfume', families: ['Woody', 'Luxury-Inspired'],
    color: '#D8BC92', spray: 50, rating: 4.6, sizes: [['30 ml', 1690], ['50 ml', 2490], ['100 ml', 3890]],
    line: 'Clean skin, only better.',
    text: 'A quiet musk for people who do not want to be asked what they are wearing until someone leans in. Iris gives it polish, sandalwood gives it depth.',
    notes: { top: ['Pear', 'Aldehydes'], middle: ['Iris', 'Ambrette'], base: ['Musk', 'Sandalwood'] },
    occasions: ['Client meetings', 'Interviews', 'Every day'],
  },
  {
    id: 'lavender-dreams', name: 'Lavender Dreams', format: 'essence', families: ['Floral'],
    color: '#A07BEA', spray: 20, rating: 4.5, sizes: [['10 ml', 590], ['20 ml', 990]],
    line: 'A field at dusk.',
    text: 'Lavender picked late in the day, when it is softer and a little sweet. Tonka and chamomile slow everything down.',
    notes: { top: ['Lavender', 'Clary sage'], middle: ['Chamomile', 'Violet'], base: ['Tonka bean', 'Musk'] },
    occasions: ['Winding down', 'Long flights', 'Sunday'],
  },
  {
    id: 'urban-fresh', name: 'Urban Fresh', format: 'deodorant', families: ['Fresh'],
    color: '#36BDB2', spray: 20, rating: 4.3, sizes: [['75 ml', 279], ['150 ml', 429]],
    line: 'Cold metal and green tea.',
    text: 'Made for a day that starts at eight and ends after ten. Grapefruit wakes it up, green tea keeps it clean, and vetiver holds the line.',
    notes: { top: ['Grapefruit', 'Ginger'], middle: ['Green tea', 'Basil'], base: ['Vetiver', 'White cedar'] },
    occasions: ['Office days', 'Metro rides', 'After the gym'],
  },
  {
    id: 'emerald-vetiver', name: 'Emerald Vetiver', format: 'essence', families: ['Woody', 'Fresh'],
    color: '#2FB574', spray: 30, rating: 4.6, sizes: [['10 ml', 790], ['20 ml', 1390]],
    line: 'Roots after the first rain.',
    text: 'Khus, the smell of wet earth and cool grass mats in summer. Lime sharpens the top and oakmoss grounds it.',
    notes: { top: ['Lime', 'Galbanum'], middle: ['Vetiver', 'Fig leaf'], base: ['Oakmoss', 'Cedar'] },
    occasions: ['Monsoon', 'Workdays', 'Outdoors'],
  },
  {
    id: 'rain-jasmine', name: 'Rain Jasmine', format: 'perfume', families: ['Floral', 'Fresh'],
    color: '#BFE3D2', spray: 30, rating: 4.7, sizes: [['30 ml', 1590], ['50 ml', 2290], ['100 ml', 3590]],
    line: 'Night flowers, washed clean.',
    text: 'Mogra strung fresh and carried through a light shower. Airy where most jasmines are heavy, with a milky finish.',
    notes: { top: ['Rain accord', 'Pear'], middle: ['Mogra', 'Jasmine sambac'], base: ['Sandal milk', 'White musk'] },
    occasions: ['Weddings', 'Festivals', 'Evening walks'],
  },
  {
    id: 'saffron-ember', name: 'Saffron Ember', format: 'perfume', families: ['Spicy', 'Luxury-Inspired'],
    color: '#EE5535', spray: 50, rating: 4.7, sizes: [['30 ml', 1990], ['50 ml', 2890], ['100 ml', 4490]],
    line: 'Spice held over a flame.',
    text: 'Kesar and black pepper over glowing coals. Bold for the first ten minutes, then a smooth, smoky sweetness that lasts.',
    notes: { top: ['Saffron', 'Black pepper'], middle: ['Clove', 'Rose'], base: ['Guaiac wood', 'Benzoin'] },
    occasions: ['Receptions', 'Festive nights', 'Making an entrance'],
  },
  {
    id: 'cedar-smoke', name: 'Cedar Smoke', format: 'deodorant', families: ['Woody', 'Spicy'],
    color: '#C07A4C', spray: 30, rating: 4.4, sizes: [['75 ml', 319], ['150 ml', 479]],
    line: 'A cabin with the windows open.',
    text: 'Split cedar, a pinch of nutmeg and the last of the smoke. Dry, warm and easy to wear over a plain white shirt.',
    notes: { top: ['Juniper', 'Nutmeg'], middle: ['Cedar', 'Cypress'], base: ['Birch smoke', 'Tobacco leaf'] },
    occasions: ['Weekends', 'Road trips', 'Casual Fridays'],
  },
];

export const byId = Object.fromEntries(SCENTS.map((s) => [s.id, s]));
export const FILTERS = [
  ['all', 'All Fragrances'], ['perfume', 'Perfumes'], ['essence', 'Essences'], ['deodorant', 'Deodorants'],
  ['Floral', 'Floral'], ['Woody', 'Woody'], ['Fresh', 'Fresh'], ['Spicy', 'Spicy'], ['Luxury-Inspired', 'Luxury-Inspired'],
];
export const matches = (s, f) => f === 'all' || s.format === f || s.families.includes(f);
/** True when the search words appear in a scent's name, notes, families, format or occasions. */
export const mentions = (s, query) => {
  const text = [s.name, FORMATS[s.format], s.line, ...s.families, ...Object.values(s.notes).flat(), ...s.occasions].join(' ').toLowerCase();
  return query.split(/\s+/).every((word) => text.includes(word));
};
export const image = (s) => `${import.meta.env.BASE_URL}images/products/${s.id}.webp`;
