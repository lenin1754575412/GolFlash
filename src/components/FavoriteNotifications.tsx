import React from 'react';
import { useEffect, useRef } from 'react';
import { Platform, View, Text, Pressable, Alert, Linking } from 'react-native';
import * as N from 'expo-notifications';
import AsyncStorage from '@react-native-async-storage/async-storage';

import type { Match } from '../types';
import {
  fromESPN,
  jsonFetch,
  peruKey,
} from '../services/football';

const CHANNEL = 'golflash-favorites';
const PREFIX = 'gf-favorite:';

let asked = false;
let queue: Promise<void> = Promise.resolve();

N.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

function serialize(task: () => Promise<void>) {

  queue = queue
    .then(task)
    .catch(error => {
      console.warn('GolFlash Notifications:', error);
    });

  return queue;
}

async function permission(ask: boolean) {

  if (Platform.OS === 'web') return false;

  if (Platform.OS === 'android') {

    await N.setNotificationChannelAsync(CHANNEL, {
      name: 'Partidos favoritos',
      importance: N.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 150, 250],
      lightColor: '#83E442',
      sound: 'default',
    });
  }

  let result = await N.getPermissionsAsync();

  if (
    ask &&
    !result.granted &&
    result.canAskAgain &&
    !asked
  ) {
    asked = true;
    result = await N.requestPermissionsAsync();
  }

  return result.granted;
}

function teams(match: Match) {
  return match.home + ' vs. ' + match.away;
}

function hour(match: Match) {

  return new Date(match.date).toLocaleTimeString(
    'es-PE',
    {
      hour: '2-digit',
      minute: '2-digit',
    }
  );
}

async function syncReminders(favorites: Match[]) {

  if (Platform.OS === 'web') return;

  const granted = await permission(
    favorites.length > 0
  );

  const existing =
    await N.getAllScheduledNotificationsAsync();

  const desired = new Map<string, {
    match: Match;
    at: number;
    title: string;
  }>();

  const now = Date.now();

  for (const match of favorites) {

    if (match.status !== 'scheduled') continue;

    const kickoff = Date.parse(match.date);

    if (!Number.isFinite(kickoff)) continue;

    const reminders = [
      {
        kind: 'before',
        at: kickoff - 15 * 60 * 1000,
        title: 'Tu partido comienza en 15 minutos',
      },
      {
        kind: 'kickoff',
        at: kickoff,
        title: 'Hora programada del partido',
      },
    ];

    for (const item of reminders) {

      if (item.at <= now + 1000) continue;

      const id = PREFIX + match.id + ':' +
        item.kind + ':' + item.at;

      desired.set(id, {
        match,
        at: item.at,
        title: item.title,
      });
    }
  }

  // Cancela avisos de partidos eliminados,
  // aplazados o con cambios de horario.

  for (const item of existing) {

    if (
      item.identifier.startsWith(PREFIX) &&
      !desired.has(item.identifier)
    ) {
      await N.cancelScheduledNotificationAsync(
        item.identifier
      );
    }
  }

  if (!granted) return;

  const saved = new Set(
    existing.map(item => item.identifier)
  );

  for (const [id, item] of desired) {

    if (saved.has(id)) continue;

    if (item.at <= Date.now() + 1000) continue;

    await N.scheduleNotificationAsync({

      identifier: id,

      content: {
        title: item.title,
        body: teams(item.match) +
          ' | ' + hour(item.match) +
          ' (hora local)',
        sound: 'default',
        data: {
          golflashFavorite: true,
          matchId: item.match.id,
        },
      },

      trigger: {
        type: N.SchedulableTriggerInputTypes.DATE,
        date: new Date(item.at),
        channelId: CHANNEL,
      },

    });
  }
}

async function notifyLive(
  fresh: Match[],
  favorites: Match[]
) {

  if (!favorites.length) return;
  if (!(await permission(false))) return;

  const ids = new Set(
    favorites.map(match => match.id)
  );

  for (const match of fresh) {

    if (
      match.status !== 'live' ||
      !ids.has(match.id)
    ) continue;

    const key =
      '@golflash/live-notified/' +
      match.id;

    if (await AsyncStorage.getItem(key)) {
      continue;
    }

    await N.scheduleNotificationAsync({

      content: {
        title: 'Partido en directo!',
        body: teams(match) +
          ' | ' +
          (match.minute || 'EN VIVO'),
        sound: 'default',
        data: {
          golflashFavorite: true,
          matchId: match.id,
        },
      },

      trigger: Platform.OS === 'android'
        ? { channelId: CHANNEL }
        : null,

    });

    await AsyncStorage.setItem(key, '1');
  }
}

// Consulta solo las ligas de los favoritos
// cercanos al inicio, mientras la app esta activa.

