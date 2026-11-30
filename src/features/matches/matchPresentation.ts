import type { Match } from '../../types';
import { matchHour } from '../../services/football';

/** Indica si un encuentro está disputándose. */
export function isLive(match: Match): boolean {
  return match.status === 'live';
}

/** Devuelve el marcador o VS cuando todavía no hay resultado. */
export function scoreText(match: Match): string {
  if (match.status === 'scheduled' || match.status === 'postponed') {
    return 'VS';
  }

  if (match.homeScore == null || match.awayScore == null) {
    return 'VS';
  }

  return `${match.homeScore} - ${match.awayScore}`;
}

/** Texto corto del estado del partido para las tarjetas y el detalle. */
export function matchState(match: Match): string {
  if (isLive(match)) return match.minute || 'EN VIVO';
  if (match.status === 'finished') return 'FINAL';
  if (match.status === 'postponed') return 'APLAZADO';
  return matchHour(match.date);
}

/** Fecha de publicación presentada con la configuración regional peruana. */
export function publishedText(value?: string): string {
  if (!value) return 'Fecha no indicada';

  try {
    return new Intl.DateTimeFormat('es-PE', {
      timeZone: 'America/Lima',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(new Date(value));
  } catch {
    return value;
  }
}
