import React, { useEffect, useState } from 'react';
import {
  View, Text, Modal, Pressable, ScrollView,
  Switch, StyleSheet, Alert
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Notifications from 'expo-notifications';

import {
  defaults, getSettings, saveSettings,
  getHistory, markAllRead, clearHistory,
  initializeNotifications, sendTestNotification,
  type Notice, type NotificationSettings
} from '../services/notifications';

type Props = {
  dark: boolean;
  onOpen: (data: Record<string, string>) => void;
};

export default function NotificationCenter({ dark, onOpen }: Props) {
  const [visible, setVisible] = useState(false);
  const [history, setHistory] = useState<Notice[]>([]);
  const [settings, setSettings] = useState(defaults);
  const [tab, setTab] = useState('Todas');

  const bg = dark ? '#1F1F1F' : '#F5F6F7';
  const surface = dark ? '#303030' : '#FFFFFF';
  const color = dark ? '#FFFFFF' : '#202124';
  const green = '#4AAE39';

  async function refresh() {
    setHistory(await getHistory());
    setSettings(await getSettings());
  }

  useEffect(() => {
    refresh().catch(() => {});

    const timer = setInterval(() => {
      refresh().catch(() => {});
    }, 5000);

    return () => clearInterval(timer);
  }, []);

  async function change(key: keyof NotificationSettings, value: boolean) {
    const next = { ...settings, [key]: value };

    setSettings(next);
    await saveSettings(next);

    if (key === 'enabled' && value) {
      await initializeNotifications();
    }
  }

  const options: {
    key: keyof NotificationSettings;
    label: string
  }[] = [
    { key: 'enabled', label: 'Activar notificaciones' },
    { key: 'news', label: 'Noticias deportivas' },
    { key: 'matches', label: 'Partidos' },
    { key: 'favoritesOnly', label: 'Solo partidos favoritos' },
    { key: 'goals', label: 'Goles' },
    { key: 'starts', label: 'Inicio de partidos' },
    { key: 'ends', label: 'Final de partidos' }
  ];

  const unread = history.filter(n => !n.read).length;

  return (
    <>
      <Pressable
        style={{ padding: 8 }}
        accessibilityLabel="Notificaciones"
        onPress={() => {
          setVisible(true);
          refresh().catch(() => {});
        }}
      >
        <Ionicons name="notifications-outline" size={25} color={color} />

        {unread > 0 && (
          <View style={s.badge}>
            <Text style={s.badgeText}>
              {unread > 99 ? '99+' : unread}
            </Text>
          </View>
        )}
      </Pressable>

      <Modal
        visible={visible}
        animationType="slide"
        onRequestClose={() => setVisible(false)}
      >
        <SafeAreaView style={{ flex: 1, backgroundColor: bg }}>
          <View style={s.header}>
            <Pressable onPress={() => setVisible(false)}>
              <Ionicons name="arrow-back" size={26} color={color} />
            </Pressable>

            <Text style={[s.title, { color }]}>
              Notificaciones
            </Text>
          </View>

          <View style={s.tabs}>
            {['Todas', 'Noticias', 'Partidos', 'Ajustes'].map(item => (
              <Pressable
                key={item}
                onPress={() => setTab(item)}
                style={{
                  padding: 9,
                  borderRadius: 10,
                  backgroundColor: tab === item ? green : surface
                }}
              >
                <Text style={{ color: tab === item ? '#FFFFFF' : color }}>
                  {item}
                </Text>
              </Pressable>
            ))}
          </View>

          <ScrollView contentContainerStyle={{ padding: 14, gap: 12 }}>
            {tab === 'Ajustes' ? (
              <>
                {options.map(option => (
                  <View key={option.key}
                    style={[s.option, { backgroundColor: surface }]}>
                    <Text style={{ color, flex: 1 }}>
                      {option.label}
                    </Text>

                    <Switch
                      value={settings[option.key]}
                      onValueChange={value => {
                        change(option.key, value).catch(() => {});
                      }}
                      trackColor={{ true: green, false: '#777777' }}
                    />
                  </View>
                ))}

                <Pressable style={[s.option, { backgroundColor: green }]}
                  onPress={async () => {
                    try {
                      const granted = await initializeNotifications();

                      if (!granted) {
                        Alert.alert('Permiso necesario',
                          'Activa las notificaciones desde los ajustes de Android.');
                        return;
                      }

                      await sendTestNotification();
                      await refresh();
                    } catch {
                      Alert.alert('Error', 'No se pudo enviar la prueba.');
                    }
                  }}>
                  <Text style={{ color: '#FFFFFF', fontWeight: 'bold' }}>
                    Enviar notificacion de prueba
                  </Text>
                </Pressable>
              </>
            ) : (
              <>
                <View style={s.tabs}>
                  <Pressable onPress={async () => {
                    await markAllRead();
                    await refresh();
                  }}>
                    <Text style={{ color: green }}>
                      Marcar todas como leidas
                    </Text>
                  </Pressable>

                  <Pressable onPress={() => {
                    Alert.alert('Eliminar historial', 'Confirmar eliminacion', [
                      { text: 'Cancelar', style: 'cancel' },
                      {
                        text: 'Eliminar',
                        style: 'destructive',
                        onPress: async () => {
                          await clearHistory();
                          await refresh();
                        }
                      }
                    ]);
                  }}>
                    <Text style={{ color: '#EF5350' }}>Eliminar</Text>
                  </Pressable>
                </View>

                {history.filter(n =>
                  tab === 'Todas' ||
                  (tab === 'Noticias' && n.kind === 'news') ||
                  (tab === 'Partidos' && n.kind === 'match')
                ).map(n => (
                  <Pressable key={n.id}
                    style={[s.item, { backgroundColor: surface }]}
                    onPress={() => {
                      setVisible(false);
                      onOpen(n.data);
                    }}>
                    <Ionicons
                      name={n.kind === 'news' ? 'newspaper-outline' : 'football-outline'}
                      size={27}
                      color={green}
                    />

                    <View style={{ flex: 1, gap: 5 }}>
                      <Text style={{ color, fontWeight: 'bold' }}>
                        {n.title}
                      </Text>
                      <Text style={{ color }}>{n.body}</Text>
                      <Text style={{ color: '#999999', fontSize: 11 }}>
                        {new Date(n.date).toLocaleString()}
                      </Text>
                    </View>

                    {!n.read && (
                      <View style={{
                        width: 8, height: 8,
                        borderRadius: 4, backgroundColor: green
                      }} />
                    )}
                  </Pressable>
                ))}

                {history.length === 0 && (
                  <Text style={{ color, textAlign: 'center', padding: 30 }}>
                    Todavia no hay notificaciones.
                  </Text>
                )}
              </>
            )}
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </>
  );
}

const s = StyleSheet.create({
  header: {
    flexDirection: 'row', alignItems: 'center',
    gap: 15, padding: 16
  },
  title: { fontSize: 22, fontWeight: 'bold' },
  tabs: {
    flexDirection: 'row', flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 5, padding: 8
  },
  option: {
    padding: 15, borderRadius: 12,
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between'
  },
  item: {
    padding: 14, borderRadius: 12,
    flexDirection: 'row', gap: 12
  },
  badge: {
    position: 'absolute', top: 0, right: 0,
    backgroundColor: '#EF4444', borderRadius: 12,
    minWidth: 17, paddingHorizontal: 3
  },
  badgeText: {
    color: '#FFFFFF', fontSize: 10,
    textAlign: 'center', fontWeight: 'bold'
  }
});