import React, { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useEvent } from 'expo';
import { useVideoPlayer, VideoView } from 'expo-video';
import { WebView } from 'react-native-webview';
import { Ionicons } from '@expo/vector-icons';
import { useGolTheme, gfStyle, gfColor } from '../services/globalTheme';

const GREEN = '#20E733';
const DEMO = 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4';

export type TVPlatform = { name: string; url: string; domains: readonly string[] };

export function directMedia(value: string) {
  try {
    const url = new URL(value.trim());
    if (url.protocol !== 'https:' || url.username || url.password) return null;
    const path = url.pathname.toLowerCase();
    if (path.endsWith('.m3u8')) return { uri: url.toString(), contentType: 'hls' as const };
    if (path.endsWith('.mp4')) return { uri: url.toString(), contentType: 'progressive' as const };
  } catch {}
  return null;
}

export function officialNavigation(value: string, domains: readonly string[]) {
  if (value === 'about:blank') return true;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password &&
      domains.some(domain => url.hostname === domain || url.hostname.endsWith('.' + domain));
  } catch { return false; }
}

function NativeVideo({ source }: { source: NonNullable<ReturnType<typeof directMedia>> }) {
  const dark = useGolTheme();
  const player = useVideoPlayer(source, p => { p.play(); });
  const { status } = useEvent(player, 'statusChange', { status: player.status });
  const { isPlaying } = useEvent(player, 'playingChange', { isPlaying: player.playing });
  const label = status === 'error' ? 'No se pudo reproducir la señal'
    : status === 'loading' || status === 'idle' ? 'Conectando con la señal…'
    : isPlaying ? 'Reproduciendo' : 'Reproducción en pausa';
  return (
    <View style={{gap: 10}}>
      <View style={s.videoBox}>
        <VideoView player={player} style={StyleSheet.absoluteFillObject} nativeControls contentFit="contain" fullscreenOptions={{enable: true}} />
        {(status === 'loading' || status === 'idle') && <View pointerEvents="none" style={s.videoLoading}><ActivityIndicator size="large" color={GREEN}/></View>}
      </View>
      <View style={gfStyle(s.status, dark)}>
        <Ionicons name={status === 'error' ? 'alert-circle-outline' : 'play-circle-outline'} size={20} color={gfColor(GREEN, dark, 'text')}/>
        <Text style={gfStyle(s.text, dark)}>{label}</Text>
      </View>
      {status === 'error' ? <Text style={gfStyle(s.muted, dark)}>Comprueba el enlace, tu conexión y que la señal permita reproducción en aplicaciones. Puedes reintentar.</Text> : null}
    </View>
  );
}

export function OfficialTVPage({ platform }: { platform: TVPlatform }) {
  const dark = useGolTheme();
  const [reload, setReload] = useState(0);
  const [notice, setNotice] = useState('');
  function retry() { setNotice(''); setReload(n => n+1); }
  return (
    <View style={gfStyle(s.page, dark)}>
      <View style={gfStyle(s.pageHeader, dark)}>
        <View style={{flex: 1}}>
          <Text style={gfStyle(s.title, dark)}>{platform.name}</Text>
          <Text style={gfStyle(s.muted, dark)}>Plataforma oficial · dentro de GolFlash</Text>
        </View>
        <Pressable accessibilityLabel="Recargar plataforma" onPress={retry} hitSlop={12}>
          <Ionicons name="refresh-outline" size={26} color={gfColor(GREEN, dark, 'text')}/>
        </Pressable>
      </View>
      {notice ? <Text style={gfStyle(s.notice, dark)} accessibilityLiveRegion="polite">{notice}</Text> : null}
      <WebView
        key={reload}
        source={{uri: platform.url}}
        originWhitelist={['*']}
        onShouldStartLoadWithRequest={request => {
          const allowed = officialNavigation(request.url, platform.domains);
          if (!allowed) setNotice('Se bloqueó una página externa. Continúa dentro de GolFlash.');
          return allowed;
        }}
        onOpenWindow={() => setNotice('No se abrió una ventana externa.')}
        onNavigationStateChange={state => {
          if (!officialNavigation(state.url, platform.domains)) {
            setNotice('La plataforma intentó salir de GolFlash. Vuelve a cargarla.');
          }
        }}
        javaScriptEnabled domStorageEnabled
        allowsFullscreenVideo allowsInlineMediaPlayback
        javaScriptCanOpenWindowsAutomatically={false}
        setSupportMultipleWindows={true}
        mixedContentMode="never"
        allowFileAccess={false}
        allowFileAccessFromFileURLs={false}
        allowUniversalAccessFromFileURLs={false}
        startInLoadingState
        style={{flex: 1}}
        renderLoading={() => <View style={gfStyle(s.loading, dark)}><ActivityIndicator color={gfColor(GREEN, dark, 'text')} size="large"/><Text style={gfStyle(s.text, dark)}>Cargando plataforma…</Text></View>}
        renderError={() => <View style={gfStyle(s.loading, dark)}>
          <Ionicons name="cloud-offline-outline" size={42} color={gfColor(GREEN, dark, 'text')}/>
          <Text style={gfStyle(s.title, dark)}>No se pudo abrir</Text>
          <Text style={gfStyle(s.muted, dark)}>La plataforma puede requerir su propia aplicación, una cuenta o una suscripción.</Text>
          <Pressable style={gfStyle(s.button, dark)} onPress={retry}><Text style={s.buttonText}>Reintentar</Text></Pressable>
        </View>}
      />
      <Text style={gfStyle(s.footer, dark)}>La reproducción depende de los permisos y disponibilidad de la plataforma.</Text>
    </View>
  );
}

