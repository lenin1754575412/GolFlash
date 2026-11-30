import { Ionicons } from '@expo/vector-icons';
import type { Section } from '../types';

export type NavigationIconName = keyof typeof Ionicons.glyphMap;

export type NavigationItem = {
  label: Section;
  icon: NavigationIconName;
  onIcon: NavigationIconName;
};

export const MAIN_NAVIGATION: NavigationItem[] = [
  { label: 'Partidos', icon: 'grid-outline', onIcon: 'grid' },
  { label: 'Favorito', icon: 'star-outline', onIcon: 'star' },
  { label: 'Explorar', icon: 'radio-button-on-outline', onIcon: 'radio-button-on' },
  { label: 'Fichaje', icon: 'swap-horizontal-outline', onIcon: 'swap-horizontal' },
  { label: 'Noticia', icon: 'newspaper-outline', onIcon: 'newspaper' },
];
