import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import type { Article, Match } from '../types';

export type NotificationSettings = {
  enabled: boolean;
  news: boolean;
  matches: boolean;
  favoritesOnly: boolean;
  goals: boolean;
  starts: boolean;
  ends: boolean;
};

export const defaults: NotificationSettings = {
  enabled: true,
  news: true,
  matches: true,
  favoritesOnly: true,
  goals: true,
  starts: true,
  ends: true,
};

const SETTINGS = '@golflash/notifications/settings';
const SEEN = '@golflash/notifications/seen';
const MATCHES = '@golflash/notifications/matches';
const HISTORY = '@golflash/notifications/history';

export type Notice = {
  id: string;
  title: string;
  body: string;
  date: string;
  kind: 'news' | 'match';
  data: Record<string, string>;
  read: boolean;
};

let queue = Promise.resolve();

function serial(task: () => Promise<void>) {
  queue = queue.catch(() => {}).then(task);
  return queue;
}

async function read<T>(key: string, fallback: T): Promise<T> {
  try {
    const value = await AsyncStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
}

async function write(key: string, value: unknown) {
  await AsyncStorage.setItem(key, JSON.stringify(value));
}

export async function getSettings() {
  return {
    ...defaults,
    ...await read(SETTINGS, defaults)
  };
}

export async function saveSettings(value: NotificationSettings) {
  await write(SETTINGS, value);
}

export function getHistory() {
  return read<Notice[]>(HISTORY, []);
}

export async function markAllRead() {
  await serial(async () => {
    const history = await getHistory();
    await write(HISTORY, history.map(n => ({ ...n, read: true })));
  });
}

export async function clearHistory() {
  await serial(() => write(HISTORY, []));
}

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  })
});

export async function initializeNotifications() {
  if (Platform.OS === 'web') return false;

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('matches', {
      name: 'Partidos y goles',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      sound: 'default'
    });

    await Notifications.setNotificationChannelAsync('news', {
      name: 'Noticias deportivas',
      importance: Notifications.AndroidImportance.DEFAULT,
      sound: 'default'
    });
  }

  const previous = await Notifications.getPermissionsAsync();

  if (previous.granted) return true;

  const current = await Notifications.requestPermissionsAsync();

  return current.granted;
}

async function publish(
  id: string,
  kind: 'news' | 'match',
  title: string,
  body: string,
  data: Record<string, string>
) {
  const history = await getHistory();

  if (history.some(n => n.id === id)) return;

  const notice: Notice = {
    id, kind, title, body, data,
    date: new Date().toISOString(),
    read: false
  };

  await write(HISTORY, [notice, ...history].slice(0, 200));

  if (Platform.OS === 'web') return;

  try {
    const permission = await Notifications.getPermissionsAsync();

    if (!permission.granted) return;

    await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        data,
        sound: 'default'
      },
      trigger: Platform.OS === 'android'
        ? { channelId: kind === 'news' ? 'news' : 'matches' }
        : null
    });
  } catch (error) {
    console.warn('GolFlash notification:', error);
  }
}

export function notifyNews(articles: Article[]) {
  return serial(async () => {
    if (!articles.length) return;

    const settings = await getSettings();
    const previous = await read<string[] | null>(SEEN, null);

    const ids = articles.map(a => a.id);

    await write(
      SEEN,
      Array.from(new Set([...ids, ...(previous || [])])).slice(0, 2000)
    );

    // First load: do not notify historical articles.
    if (!previous || !settings.enabled || !settings.news) return;

    const known = new Set(previous);

    for (const article of [...articles].reverse()) {
      if (known.has(article.id)) continue;

      const age = Date.now() - Date.parse(article.published || '');

      if (!Number.isFinite(age) || age > 86400000 || age < -300000) continue;

      await publish(
        'news:' + article.id,
        'news',
        article.isTransfer ? 'GolFlash - Fichajes' : 'GolFlash - Noticias',
        article.title,
        { articleId: article.id, url: article.link }
      );
    }
  });
}

export function notifyMatches(
  matches: Match[],
  favorites: Match[]
) {
  return serial(async () => {
    if (!matches.length) return;

    const settings = await getSettings();
    const previous = await read<Record<string, Match>>(MATCHES, {});
    const favoriteIds = new Set(favorites.map(m => m.id));

    for (const match of matches) {
      const old = previous[match.id];
      previous[match.id] = match;

      if (!old || !settings.enabled || !settings.matches) continue;

      if (settings.favoritesOnly && !favoriteIds.has(match.id)) continue;

      const teams = match.home + ' vs ' + match.away;
      const score = match.home + ' ' +
        (match.homeScore ?? 0) + ' - ' +
        (match.awayScore ?? 0) + ' ' + match.away;

      const data = { matchId: match.id };

      if (settings.starts &&
          old.status === 'scheduled' &&
          match.status === 'live') {
        await publish(
          match.id + ':start',
          'match', 'Comenzo el partido', teams, data
        );
      }

      const homeGoal =
        old.homeScore !== null &&
        match.homeScore !== null &&
        match.homeScore > old.homeScore;

      const awayGoal =
        old.awayScore !== null &&
        match.awayScore !== null &&
        match.awayScore > old.awayScore;

      if (settings.goals &&
          match.status === 'live' &&
          (homeGoal || awayGoal)) {
        await publish(
          match.id + ':goal:' + match.homeScore + ':' + match.awayScore,
          'match',
          'GOOOL! ' + (homeGoal && awayGoal
            ? 'Marcador actualizado'
            : homeGoal ? match.home : match.away),
          score + ' | ' + (match.minute || 'En vivo'),
          data
        );
      }

      if (settings.ends &&
          old.status === 'live' &&
          match.status === 'finished') {
        await publish(
          match.id + ':end',
          'match', 'Final del partido', score, data
        );
      }
    }

    const recent = Object.values(previous)
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 3000);

    await write(MATCHES, Object.fromEntries(
      recent.map(m => [m.id, m])
    ));
  });
}

export async function sendTestNotification() {
  await serial(() => publish(
    'test:' + Date.now(),
    'match',
    'GolFlash - Notificaciones',
    'Las notificaciones locales estan funcionando.',
    { test: 'true' }
  ));
}

export async function getPushToken() {
  if (Platform.OS === 'web' || Constants.appOwnership === 'expo') {
    return null;
  }

  const granted = await initializeNotifications();
  if (!granted) return null;

  const projectId = Constants.easConfig?.projectId ??
    Constants.expoConfig?.extra?.eas?.projectId;

  if (!projectId) return null;

  const token = await Notifications.getExpoPushTokenAsync({
    projectId
  });

  return token.data;
}