export default function TVPlayer() {
  const dark = useGolTheme();
  const [url, setUrl] = useState('');
  const [source, setSource] = useState<ReturnType<typeof directMedia>>(null);
  const [revision, setRevision] = useState(0);
  const [error, setError] = useState('');
  const [demo, setDemo] = useState(false);
  function play(value: string, isDemo = false) {
    const media = directMedia(value);
    if (!media) { setError('Introduce un enlace HTTPS directo a un video MP4 o una señal HLS (.m3u8) autorizada.'); return; }
    setError(''); setDemo(isDemo); setSource(media); setRevision(r => r+1);
  }
  return (
    <View style={gfStyle(s.card, dark)}>
      <View style={s.row}>
        <Ionicons name="tv-outline" color={gfColor(GREEN, dark, 'text')} size={24}/>
        <Text style={gfStyle([s.title, {flex: 1}], dark)}>Reproductor GolFlash</Text>
      </View>
      {source ? (
        <>
          <Text style={gfStyle(s.muted, dark)}>{demo ? 'Video de prueba · no es una transmisión deportiva' : 'Señal seleccionada'}</Text>
          <NativeVideo key={revision} source={source}/>
          <View style={s.row}>
            <Pressable style={gfStyle(s.outline, dark)} onPress={() => setRevision(r => r+1)}><Ionicons name="refresh-outline" size={19} color={gfColor(GREEN,dark,'text')}/><Text style={gfStyle(s.text,dark)}>Recargar</Text></Pressable>
            <Pressable style={gfStyle(s.outline, dark)} onPress={() => setSource(null)}><Ionicons name="close-outline" size={19} color={gfColor(GREEN,dark,'text')}/><Text style={gfStyle(s.text,dark)}>Cerrar video</Text></Pressable>
          </View>
        </>
      ) : (
        <View style={s.videoBox}>
          <Ionicons name="play-circle-outline" size={58} color={GREEN}/>
          <Text style={s.videoLabel}>Selecciona una señal</Text>
        </View>
      )}
      <Text style={gfStyle(s.muted,dark)}>Pega un enlace directo de video que tengas permiso de reproducir.</Text>
      <TextInput style={gfStyle(s.input,dark)} value={url} onChangeText={setUrl} autoCorrect={false} autoCapitalize="none" keyboardType="url" placeholder="https://…/video.m3u8" placeholderTextColor={gfColor('#ABABAB',dark,'text')} accessibilityLabel="Enlace de video autorizado"/>
      {error ? <Text style={gfStyle(s.notice,dark)} accessibilityLiveRegion="polite">{error}</Text> : null}
      <Pressable style={gfStyle(s.button,dark)} onPress={() => play(url)}><Ionicons name="play" color="#101810" size={21}/><Text style={s.buttonText}>Reproducir dentro de GolFlash</Text></Pressable>
      <Pressable onPress={() => play(DEMO,true)} style={gfStyle(s.test,dark)}><Text style={gfStyle(s.text,dark)}>Probar el reproductor</Text></Pressable>
    </View>
  );
}

const s = StyleSheet.create({
  card:{backgroundColor:'#151A16',borderColor:'#353935',borderWidth:1,borderRadius:16,padding:14,gap:12,marginBottom:20},
  row:{flexDirection:'row',alignItems:'center',gap:9},
  title:{color:'#FFFFFF',fontSize:17,fontWeight:'800'},
  text:{color:'#FFFFFF',fontSize:13,fontWeight:'600',flexShrink:1},
  muted:{color:'#ABABAB',fontSize:12,lineHeight:18},
  videoBox:{backgroundColor:'#000000',aspectRatio:16/9,borderRadius:10,overflow:'hidden',justifyContent:'center',alignItems:'center',gap:9},
  videoLabel:{color:'#FFFFFF',fontWeight:'600',fontSize:15},
  videoLoading:{...StyleSheet.absoluteFillObject,alignItems:'center',justifyContent:'center'},
  status:{flexDirection:'row',gap:7,alignItems:'center',backgroundColor:'#252525',padding:10,borderRadius:8},
  input:{backgroundColor:'#252525',borderColor:'#414141',borderWidth:1,borderRadius:9,padding:12,color:'#FFFFFF',fontSize:13},
  button:{backgroundColor:GREEN,padding:14,borderRadius:10,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:8},
  buttonText:{color:'#101810',fontWeight:'800',fontSize:13,textAlign:'center'},
  outline:{flex:1,borderColor:'#20A92D',borderWidth:1,padding:11,borderRadius:9,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:6},
  test:{alignItems:'center',padding:10},
  page:{flex:1,backgroundColor:'#101512'},
  pageHeader:{flexDirection:'row',alignItems:'center',padding:14,gap:10,borderBottomWidth:1,borderColor:'#353935'},
  notice:{color:'#FFD449',backgroundColor:'#252525',padding:10,fontSize:12,lineHeight:18},
  loading:{...StyleSheet.absoluteFillObject,backgroundColor:'#151A16',alignItems:'center',justifyContent:'center',padding:24,gap:12},
  footer:{color:'#ABABAB',fontSize:11,lineHeight:16,textAlign:'center',padding:10}
});
