export interface HeroItem { id: string; lat: number; lon: number }
/** ids double as scenario slugs */
export const HERO_ITEMS: HeroItem[] = [
  { id: 'internet', lat: 35, lon: 15 }, { id: 'electricity', lat: 5, lon: 55 }, { id: 'agriculture', lat: -25, lon: 25 }, { id: 'bees', lat: 20, lon: -35 },
  { id: 'writing', lat: -8, lon: -5 }, { id: 'money', lat: 50, lon: -45 }, { id: 'smartphones', lat: -40, lon: -35 }, { id: 'sleep', lat: -5, lon: 105 },
  { id: 'zero', lat: 58, lon: 80 }, { id: 'moon', lat: 30, lon: -80 }, { id: 'satellites', lat: 55, lon: 40 },
];