async function checkFavorites(
  favorites: Match[]
): Promise<Match[]> {

  const now = Date.now();
  const groups = new Map<string, Match[]>();

  for (const match of favorites) {

    if (match.source !== 'ESPN') continue;

    if (
      match.status === 'finished' ||
      match.status === 'postponed'
    ) continue;

    const date = Date.parse(match.date);

    if (!Number.isFinite(date)) continue;

    if (
      date > now + 60 * 60 * 1000 ||
      date < now - 5 * 60 * 60 * 1000
    ) continue;

    const day = peruKey(new Date(date))
      .replace(/-/g, '');

    const key = match.leagueCode + '/' + day;

    const group = groups.get(key) || [];
    group.push(match);
    groups.set(key, group);
  }

  const output: Match[] = [];

  const items = [...groups.entries()];

  for (let i = 0; i < items.length; i += 4) {

    await Promise.all(

      items.slice(i, i + 4).map(
        async ([key, group]) => {

          try {

            const [league, day] = key.split('/');

            const data = await jsonFetch(
              'https://site.api.espn.com/apis/site/v2/sports/soccer/' +
              encodeURIComponent(league) +
              '/scoreboard?dates=' +
              day + '&limit=200',
              8000
            );

            const ids = new Set(
              group.map(match => match.id)
            );

            for (const event of data?.events || []) {

              const match = fromESPN(
                event,
                league,
                group[0].league
              );

              if (match && ids.has(match.id)) {
                output.push(match);
              }
            }

          } catch {
            // Sin datos nuevos no se inventan avisos.
          }
        }
      )
    );
  }

  return output;
}

type Props = {
  testVisible?: boolean;
  favorites: Match[];
  ready: boolean;
  active: boolean;
  onOpen: (match: Match) => void;
  onFresh: (matches: Match[]) => void;
};

export default function FavoriteNotifications(
  props: Props
) {

  const latest = useRef(props);
  latest.current = props;

  const signature = props.favorites
    .map(m => m.id + ':' + m.date + ':' + m.status)
    .sort()
    .join('|');

  useEffect(() => {

    if (
      !props.ready ||
      !props.active ||
      Platform.OS === 'web'
    ) return;

    void serialize(() =>
      syncReminders(latest.current.favorites)
    );

  }, [
    props.ready,
    props.active,
    signature,
  ]);

  useEffect(() => {

    if (!props.ready || Platform.OS === 'web') {
      return;
    }

    function open(response: N.NotificationResponse) {

      const data =
        response.notification.request.content.data;

      if (!data || !data.golflashFavorite) return;

      const match = latest.current.favorites.find(
        item => item.id === data?.matchId
      );

      if (match) latest.current.onOpen(match);

      N.clearLastNotificationResponse();
    }

    const listener =
      N.addNotificationResponseReceivedListener(open);

    const last = N.getLastNotificationResponse();

    if (last) open(last);

    return () => listener.remove();

  }, [props.ready]);

  useEffect(() => {

    if (
      !props.ready ||
      !props.active ||
      Platform.OS === 'web'
    ) return;

    let stopped = false;
    let busy = false;

    async function refresh() {

      if (busy || stopped) return;

      busy = true;

      try {

        const fresh = await checkFavorites(
          latest.current.favorites
        );

        if (stopped || !fresh.length) return;

        latest.current.onFresh(fresh);

        await serialize(async () => {

          if (!stopped) {

            await notifyLive(
              fresh,
              latest.current.favorites
            );
          }
        });

      } finally {
        busy = false;
      }
    }

    void refresh();

    const timer = setInterval(
      refresh,
      60000
    );

    return () => {
      stopped = true;
      clearInterval(timer);
    };

  }, [props.ready, props.active]);

  
  // GOLFLASH_NOTIFICATION_TEST

  async function testNotification() {

    try {

      if (!(await permission(true))) {

        Alert.alert(
          'Activar notificaciones',
          'Permite las notificaciones de GolFlash.',
          [
            { text: 'Cancelar' },
            {
              text: 'Configuracion',
              onPress: () => Linking.openSettings(),
            },
          ]
        );

        return;
      }

      await N.scheduleNotificationAsync({

        content: {
          title: 'GolFlash - Notificaciones activas',
          body: 'Recibiras avisos de tus partidos favoritos.',
          sound: 'default',
        },

        trigger: Platform.OS === 'android'
          ? { channelId: CHANNEL }
          : null,

      });

    } catch (error) {

      Alert.alert(
        'No se pudo enviar',
        'Prueba desde el APK de GolFlash y revisa los permisos. ' +
        String(error)
      );

    }
  }

  if (!props.testVisible) return null;

  return (

    <View style={{
      paddingHorizontal: 15,
      paddingVertical: 8,
    }}>

      <Pressable
        onPress={testNotification}
        style={{
          backgroundColor: '#263B25',
          borderColor: '#65B845',
          borderWidth: 1,
          borderRadius: 14,
          padding: 15,
          alignItems: 'center',
        }}
      >

        <Text style={{
          color: '#A1E779',
          fontSize: 15,
          fontWeight: '800',
        }}>
          Probar notificaciones
        </Text>

        <Text style={{
          color: '#DDDDDD',
          fontSize: 12,
          marginTop: 5,
        }}>
          Enviar una notificacion a tu telefono
        </Text>

      </Pressable>

    </View>
  );
}