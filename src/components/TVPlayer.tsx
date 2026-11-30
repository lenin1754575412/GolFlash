import React, { useState } from 'react';

import {
  View,
  Text,
  Pressable,
  ActivityIndicator,
  StyleSheet,
  useWindowDimensions,
  Linking,
  Alert,
} from 'react-native';

import { WebView } from 'react-native-webview';
import { Ionicons } from '@expo/vector-icons';

import {
  useGolTheme,
  gfStyle,
  gfColor,
} from '../services/globalTheme';

const WEBSITE = 'https://futbol-libre.com/';

const channels = [
  { name: 'UEFA TV', url: 'https://www.uefa.tv/' },
  { name: 'FIFA', url: 'https://www.youtube.com/@fifa' },
  { name: 'L1 MAX', url: 'https://www.l1max.com/es' },
];

export default function TVPlayer() {

  const dark = useGolTheme();

  const { height } = useWindowDimensions();

  const [opened, setOpened] = useState(false);
  const [failed, setFailed] = useState(false);
  const [reload, setReload] = useState(0);

  function retry() {
    setFailed(false);
    setReload(n => n + 1);
  }

  return (

    <View style={gfStyle(s.card, dark)}>

      <View style={s.header}>

        <Ionicons
          name="tv-outline"
          size={28}
          color="#83E442"
        />

        <Text style={gfStyle(s.title, dark)}>
          GOLFLASH WEB TV
        </Text>

        <Pressable onPress={retry}>
          <Ionicons
            name="refresh-outline"
            size={26}
            color="#83E442"
          />
        </Pressable>

      </View>

      {!opened ? (

        <Pressable
          style={s.button}
          onPress={() => {
            retry();
            setOpened(true);
          }}
        >

          <Ionicons
            name="play-circle-outline"
            size={30}
            color="#101810"
          />

          <Text style={s.buttonText}>
            ABRIR FUTBOL LIBRE
          </Text>

        </Pressable>

      ) : (

        <>

          <View style={[
            s.browser,
            {
              height: Math.max(
                320,
                Math.min(height * 0.68, 700)
              )
            }
          ]}>

            {failed ? (

              <View style={s.center}>

                <Ionicons
                  name="cloud-offline-outline"
                  size={48}
                  color="#83E442"
                />

                <Text style={s.white}>
                  Pagina no disponible
                </Text>

                <Text style={s.muted}>
                  Comprueba tu conexion a Internet.
                </Text>

                <Pressable
                  style={s.button}
                  onPress={retry}
                >
                  <Text style={s.buttonText}>
                    REINTENTAR
                  </Text>
                </Pressable>

              </View>

            ) : (

              <WebView<{}>

                key={reload}

                source={{ uri: WEBSITE }}

                style={{ flex: 1 }}

                javaScriptEnabled={true}

                domStorageEnabled={true}

                allowsFullscreenVideo={true}

                allowsInlineMediaPlayback={true}

                mediaPlaybackRequiresUserAction={true}

                startInLoadingState={true}

                nestedScrollEnabled={true}

                mixedContentMode="never"

                allowFileAccess={false}

                originWhitelist={['*']}

                onShouldStartLoadWithRequest={request =>
                  request.url.startsWith('https://') ||
                  request.url === 'about:blank'
                }

                setSupportMultipleWindows={true}

                onOpenWindow={() => {
                  // No abrir ventanas emergentes externas.
                }}

                onError={() => setFailed(true)}

                renderLoading={() => (

                  <View style={s.center}>

                    <ActivityIndicator
                      size="large"
                      color="#83E442"
                    />

                    <Text style={s.muted}>
                      Cargando GolFlash TV...
                    </Text>

                  </View>

                )}

              />

            )}

          </View>

          <Pressable
            style={s.button}
            onPress={() => setOpened(false)}
          >
            <Text style={s.buttonText}>
              CERRAR PAGINA
            </Text>
          </Pressable>

        </>

      )}

      <Text style={gfStyle(s.subtitle, dark)}>
        PLATAFORMAS OFICIALES
      </Text>

      {channels.map(channel => (

        <Pressable
          key={channel.name}
          style={gfStyle(s.channel, dark)}
          onPress={() =>
            Linking.openURL(channel.url).catch(() =>
              Alert.alert('GolFlash', 'Pagina no disponible')
            )
          }
        >

          <Ionicons
            name="play-circle-outline"
            size={27}
            color="#83E442"
          />

          <Text style={gfStyle(s.name, dark)}>
            {channel.name}
          </Text>

          <Ionicons
            name="open-outline"
            size={20}
            color="#83E442"
          />

        </Pressable>

      ))}

    </View>
  );
}

const s = StyleSheet.create({

  card: {
    backgroundColor: '#151D18',
    borderRadius: 18,
    padding: 14,
    gap: 15,
    marginBottom: 20,
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },

  title: {
    flex: 1,
    color: '#83E442',
    fontSize: 18,
    fontWeight: '900',
  },

  subtitle: {
    color: '#83E442',
    fontSize: 13,
    fontWeight: '800',
    marginTop: 10,
  },

  browser: {
    width: '100%',
    backgroundColor: '#080F0A',
    borderRadius: 14,
    overflow: 'hidden',
  },

  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    gap: 15,
  },

  button: {
    backgroundColor: '#8BDD4B',
    borderRadius: 13,
    padding: 15,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
  },

  buttonText: {
    color: '#101810',
    fontWeight: '800',
    fontSize: 14,
  },

  white: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
  },

  muted: {
    color: '#BBBBBB',
    textAlign: 'center',
    fontSize: 13,
  },

  channel: {
    backgroundColor: '#263029',
    padding: 14,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },

  name: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },

});