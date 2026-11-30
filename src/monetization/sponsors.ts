export type SponsorPlacement = 'home' | 'news';

export type Sponsor = {
  id: string;
  brand: string;
  description: string;
  imageUrl?: string;
  url: string;
  cta: string;
  placements: SponsorPlacement[];
  active: boolean;
};

/**
 * Agrega aqui solamente empresas que hayan aceptado ser patrocinadoras.
 * No actives un patrocinador sin permiso ni uses logos ajenos sin autorizacion.
 *
 * Ejemplo para completar cuando tengas un acuerdo:
 *
 * {
 *   id: 'patrocinador-01',
 *   brand: 'NOMBRE REAL DE LA EMPRESA',
 *   description: 'Descripcion aprobada por el patrocinador.',
 *   imageUrl: 'https://dominio-real.com/logo.png',
 *   url: 'https://dominio-real.com',
 *   cta: 'Visitar',
 *   placements: ['home'],
 *   active: true,
 * }
 */

export const SPONSORS: Sponsor[] = [];
