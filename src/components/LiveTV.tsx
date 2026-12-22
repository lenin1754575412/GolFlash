// GOLFLASH_GLOBAL_THEME
import { useGolTheme, gfStyle, gfColor, gfColors } from "../services/globalTheme";
import TVPlayer, { OfficialTVPage, type TVPlatform } from './TVPlayer';
import React, { useState } from 'react';
import {
  View,
  Text,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
} from 'react-native';

import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';

const GREEN = '#20E733';

const FUTBOL_LIBRE = {
    name: 'Fútbol Libre',
    url: 'https://futbol-libre.com/',
    domains: ['futbol-libre.com'],
};

const CHANNELS = [
  {
    id: 'fifa',
    name: 'FIFA+ en DAZN',
    description: 'Partidos gratuitos seleccionados',
    url: 'https://www.fifa.com/es/dazn',
    domains: ['fifa.com', 'dazn.com'],
    color: '#164E63',
    label: 'FIFA+',
  },
  {
    id: 'uefa',
    name: 'UEFA.tv',
    description: 'Competiciones juveniles, femeninas y futsal',
    url: 'https://www.uefa.tv/',
    domains: ['uefa.tv', 'uefa.com'],
    color: '#1E3A8A',
    label: 'UEFA',
  },
  {
    id: 'l1max',
    name: 'L1MAX',
    description: 'Fútbol peruano · requiere suscripción',
    url: 'https://www.l1max.com/es',
    domains: ['l1max.com'],
    color: '#334155',
    label: 'L1MAX',
  },
  {
    id: 'youtube',
    name: 'FIFA YouTube',
    description: 'Videos y transmisiones oficiales',
    url: 'https://www.youtube.com/@fifa',
    domains: ['youtube.com'],
    color: '#B91C1C',
    label: 'YT',
  },
  {
    id: 'l1youtube',
    name: 'L1MAX YouTube',
    description: 'Contenido oficial del fútbol peruano',
    url: 'https://www.youtube.com/channel/UCGVHVLD7Nzw0zdIwbVhE3vw',
    domains: ['youtube.com'],
    color: '#166534',
    label: 'L1',
  },
];

