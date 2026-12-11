import catalog from '../data/worldBadges.json';

const index = catalog as Record<string, string[]>;

function clean(value: string) {
  return value.normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

const aliases: Record<string, string[]> = {
  'azamfc': ['Azam FC', 'Azam'],
  'pkrsvayrieng': [
    'Preah Khan Reach Svay Rieng',
    'Svay Rieng FC',
    'Svay Rieng'
  ],
  'kitcheesc': ['Kitchee SC', 'Kitchee'],
  'phnompenhcrown': [
    'Phnom Penh Crown FC',
    'Phnom Penh Crown'
  ],
  'gangwonfc': ['Gangwon FC', 'Gangwon'],
  'fcsellierbellotvlaim': [
    'FC Sellier Bellot Vlasim',
    'FC Vlasim',
    'Vlasim'
  ],
  'fcsellierbellotvlasim': [
    'FC Sellier Bellot Vlasim',
    'FC Vlasim',
    'Vlasim'
  ],
  'duklapragueii': [
    'Dukla Praha B',
    'Dukla Prague B',
    'Dukla Praha',
    'FK Dukla Praha'
  ],
  'durbancity': ['Durban City FC'],
  'kuchingcityfc': ['Kuching City', 'Kuching FA']
};

export function findWorldBadges(name: string): string[] {
  const key = clean(name);

  const names = [
    name,
    ...(aliases[key] || []),
    name.replace(/^(FC|FK|SC|CF|AC)\s+/i, ''),
    name.replace(/\s+(FC|FK|SC|CF|AC)$/i, '')
  ];

  const results: string[] = [];

  for (const value of names) {
    const matches = index[clean(value)] || [];

    // Evitar equipos diferentes con el mismo nombre.
    if (matches.length === 1) {
      results.push(matches[0]);
    }
  }

  return Array.from(new Set(results));
}