export default function LiveTV() {
  const gfDark = useGolTheme();

  const [visible, setVisible] = useState(false);

  const [platform, setPlatform] = useState<TVPlatform | null>(null);
  function back() {
    if (platform) setPlatform(null);
    else setVisible(false);
  }

  return (
    <>
      <Pressable
        style={gfStyle(s.banner, gfDark)}
        onPress={() => { setPlatform(FUTBOL_LIBRE); setVisible(true); }}
      >
        <Ionicons
          name="tv-outline"
          size={24}
          color={gfColor(GREEN, gfDark, "text")}
        />

        <View style={gfStyle({ flex: 1 }, gfDark)}>
          <Text style={gfStyle(s.bannerTitle, gfDark)}>
            GOLFLASH TV
          </Text>

          <Text style={gfStyle(s.subtitle, gfDark)}>
            Fútbol y transmisiones deportivas
          </Text>
        </View>

        <Ionicons
          name="play-circle"
          size={29}
          color={gfColor(GREEN, gfDark, "text")}
        />
      </Pressable>

      <Modal
        visible={visible}
        animationType="slide"
        onRequestClose={back}
      >
        <SafeAreaView style={gfStyle(s.root, gfDark)}>
          <View style={gfStyle(s.header, gfDark)}>
            <Pressable
              onPress={back}
              hitSlop={12}
            >
              <Ionicons
                name="arrow-back"
                size={26}
                color={gfColor("#FFFFFF", gfDark, "text")}
              />
            </Pressable>

            <Text style={gfStyle(s.brand, gfDark)}>
              GOL<Text style={gfStyle({ color: GREEN }, gfDark)}>
                FLASH TV
              </Text>
            </Text>

            <Ionicons
              name="tv-outline"
              size={25}
              color={gfColor(GREEN, gfDark, "text")}
            />
          </View>

          {visible && platform ? <OfficialTVPage key={platform.url} platform={platform}/> : visible ? <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={gfStyle(s.content, gfDark)}>
            <View style={gfStyle(s.hero, gfDark)}>
    <Ionicons name="football-outline" size={55} color={gfColor(GREEN, gfDark, "text")} />

    <Text style={gfStyle(s.heroTitle, gfDark)}>
        Fútbol Libre
    </Text>

    <Pressable
        style={gfStyle(s.channel, gfDark)}
        onPress={() => setPlatform(FUTBOL_LIBRE)}
    >
        <Ionicons name="play-circle" size={28} color={gfColor(GREEN, gfDark, "text")} />
        <Text style={gfStyle(s.channelTitle, gfDark)}>
            Ver agenda de partidos
        </Text>
    </Pressable>
</View>

            <Text style={gfStyle(s.section, gfDark)}>
              PLATAFORMAS OFICIALES
            </Text>

            {CHANNELS.map(channel => (
              <Pressable
                key={channel.id}
                style={gfStyle(s.channel, gfDark)}
                onPress={() => setPlatform(channel)}
              >
                <View style={gfStyle([
                  s.logo,
                  { backgroundColor: channel.color },
                ], gfDark)}>
                  <Text style={gfStyle(s.logoText, gfDark)}>
                    {channel.label}
                  </Text>
                </View>

                <View style={gfStyle({ flex: 1 }, gfDark)}>
                  <Text style={gfStyle(s.channelTitle, gfDark)}>
                    {channel.name}
                  </Text>

                  <Text style={gfStyle(s.subtitle, gfDark)}>
                    {channel.description}
                  </Text>
                  <Text style={gfStyle({ color: GREEN, fontSize: 11, marginTop: 4 }, gfDark)}>Abrir dentro de GolFlash</Text>
                </View>

                <Ionicons
                  name="play-circle-outline"
                  color={gfColor(GREEN, gfDark, "text")}
                  size={29}
                />
              </Pressable>
            ))}

            <View style={gfStyle(s.notice, gfDark)}>
              <Ionicons
                name="information-circle-outline"
                size={23}
                color={gfColor(GREEN, gfDark, "text")}
              />

              <Text style={gfStyle(s.noticeText, gfDark)}>
                Las señales dependen del país y de los derechos de transmisión. Algunas plataformas necesitan una cuenta o suscripción y otras no permiten reproducción integrada.
              </Text>
            </View>

          </ScrollView> : null}
        </SafeAreaView>
      </Modal>
    </>
  );
}

const s = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#101512',
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 14,
    marginBottom: 12,
    padding: 14,
    gap: 12,
    borderRadius: 14,
    backgroundColor: '#263B25',
    borderWidth: 1,
    borderColor: '#385735',
  },
  bannerTitle: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
    gap: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#414141',
  },
  brand: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '800',
  },
  content: {
    padding: 16,
    paddingBottom: 40,
  },
  hero: {
    alignItems: 'center',
    backgroundColor: '#142014',
    borderRadius: 20,
    paddingVertical: 35,
    gap: 12,
    marginBottom: 25,
  },
  heroTitle: {
    color: '#FFFFFF',
    fontSize: 25,
    fontWeight: '800',
  },
  section: {
    color: GREEN,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.3,
    marginBottom: 14,
  },
  channel: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#151A16',
    borderWidth: 1,
    borderColor: '#353935',
    padding: 16,
    borderRadius: 15,
    gap: 13,
    marginBottom: 12,
  },
  logo: {
    width: 56,
    height: 56,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  channelTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 6,
  },
  subtitle: {
    color: '#ABABAB',
    fontSize: 12,
    lineHeight: 18,
  },
  notice: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    backgroundColor: '#293D24',
    borderRadius: 12,
    gap: 12,
    marginTop: 16,
  },
  noticeText: {
    flex: 1,
    color: '#CCCCCC',
    fontSize: 12,
    lineHeight: 19,
  },
  footer: {
    color: '#777777',
    textAlign: 'center',
    marginTop: 30,
    fontSize: 12,
    letterSpacing: 2,
  },
});
