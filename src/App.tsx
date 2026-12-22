// GOLFLASH_GLOBAL_THEME
import { useGolTheme, gfStyle, gfColor, gfColors } from "./services/globalTheme";
import WorldFootballPicker from './components/WorldFootballPicker';
import { PlayerAvatar } from './components/MatchAdvanced';
import GoalAlerts from './components/GoalAlerts';
import LiveCarousel from './components/LiveCarousel';
import LiveTV from './components/LiveTV';
import SportsHub from './components/SportsHub';
import SettingsScreen from './components/SettingsScreen';
import DatePicker from './components/DatePicker';
import { MotionView, MotionPressable, MotionScore, LivePulse, MotionDrawer } from './components/GolMotion';
import MatchAdvanced from './components/MatchAdvanced';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator, Alert, AppState, Image, Linking, Modal, Pressable,
  RefreshControl, ScrollView, StyleSheet, Text, TextInput, View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import type { Article, Match, Section } from './types';
import { dayFromOffset, getMatches, matchDayText, matchHour, peruKey } from './services/football';
import { getNews } from './services/news';
import { getTeamPlayers, type Player } from './services/players';

const C = {
  bg: '#1F1F1F', surface: '#303030', card: '#303030', raised: '#393939',
  line: '#414141', white: '#F2F2F2', subtle: '#ABABAB', green: '#4AAE39',
  red: '#EE6868', shade: 'rgba(0,0,0,0.68)',
};
const FAVORITES_KEY = '@golflash/matches/favs-v2';
const NEWS_CACHE_KEY = '@golflash/articles/cache-v2';
const MATCH_CACHE_PREFIX = '@golflash/matches/day-v2-';

type IconName = keyof typeof Ionicons.glyphMap;
const NAV: { label: Section; icon: IconName; onIcon: IconName }[] = [
  { label: 'Partidos', icon: 'grid-outline', onIcon: 'grid' },
  { label: 'Favorito', icon: 'star-outline', onIcon: 'star' },
  { label: 'Explorar', icon: 'radio-button-on-outline', onIcon: 'radio-button-on' },
  { label: 'Fichaje', icon: 'swap-horizontal-outline', onIcon: 'swap-horizontal' },
  { label: 'Noticia', icon: 'newspaper-outline', onIcon: 'newspaper' },
];

function isLive(m: Match): boolean { return m.status === 'live'; }
function scoreText(m: Match): string {
  if (m.status === 'scheduled' || m.status === 'postponed') return 'VS';
  if (m.homeScore == null || m.awayScore == null) return 'VS';
  return `${m.homeScore} - ${m.awayScore}`;
}
function matchState(m: Match): string {
  if (isLive(m)) return m.minute || 'EN VIVO';
  if (m.status === 'finished') return 'FINAL';
  if (m.status === 'postponed') return 'APLAZADO';
  return matchHour(m.date);
}
function publishedText(value?: string): string {
  if (!value) return 'Fecha no indicada';
  try {
    return new Intl.DateTimeFormat('es-PE', {
      timeZone: 'America/Lima', day: '2-digit', month: 'short', year: 'numeric',
    }).format(new Date(value));
  } catch { return value; }
}
async function openPage(url?: string) {
  if (!url || !/^https:\/\//i.test(url)) {
    Alert.alert('Enlace no disponible', 'Esta fuente no proporcionó un enlace válido.');
    return;
  }
  try { await Linking.openURL(url); }
  catch { Alert.alert('No se pudo abrir', 'Comprueba tu conexión e inténtalo de nuevo.'); }
}

function Logo({ url, size = 32 }: { url?: string; size?: number }) {
  const gfDark = useGolTheme();

  return url && /^https:\/\//.test(url)
    ? <Image source={{ uri: url }} style={gfStyle({ width: size, height: size }, gfDark)} resizeMode="contain" />
    : <View style={gfStyle([styles.emptyLogo, { width: size, height: size }], gfDark)}><Ionicons name="shield-outline" size={size * .62} color={gfColor(C.subtle, gfDark, "text")} /></View>;
}

export default function App() {
  const gfDark = useGolTheme();

  const [section, setSection] = useState<Section>('Explorar');
  const [dayChoice, setDayChoice] = useState<number | string>(0);
  const todayKey = dayFromOffset(0);
  const offset = typeof dayChoice === 'number'
    ? dayChoice
    : Math.round(
        (Date.parse(dayChoice + 'T12:00:00Z') -
         Date.parse(todayKey + 'T12:00:00Z')) / 86400000
      );
  const [direct, setDirect] = useState(false);
  const [search, setSearch] = useState('');
  const [league, setLeague] = useState('TODAS');
  const [drawer, setDrawer] = useState(false);
  const [calendar, setCalendar] = useState(false);
  const [about, setAbout] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(true);

  useEffect(() => {
    let mounted = true;

    AsyncStorage.getItem('@golflash/auto-refresh')
      .then(value => {
        if (mounted && value !== null) {
          setAutoRefresh(value !== 'false');
        }
      })
      .catch(() => {});

    return () => { mounted = false; };
  }, []);
  const [selected, setSelected] = useState<Match | null>(null);
  const [teamRoster, setTeamRoster] = useState<{ name: string; players: Player[] } | null>(null);
  const [rosterLoading, setRosterLoading] = useState(false);
  const [rosterError, setRosterError] = useState('');
  const [matches, setMatches] = useState<Match[]>([]);

  const [visibleLimit, setVisibleLimit] = useState(24);
  const [favorites, setFavorites] = useState<Match[]>([]);
  const [ready, setReady] = useState(false);
  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(false);
  const [newsLoading, setNewsLoading] = useState(false);
  const [error, setError] = useState('');
  const [newsError, setNewsError] = useState('');
  const [warning, setWarning] = useState('');
  const [newsWarning, setNewsWarning] = useState('');
  const [source, setSource] = useState('ESPN');
  const [cached, setCached] = useState(false);
  const [lastUpdated, setLastUpdated] = useState('');
  const [appActive, setAppActive] = useState(true);
  const searchRef = useRef<React.ElementRef<typeof TextInput> | null>(null);
  const matchReq = useRef(0);

  const activeMatchRequest = useRef<{
    day: string;
    rid: number;
  } | null>(null);
  const newsReq = useRef(0);
  const matchDate = direct
    ? todayKey
    : typeof dayChoice === 'string'
      ? dayChoice
      : dayFromOffset(dayChoice);

  const liveCount = matches.filter(
    m => m.status === 'live' &&
      peruKey(new Date(m.date)) === todayKey
  ).length;
  const isMatchSection = section === 'Partidos' || section === 'Explorar' || section === 'Favorito';

  const showPlayers = async (name: string, teamId?: string) => {
    if (!selected || !teamId || selected.source !== 'ESPN') {
      Alert.alert('Plantilla no disponible', 'Esta fuente no proporciona una plantilla verificable para el equipo.');
      return;
    }
    setTeamRoster({ name, players: [] }); setRosterError(''); setRosterLoading(true);
    try {
      const players = await getTeamPlayers(selected.leagueCode, teamId);
      setTeamRoster({ name, players });
      if (!players.length) setRosterError('No hay jugadores publicados para este equipo.');
    } catch { setRosterError('No se pudo consultar la plantilla. Comprueba tu conexión o inténtalo después.'); }
    finally { setRosterLoading(false); }
  };


  useEffect(() => {
    const listener = AppState.addEventListener('change', value => setAppActive(value === 'active'));
    return () => listener.remove();
  }, []);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const [savedMatches, savedNews] = await Promise.all([
          AsyncStorage.getItem(FAVORITES_KEY), AsyncStorage.getItem(NEWS_CACHE_KEY),
        ]);
        if (!alive) return;
        if (savedMatches) {
          const parsed = JSON.parse(savedMatches);
          if (Array.isArray(parsed)) setFavorites(parsed.filter((x): x is Match => typeof x?.id === 'string' && !!x?.date));
        }
        if (savedNews) {
          const parsed = JSON.parse(savedNews);
          if (Array.isArray(parsed)) setArticles(parsed.filter((x): x is Article => typeof x?.id === 'string' && typeof x?.title === 'string'));
        }
      } catch { /* Si el almacenamiento está dañado, se inicia vacío. */ }
      finally { if (alive) setReady(true); }
    })();
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    if (ready) AsyncStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites)).catch(() => {});
  }, [favorites, ready]);

  const refreshMatches = useCallback(async () => {
    if (
      activeMatchRequest.current?.day === matchDate &&
      activeMatchRequest.current.rid === matchReq.current
    ) return;

    const rid = ++matchReq.current;

    activeMatchRequest.current = {
      day: matchDate,
      rid,
    };
    setLoading(true); setError('');
    const cacheKey = MATCH_CACHE_PREFIX + matchDate;
    try {
      const stored = await AsyncStorage.getItem(cacheKey);
      if (rid !== matchReq.current) return;
      if (stored) {
        const parsed: any = JSON.parse(stored);
        if (Array.isArray(parsed?.matches)) {
          setMatches(parsed.matches);
          setCached(true);
          setSource(String(parsed.source || 'ESPN'));
          setLastUpdated(String(parsed.updated || ''));
        }
      } else {
        setMatches([]);
        setCached(false);
      }
    } catch { setMatches([]); }
    try {
      const result = await getMatches(
        matchDate,
        partialMatches => {

          if (rid !== matchReq.current) return;

          setMatches(previous => {

            const merged = new Map<string, Match>();

            previous.forEach(match => {

              if (
                peruKey(new Date(match.date)) === matchDate
              ) {

                merged.set(match.id, match);
              }
            });

            partialMatches.forEach(match => {

              merged.set(match.id, match);
            });

            return [...merged.values()].sort(
              (a, b) => a.date.localeCompare(b.date)
            );
          });

          setCached(true);

          setWarning(
            'Cargando mas competiciones...'
          );
        }
      );
      if (rid !== matchReq.current) return;
      setMatches(result.matches);
      setSource(result.source);
      setCached(false);
      setWarning(result.warning || '');
      const updated = new Date().toISOString();
      setLastUpdated(updated);
      AsyncStorage.setItem(cacheKey, JSON.stringify({ matches: result.matches, source: result.source, updated })).catch(() => {});
      const currentById = new Map(result.matches.map(m => [m.id, m]));
      setSelected(previous => previous ? currentById.get(previous.id) || previous : null);
      setFavorites(existing => existing.map(m => currentById.get(m.id) || m));
    } catch (cause: any) {
      if (rid !== matchReq.current) return;
      setError('No se pudo conectar con los resultados deportivos. Puedes reintentar o consultar datos guardados.');
      setCached(true);
      setWarning('La información que se muestre puede estar desactualizada.');
    } finally {

      if (
        activeMatchRequest.current?.rid === rid
      ) {
        activeMatchRequest.current = null;
      }

      if (rid === matchReq.current) {
        setLoading(false);
      }
    }
  }, [matchDate]);

  const refreshNews = useCallback(async () => {
    const rid = ++newsReq.current;
    setNewsLoading(true); setNewsError('');
    try {
      const result = await getNews();
      if (rid !== newsReq.current) return;
      setArticles(result.articles);
      setNewsWarning(result.warning || '');
      AsyncStorage.setItem(NEWS_CACHE_KEY, JSON.stringify(result.articles)).catch(() => {});
    } catch {
      if (rid !== newsReq.current) return;
      setNewsError('No se pudieron actualizar las noticias. Si ves artículos, son datos guardados.');
    } finally { if (rid === newsReq.current) setNewsLoading(false); }
  }, []);

  useEffect(() => {
    if (!appActive) return;
    refreshMatches();
    if (!autoRefresh) {
      return () => { matchReq.current++; };
    }

    const timer = setInterval(refreshMatches, 30000);
    return () => { clearInterval(timer); matchReq.current++; };
  }, [refreshMatches, appActive, autoRefresh]);

  useEffect(() => {
    if (!appActive || (section !== 'Fichaje' && section !== 'Noticia')) return;
    refreshNews();
    const timer = setInterval(refreshNews, 10 * 60 * 1000);
    return () => { clearInterval(timer); newsReq.current++; };
  }, [section, appActive, refreshNews]);

  const toggleFavorite = useCallback((match: Match) => {
    setFavorites(old => old.some(m => m.id === match.id)
      ? old.filter(m => m.id !== match.id) : [match, ...old]);
  }, []);
  const favoriteIds = useMemo(() => new Set(favorites.map(m => m.id)), [favorites]);
  const query = search.trim().toLocaleLowerCase('es-PE');
  const filtered = useMemo(() => {
    const base = section === 'Favorito' ? favorites : matches;
    return base
      .filter(m => section === 'Favorito' || (direct
        ? m.status === 'live'
        : peruKey(new Date(m.date)) === matchDate))
      .filter(m => section !== 'Explorar' || league === 'TODAS' || m.leagueCode === league)
      .filter(m => `${m.home} ${m.away} ${m.league}`.toLocaleLowerCase('es-PE').includes(query))
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [matches, favorites, section, direct, matchDate, league, query]);
  useEffect(() => {

    setVisibleLimit(24);

  }, [section, matchDate, direct, league, query]);

  const filteredArticles = useMemo(() => articles
    .filter(a => section !== 'Fichaje' || a.isTransfer)
    .filter(a => `${a.title} ${a.description} ${a.league}`.toLocaleLowerCase('es-PE').includes(query)),
  [articles, section, query]);

  function navigate(next: Section) {
    setSection(next); setDrawer(false); setSelected(null); setSearch('');
  }
  function chooseDay(day: 'AYER' | 'HOY' | 'DIRECTO' | 'MAÑANA') {
    setDirect(day === 'DIRECTO');
    if (day !== 'DIRECTO') setDayChoice(day === 'AYER' ? -1 : day === 'MAÑANA' ? 1 : 0);
    setDrawer(false);
  }
  function tabIsActive(day: string): boolean {
    return day === 'DIRECTO' ? direct : !direct && offset === (day === 'AYER' ? -1 : day === 'MAÑANA' ? 1 : 0);
  }

  const articleHeader = section === 'Fichaje' ? 'Mercado de fichajes' : 'Ãšltimas noticias';
  const visibleDay = direct ? 'DIRECTO' : offset === -1 ? 'AYER' : offset === 0 ? 'HOY' : offset === 1 ? 'MAÑANA' : matchDayText(`${matchDate}T12:00:00Z`);

  return (
    <SafeAreaView style={gfStyle([styles.root, selected && { backgroundColor: '#101512' }], gfDark)} edges={['top', 'bottom']}>
      <StatusBar style={gfDark ? 'light' : 'dark'} />
      <View style={gfStyle([styles.header, selected && { backgroundColor: '#101512' }], gfDark)}>
        <Pressable style={gfStyle(styles.headerButton, gfDark)} onPress={() => setDrawer(true)} accessibilityLabel="Abrir menú">
          <Ionicons name="menu-outline" size={32} color={gfColor(C.white, gfDark, "text")} />
        </Pressable>
        <Pressable style={gfStyle(styles.brand, gfDark)} onPress={() => navigate('Partidos')}>
          <Image source={require("../assets/golflash-logo.png")} style={gfStyle({ width: 34, height: 34, borderRadius: 7 }, gfDark)} resizeMode="contain" />
          <Text style={gfStyle(styles.brandName, gfDark)}>GOLFLASH</Text>
        </Pressable>
        <Pressable style={gfStyle(styles.headerButton, gfDark)} onPress={() => setCalendar(true)} accessibilityLabel="Seleccionar fecha">
          <Ionicons name="calendar-outline" size={24} color={gfColor(C.white, gfDark, "text")} />
        </Pressable>
        <Pressable style={gfStyle(styles.headerButton, gfDark)} onPress={() => {
          if (!isMatchSection) navigate('Explorar');
          setTimeout(() => searchRef.current?.focus(), 80);
        }} accessibilityLabel="Buscar">
          <Ionicons name="search-outline" size={26} color={gfColor(C.white, gfDark, "text")} />
        </Pressable>
      </View>

      
      <GoalAlerts
        matches={matches}
        currentDay={matchDate === dayFromOffset(0)}
        cached={cached || !!error}
        updated={lastUpdated}
      />
      <Modal visible={teamRoster !== null} animationType="slide" onRequestClose={() => setTeamRoster(null)}>
        <SafeAreaView style={gfStyle({ flex: 1, backgroundColor: C.bg }, gfDark)}>
          <Pressable onPress={() => setTeamRoster(null)} style={gfStyle({ padding: 20, flexDirection: 'row', alignItems: 'center', gap: 12 }, gfDark)}><Ionicons name="arrow-back" size={25} color={gfColor(C.white, gfDark, "text")}/><Text style={gfStyle({ color: C.white, fontSize: 20 }, gfDark)}>{teamRoster?.name || 'Jugadores'}</Text></Pressable>
          {rosterLoading ? <ActivityIndicator color={gfColor(C.green, gfDark, "text")} size="large" /> : null}
          {rosterError ? <Text style={gfStyle({ color: C.subtle, padding: 20 }, gfDark)}>{rosterError}</Text> : null}
          <ScrollView contentContainerStyle={gfStyle({ padding: 16 }, gfDark)}>
            {teamRoster?.players.map(player => <View key={player.id} style={gfStyle({ flexDirection: 'row', alignItems: 'center', gap: 14, padding: 12, borderBottomWidth: 1, borderColor: C.line }, gfDark)}>
              <PlayerAvatar
  key={player.id}
  size={52}
  uri={JSON.stringify({
    id: player.id,
    name: player.name,
    direct: player.image || '',
    league: selected?.leagueCode || '',
  })}
/>
              <View style={gfStyle({ flex: 1 }, gfDark)}><Text style={gfStyle({ color: C.white, fontSize: 16 }, gfDark)}>{player.name}</Text><Text style={gfStyle({ color: C.subtle }, gfDark)}>{player.position}{player.number ? ` · #${player.number}` : ''}{player.age ? ` · ${player.age} años` : ''}</Text></View>
            </View>)}
          </ScrollView>
        </SafeAreaView>
      </Modal>

      {selected ? (
        <ScrollView style={gfStyle(styles.flex, gfDark)} contentContainerStyle={gfStyle(styles.contentPadding, gfDark)}>
          <Pressable onPress={() => setSelected(null)} style={gfStyle(styles.backLine, gfDark)}>
            <Ionicons name="arrow-back" size={19} color={gfColor(C.white, gfDark, "text")} />
            <Text style={gfStyle(styles.backLineText, gfDark)}>Volver</Text>
          </Pressable>
          <MotionView key={selected.id} style={gfStyle(styles.detailCard, gfDark)}>
            <LinearGradient pointerEvents="none" colors={gfDark ? ['#151A16','#102820','#151A16'] : ['#FFFFFF','#E4F3E0','#FFFFFF']} start={{x:0,y:1}} end={{x:1,y:0}} style={StyleSheet.absoluteFillObject} />
            <Text style={gfStyle(styles.secondaryLabel, gfDark)}>{selected.league}</Text>
            <Text style={gfStyle([styles.detailStatus, isLive(selected) && { color: C.red }], gfDark)}>{selected.status === 'scheduled' ? 'POR COMENZAR' : matchState(selected)}</Text>
            <View style={gfStyle(styles.detailTeamsRow, gfDark)}>
              <View style={gfStyle(styles.detailTeam, gfDark)}><Logo url={selected.homeLogo} size={67} /><Text style={gfStyle(styles.detailTeamText, gfDark)}>{selected.home}</Text></View>
              <View style={gfStyle(styles.detailScoreBox, gfDark)}><MotionScore style={gfStyle(styles.detailScore, gfDark)} value={scoreText(selected)} /></View>
              <View style={gfStyle(styles.detailTeam, gfDark)}><Logo url={selected.awayLogo} size={67} /><Text style={gfStyle(styles.detailTeamText, gfDark)}>{selected.away}</Text></View>
            </View>
            <View style={gfStyle(styles.detailMeta, gfDark)}>
              <View style={styles.detailMetaRow}>
                <Ionicons name="calendar-outline" size={18} color={gfColor('#20E733', gfDark, 'text')} />
                <Text style={gfStyle(styles.detailMetaText, gfDark)}>{matchDayText(selected.date)}</Text>
                <Ionicons name="time-outline" size={18} color={gfColor('#20E733', gfDark, 'text')} />
                <Text style={gfStyle(styles.detailMetaText, gfDark)}>{matchHour(selected.date)}</Text>
              </View>
              {selected.venue ? <View style={styles.detailMetaRow}><Ionicons name="location-outline" size={20} color={gfColor('#20E733', gfDark, 'text')} /><Text style={gfStyle(styles.detailMetaText, gfDark)}>{selected.venue}</Text></View> : null}
            </View>
            <View style={styles.detailActions}>
              <Pressable style={gfStyle(styles.detailOutline, gfDark)} onPress={() => toggleFavorite(selected)}>
                <Ionicons name={favoriteIds.has(selected.id) ? 'star' : 'star-outline'} color={gfColor('#20E733', gfDark, 'text')} size={21} />
                <Text style={gfStyle(styles.actionLabel, gfDark)}>{favoriteIds.has(selected.id) ? 'Quitar favorito' : 'Guardar favorito'}</Text>
              </Pressable>
              <Pressable style={gfStyle(styles.detailOutline, gfDark)} onPress={() => openPage(selected.link)}>
                <Ionicons name="open-outline" color={gfColor('#20E733', gfDark, 'text')} size={20} />
                <Text style={gfStyle(styles.actionLabel, gfDark)}>Ver en {selected.source}</Text>
              </Pressable>
            </View>
          </MotionView>
          <MatchAdvanced key={"advanced-" + selected.id} match={selected} />
          {selected.source === 'ESPN' ? (
            <View style={styles.detailActions}>
              <Pressable onPress={() => showPlayers(selected.home, selected.homeTeamId)} style={gfStyle(styles.detailOutline, gfDark)}><Text style={gfStyle(styles.actionLabel, gfDark)}>Jugadores: {selected.home}</Text></Pressable>
              <Pressable onPress={() => showPlayers(selected.away, selected.awayTeamId)} style={gfStyle(styles.detailOutline, gfDark)}><Text style={gfStyle(styles.actionLabel, gfDark)}>Jugadores: {selected.away}</Text></Pressable>
            </View>
          ) : null}
          <View style={gfStyle(styles.informationBox, gfDark)}>
            <View style={gfStyle(styles.infoHeading, gfDark)}>
              <Ionicons name="information-circle-outline" size={22} color={gfColor('#20E733', gfDark, 'text')} />
              <Text style={gfStyle(styles.infoTitle, gfDark)}>Información del partido</Text>
            </View>
            {([
              ['checkmark-circle-outline', 'Estado', selected.status === 'finished' ? 'Partido finalizado' : selected.status === 'live' ? 'En vivo' : selected.status === 'postponed' ? 'Aplazado' : 'Por comenzar'],
              ['trophy-outline', 'Competición', selected.league],
              ['calendar-outline', 'Fecha', matchDayText(selected.date)],
              ['time-outline', 'Hora', matchHour(selected.date)],
              ['location-outline', 'Estadio', selected.venue || 'No informado'],
              ['globe-outline', 'Fuente de datos', selected.source],
            ] as const).map(([icon, label, value]) => (
              <View key={label} style={gfStyle(styles.infoItem, gfDark)}>
                <Ionicons name={icon} size={19} color={gfColor('#20E733', gfDark, 'text')} />
                <View style={{flex: 1}}>
                  <Text style={gfStyle(styles.infoLabel, gfDark)}>{label}</Text>
                  <Text style={gfStyle(styles.infoRow, gfDark)}>{value}</Text>
                </View>
              </View>
            ))}
          </View>
        </ScrollView>
      ) : (
        <ScrollView
          style={gfStyle(styles.flex, gfDark)}
          contentContainerStyle={gfStyle({
            flexGrow: 1,
            paddingBottom: 20,
          }, gfDark)}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          nestedScrollEnabled={true}
          refreshControl={
            <RefreshControl
              refreshing={
                isMatchSection ? loading : newsLoading
              }
              onRefresh={
                isMatchSection ? refreshMatches : refreshNews
              }
              tintColor={gfColor(C.green, gfDark, "text")}
              colors={gfColors([C.green], gfDark, "text")}
            />
          }
        >
          {/* GOLFLASH_UNIFIED_SCROLL */}
          {(section === 'Partidos' ||
            section === 'Explorar') ? (
            <>
              {!selected ? <SportsHub /> : null}
      {!selected &&
        (section === 'Partidos' || section === 'Explorar') ? (
        <LiveCarousel
          matches={matches}
          today={todayKey}
          currentDay={matchDate === todayKey}
          loading={loading}
          stale={cached || !!error}
          updated={lastUpdated}
          onAll={() => {
            navigate('Partidos');
            setLeague('TODAS');
            chooseDay('DIRECTO');
            if (matchDate === todayKey) {
              refreshMatches();
            }
          }}
          onSelect={match => setSelected(match)}
        />
      ) : null}
      {!selected ? <LiveTV /> : null}
            </>
          ) : null}
{isMatchSection && section !== 'Favorito' ? (
            <View style={gfStyle(styles.daysRow, gfDark)}>
              {(['AYER', 'HOY', 'DIRECTO', 'MAÑANA'] as const).map(tab => (
                <Pressable key={tab} onPress={() => chooseDay(tab)} style={gfStyle(styles.dayItem, gfDark)}>
                  <Text style={gfStyle([styles.dayLabel, tabIsActive(tab) && styles.activeDayLabel], gfDark)}>{tab === 'DIRECTO' && matchDate === todayKey && !cached && !error && !loading ? 'EN VIVO (' + liveCount + ')' : tab === 'DIRECTO' ? 'EN VIVO' : tab}</Text>
                  {tabIsActive(tab) ? <View style={gfStyle(styles.dayIndicator, gfDark)} /> : null}
                </Pressable>
              ))}
            </View>
          ) : (
            <View style={gfStyle(styles.pageHeading, gfDark)}>
              <Text style={gfStyle(styles.pageTitle, gfDark)}>{section === 'Favorito' ? 'Mis favoritos' : articleHeader}</Text>
              <Pressable onPress={() => section === 'Favorito' ? navigate('Partidos') : refreshNews()} accessibilityLabel="Actualizar">
                <Ionicons name="refresh-outline" color={gfColor(C.green, gfDark, "text")} size={23} />
              </Pressable>
            </View>
          )}

          <View style={gfStyle(styles.searchBox, gfDark)}>
            <Ionicons name="search-outline" size={19} color={gfColor(C.subtle, gfDark, "text")} />
            <TextInput
              ref={searchRef} style={gfStyle(styles.searchField, gfDark)} value={search} onChangeText={setSearch}
              placeholder={isMatchSection ? 'Buscar equipo o liga' : 'Buscar en las noticias'}
              placeholderTextColor={gfColor(C.subtle, gfDark, "text")} returnKeyType="search"
            />
            {search ? <Pressable onPress={() => setSearch('')}><Ionicons name="close-circle" size={20} color={gfColor(C.subtle, gfDark, "text")} /></Pressable> : null}
          </View>

          {section === 'Explorar' ? (
            <WorldFootballPicker value={league} onChange={setLeague} matches={matches} />
          ) : null}

          {isMatchSection ? (
            <View style={gfStyle(styles.listContent, gfDark)}>
              <View style={gfStyle(styles.headingRow, gfDark)}>
                <View style={gfStyle(styles.flex, gfDark)}>
                  <Text style={gfStyle(styles.listTitle, gfDark)}>{section === 'Favorito' ? 'Partidos guardados' : direct ? 'Partidos en vivo' : `Partidos · ${visibleDay}`}</Text>
                  {section !== 'Favorito' ? <Text style={gfStyle(styles.sourceText, gfDark)}>{matchDayText(`${matchDate}T12:00:00Z`)} · Fuente {source}{cached ? ' · Datos guardados' : ''}</Text> : null}
                </View>
                <Pressable onPress={refreshMatches} style={gfStyle(styles.refreshButton, gfDark)} accessibilityLabel="Actualizar partidos">
                  <Ionicons name="refresh-outline" color={gfColor(C.green, gfDark, "text")} size={23} />
                </Pressable>
              </View>
              {loading && matches.length === 0 ? <ActivityIndicator color={gfColor(C.green, gfDark, "text")} size="large" style={gfStyle({ marginVertical: 24 }, gfDark)} /> : null}
              {error && section !== 'Favorito' ? <View style={gfStyle(styles.warningBox, gfDark)}><Ionicons name="cloud-offline-outline" size={19} color={gfColor(C.subtle, gfDark, "text")} /><Text style={gfStyle(styles.warningText, gfDark)}>{error}</Text></View> : null}
              {warning && section !== 'Favorito' ? <Text style={gfStyle(styles.warningNote, gfDark)}>{warning}</Text> : null}
              {!loading && filtered.length === 0 ? (
                <View style={gfStyle(styles.emptyBox, gfDark)}>
                  <Ionicons name={section === 'Favorito' ? 'star-outline' : direct ? 'radio-outline' : 'football-outline'} color={gfColor(C.subtle, gfDark, "text")} size={34} />
                  <Text style={gfStyle(styles.emptyTitle, gfDark)}>{section === 'Favorito' ? 'No hay favoritos' : direct ? 'No hay partidos en vivo' : 'No hay encuentros para mostrar'}</Text>
                  <Text style={gfStyle(styles.emptyText, gfDark)}>{section === 'Favorito' ? 'Guarda cualquier partido tocando la estrella. Quedará disponible incluso si cierras la aplicación.' : search ? 'Prueba con otro equipo o competición.' : 'Puede que no haya partidos este día en las ligas consultadas o que la fuente no los cubra.'}</Text>
                  {section !== 'Favorito' ? <Pressable style={gfStyle(styles.greenOutline, gfDark)} onPress={refreshMatches}><Text style={gfStyle(styles.greenText, gfDark)}>Reintentar</Text></Pressable> : null}
                </View>
              ) : null}
              {Array.from(new Map(filtered.map(item => [item.id, item])).values()).slice(0, visibleLimit).map((match, index) => (<MotionView key={"motion-match-" + match.id} delay={Math.min(index * 12, 60)}><Pressable style={gfStyle(styles.matchCard, gfDark)} onPress={() => setSelected(match)}>
                  <View style={gfStyle(styles.matchMeta, gfDark)}>
                    <Text numberOfLines={2} style={gfStyle(styles.matchLeague, gfDark)}>{match.league}</Text>
                    <Text style={gfStyle([styles.matchMetaStatus, isLive(match) && { color: C.red }], gfDark)}>{match.status === 'finished' ? 'FINALIZADO' : match.status === 'live' ? 'EN VIVO' : match.status === 'scheduled' ? 'PROGRAMADO' : 'APLAZADO'}</Text>
                  </View>
                  <View style={gfStyle(styles.matchBody, gfDark)}>
                    <View style={gfStyle(styles.matchTeam, gfDark)}>
                      <Logo url={match.homeLogo} size={52} />
                      <Text numberOfLines={2} style={gfStyle(styles.matchTeamName, gfDark)}>{match.home}</Text>
                    </View>
                    <View style={gfStyle(styles.scoreCenter, gfDark)}>
                      <MotionScore style={gfStyle(styles.scoreText, gfDark)} value={scoreText(match)} />
                      <Text style={gfStyle({color: C.subtle, fontSize: 10, marginTop: 5, textAlign: 'center'}, gfDark)}>
    {match.status === 'finished'
        ? 'Resultado final'
        : match.status === 'live'
        ? (match.minute || 'En juego')
        : match.status === 'scheduled'
        ? 'Por comenzar'
        : 'Aplazado'}
</Text>
                    </View>
                    <View style={gfStyle(styles.matchTeam, gfDark)}>
                      <Logo url={match.awayLogo} size={52} />
                      <Text numberOfLines={2} style={gfStyle(styles.matchTeamName, gfDark)}>{match.away}</Text>
                    </View>
                  </View>
                  <View style={gfStyle(styles.matchFooter, gfDark)}>
                    <Text style={gfStyle(styles.footerDate, gfDark)}>{matchDayText(match.date)} · Hora: {matchHour(match.date)}</Text>
                    <MotionPressable feedback hitSlop={12} style={gfStyle(styles.favoriteButton, gfDark)} onPress={event => { event.stopPropagation(); toggleFavorite(match); }} accessibilityLabel="Guardar como favorito">
                      <Ionicons name={favoriteIds.has(match.id) ? 'star' : 'star-outline'} size={21} color={gfColor(favoriteIds.has(match.id) ? C.green : C.subtle, gfDark, "text")} />
                    </MotionPressable>
                  </View>
                </Pressable></MotionView>))}
              {filtered.length > visibleLimit ? (

                <Pressable
                  onPress={() => setVisibleLimit(n => n + 24)}
                  style={gfStyle({
                    padding: 15,
                    marginVertical: 12,
                    backgroundColor: '#29382A',
                    borderRadius: 13,
                    borderWidth: 1,
                    borderColor: C.green,
                    alignItems: 'center',
                  }, gfDark)}
                >

                  <Text style={gfStyle({
                    color: C.green,
                    fontWeight: '800',
                    fontSize: 14,
                  }, gfDark)}>
                    Ver más partidos
                  </Text>

                  <Text style={gfStyle({
                    color: C.subtle,
                    fontSize: 11,
                    marginTop: 5,
                  }, gfDark)}>
                    {Math.min(visibleLimit, filtered.length)}
                    {' de '}
                    {filtered.length}
                    {' encuentros'}
                  </Text>

                </Pressable>

              ) : null}

              {lastUpdated && section !== 'Favorito' ? <Text style={gfStyle(styles.refreshFoot, gfDark)}>Actualizado: {matchDayText(lastUpdated)} {matchHour(lastUpdated)} · Arrastra hacia abajo para actualizar.</Text> : null}
            </View>
          ) : (
            <View style={gfStyle(styles.listContent, gfDark)}>
              <Text style={gfStyle(styles.sectionIntroduction, gfDark)}>{section === 'Fichaje' ? 'Noticias y rumores de transferencias publicados por las fuentes. Un rumor no confirma un fichaje.' : 'Actualidad del fútbol internacional desde fuentes deportivas.'}</Text>
              {newsLoading && articles.length === 0 ? <ActivityIndicator color={gfColor(C.green, gfDark, "text")} style={gfStyle({ marginVertical: 30 }, gfDark)} size="large" /> : null}
              {newsError ? <View style={gfStyle(styles.warningBox, gfDark)}><Ionicons name="wifi-outline" color={gfColor(C.subtle, gfDark, "text")} size={19} /><Text style={gfStyle(styles.warningText, gfDark)}>{newsError}</Text></View> : null}
              {newsWarning ? <Text style={gfStyle(styles.warningNote, gfDark)}>{newsWarning}</Text> : null}
              {filteredArticles.length === 0 && !newsLoading ? (
                <View style={gfStyle(styles.emptyBox, gfDark)}>
                  <Ionicons name={section === 'Fichaje' ? 'swap-horizontal-outline' : 'newspaper-outline'} color={gfColor(C.subtle, gfDark, "text")} size={35} />
                  <Text style={gfStyle(styles.emptyTitle, gfDark)}>No se encontraron publicaciones</Text>
                  <Text style={gfStyle(styles.emptyText, gfDark)}>No se inventan fichajes ni noticias. Prueba actualizar o cambiar la búsqueda.</Text>
                  <Pressable style={gfStyle(styles.greenOutline, gfDark)} onPress={refreshNews}><Text style={gfStyle(styles.greenText, gfDark)}>Actualizar noticias</Text></Pressable>
                </View>
              ) : null}
              {filteredArticles.map((article, index) => (<MotionView key={article.id} delay={Math.min(index * 40, 200)}><Pressable style={gfStyle(styles.articleCard, gfDark)} onPress={() => openPage(article.link)}>
                  {article.image ? <Image source={{ uri: article.image }} style={gfStyle(styles.articleImage, gfDark)} resizeMode="cover" /> : null}
                  <View style={gfStyle(styles.articleBody, gfDark)}>
                    <View style={gfStyle(styles.articleHead, gfDark)}>
                      <Text style={gfStyle(styles.articleLeague, gfDark)}>{article.league} · ESPN</Text>
                      {article.isTransfer ? <Text style={gfStyle(styles.transferTag, gfDark)}>MERCADO</Text> : null}
                    </View>
                    <Text style={gfStyle(styles.articleTitle, gfDark)}>{article.title}</Text>
                    {article.description ? <Text numberOfLines={3} style={gfStyle(styles.articleDescription, gfDark)}>{article.description}</Text> : null}
                    <View style={gfStyle(styles.articleFooter, gfDark)}>
                      <Text style={gfStyle(styles.articleTime, gfDark)}>{publishedText(article.published)}</Text>
                      <View style={gfStyle(styles.articleLink, gfDark)}><Text style={gfStyle(styles.greenText, gfDark)}>Leer artículo</Text><Ionicons name="open-outline" size={16} color={gfColor(C.green, gfDark, "text")} /></View>
                    </View>
                  </View>
                </Pressable></MotionView>))}
            </View>
          )}
        </ScrollView>
      )}
      <View style={gfStyle([styles.bottomBar, selected && { backgroundColor: '#101512' }], gfDark)}>
        {NAV.map(item => (
          <Pressable key={item.label} style={gfStyle(styles.bottomItem, gfDark)} onPress={() => navigate(item.label)} accessibilityLabel={`Ir a ${item.label}`}>
            <Ionicons name={section === item.label ? item.onIcon : item.icon} color={gfColor(section === item.label ? C.green : C.subtle, gfDark, "text")} size={27} />
            <Text style={gfStyle([styles.bottomText, section === item.label && styles.bottomSelected], gfDark)}>{item.label}</Text>
          </Pressable>
        ))}
      </View>

      {drawer ? (
        <View style={gfStyle(styles.drawerLayer, gfDark)}>
          <Pressable style={gfStyle(styles.drawerBackdrop, gfDark)} onPress={() => setDrawer(false)} />
          <MotionDrawer style={gfStyle(styles.drawerPanel, gfDark)} contentContainerStyle={gfStyle(styles.drawerInner, gfDark)}>
            <View style={gfStyle(styles.drawerHeader, gfDark)}>
              <Text style={gfStyle(styles.drawerBrand, gfDark)}>GOL<Text style={gfStyle({ color: C.green }, gfDark)}>FLASH</Text></Text>
              <Pressable onPress={() => setDrawer(false)} accessibilityLabel="Cerrar menú"><Ionicons name="close" color={gfColor(C.white, gfDark, "text")} size={25} /></Pressable>
            </View>
            <Text style={gfStyle(styles.drawerCaption, gfDark)}>NAVEGACIÓN</Text>
            {NAV.map(item => (
              <Pressable key={item.label} style={gfStyle(styles.drawerItem, gfDark)} onPress={() => navigate(item.label)}>
                <Ionicons name={item.icon} color={gfColor(item.label === section ? C.green : C.white, gfDark, "text")} size={22} />
                <Text style={gfStyle([styles.drawerItemText, item.label === section && { color: C.green }], gfDark)}>{item.label === 'Fichaje' ? 'Fichajes' : item.label === 'Noticia' ? 'Noticias' : item.label === 'Favorito' ? 'Favoritos' : item.label}</Text>
              </Pressable>
            ))}
            <Text style={gfStyle([styles.drawerCaption, { marginTop: 22 }], gfDark)}>PARTIDOS</Text>
            {(['AYER', 'HOY', 'DIRECTO', 'MAÑANA'] as const).map(label => (
              <Pressable key={label} style={gfStyle(styles.drawerItem, gfDark)} onPress={() => { navigate('Partidos'); chooseDay(label); }}>
                <Ionicons name={label === 'DIRECTO' ? 'radio-outline' : 'calendar-outline'} color={gfColor(C.white, gfDark, "text")} size={21} />
                <Text style={gfStyle(styles.drawerItemText, gfDark)}>{label === 'DIRECTO' ? 'En directo' : label}</Text>
              </Pressable>
            ))}
            <Pressable style={gfStyle(styles.drawerItem, gfDark)} onPress={() => { setDrawer(false); setCalendar(true); }}>
              <Ionicons name="calendar-number-outline" color={gfColor(C.white, gfDark, "text")} size={22} /><Text style={gfStyle(styles.drawerItemText, gfDark)}>Elegir fecha</Text>
            </Pressable>
            <Pressable style={gfStyle(styles.drawerItem, gfDark)} onPress={() => { setDrawer(false); setAbout(true); }}>
              <Ionicons name="settings-outline" color={gfColor(C.white, gfDark, "text")} size={22} /><Text style={gfStyle(styles.drawerItemText, gfDark)}>Configuraci&#243;n</Text>
            </Pressable>
          </MotionDrawer>
        </View>
      ) : null}

      <DatePicker
        visible={calendar}
        value={matchDate}
        onClose={() => setCalendar(false)}
        onConfirm={(date) => {
          setDayChoice(date);
          setDirect(false);
          setSelected(null);
          setSection('Partidos');
          setSearch('');
          setCalendar(false);
        }}
      />

      <SettingsScreen
        visible={about}
        onClose={() => setAbout(false)}
        autoRefresh={autoRefresh}
        onAutoRefresh={(value) => {
          setAutoRefresh(value);
          AsyncStorage.setItem(
            '@golflash/auto-refresh',
            String(value)
          ).catch(() => {
            Alert.alert(
              'Configuracion',
              'No se pudo guardar la preferencia.'
            );
          });
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg },
  flex: { flex: 1 },
  header: { height: 68, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center' },
  headerButton: { width: 44, height: 48, alignItems: 'center', justifyContent: 'center' },
  brand: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 9, paddingLeft: 1 },
  brandName: { fontSize: 22, color: C.white, fontWeight: '800', letterSpacing: .8 },
  daysRow: { height: 48, flexDirection: 'row', marginBottom: 15, paddingHorizontal: 8 },
  dayItem: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  dayLabel: { color: C.subtle, fontSize: 13.5, fontWeight: '500' },
  activeDayLabel: { color: C.white },
  dayIndicator: { backgroundColor: C.green, height: 4, position: 'absolute', left: '15%', right: '15%', bottom: 0 },
  searchBox: { marginHorizontal: 14, height: 48, paddingHorizontal: 17, borderRadius: 11, backgroundColor: C.surface, flexDirection: 'row', alignItems: 'center', gap: 11, marginBottom: 12 },
  searchField: { flex: 1, color: C.white, height: '100%', fontSize: 15 },
  leaguesScroll: { flexGrow: 0, maxHeight: 54, marginBottom: 10 },
  leaguesContent: { paddingHorizontal: 13, gap: 8, paddingBottom: 8, alignItems: 'center' },
  leagueChip: { borderColor: C.line, borderWidth: 1, paddingHorizontal: 13, paddingVertical: 8, borderRadius: 18 },
  chipActive: { borderColor: C.green, backgroundColor: '#29382A' },
  leagueChipText: { fontSize: 12.5, color: C.subtle },
  leagueChipTextActive: { color: C.white, fontWeight: '600' },
  pageHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 17, paddingVertical: 15 },
  pageTitle: { color: C.white, fontWeight: '700', fontSize: 23 },
  listContent: { paddingHorizontal: 14, paddingTop: 3, paddingBottom: 30, flexGrow: 1 },
  headingRow: { marginBottom: 13, marginTop: 4, flexDirection: 'row', alignItems: 'center' },
  listTitle: { color: C.white, fontWeight: '700', fontSize: 18 },
  sourceText: { color: C.subtle, marginTop: 4, fontSize: 11 },
  refreshButton: { padding: 10 },
  matchCard: {
    backgroundColor: '#292D29',
    borderRadius: 17,
    paddingHorizontal: 14,
    paddingTop: 13,
    paddingBottom: 7,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#3B443B',
  },
  matchMeta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 7 },
  matchLeague: { color: C.subtle, fontSize: 12, flex: 1 },
  matchMetaStatus: { color: "#20E733", fontSize: 10, fontWeight: "800", backgroundColor: "#293D24", paddingHorizontal: 8, paddingVertical: 6, borderRadius: 7 },
  matchBody: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 14, marginBottom: 11 },
  matchTeam: {
    width: '34%',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 78,
  },
  matchTeamName: {
    color: C.white,
    textAlign: 'center',
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '700',
  },
  scoreCenter: { flex: 1, alignItems: 'center' },
  scoreText: {
    color: C.white,
    fontSize: 25,
    fontWeight: '900',
    textAlign: 'center',
  },
  liveText: { color: C.red, fontWeight: '700', fontSize: 10, marginTop: 4 },
  emptyLogo: { justifyContent: 'center', alignItems: 'center' },
  matchFooter: { borderTopWidth: 1, borderTopColor: C.line, minHeight: 38, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  footerDate: { color: C.subtle, fontSize: 11, flex: 1 },
  favoriteButton: { paddingHorizontal: 6, paddingVertical: 7 },
  warningBox: { flexDirection: 'row', padding: 13, backgroundColor: '#3A3231', borderRadius: 10, marginBottom: 12, gap: 10, alignItems: 'center' },
  warningText: { color: '#E5C5C1', fontSize: 12.5, flex: 1, lineHeight: 18 },
  warningNote: { color: '#C8BB98', fontSize: 11.5, marginBottom: 11 },
  emptyBox: { padding: 28, backgroundColor: C.card, borderRadius: 13, alignItems: 'center', gap: 12, marginTop: 8 },
  emptyTitle: { color: C.white, fontSize: 17, fontWeight: '600', textAlign: 'center' },
  emptyText: { color: C.subtle, fontSize: 13, lineHeight: 20, textAlign: 'center' },
  greenOutline: { marginTop: 5, borderWidth: 1, borderColor: C.green, borderRadius: 9, paddingVertical: 10, paddingHorizontal: 19 },
  greenText: { color: C.green, fontSize: 13.5, fontWeight: '600' },
  refreshFoot: { color: C.subtle, fontSize: 10.5, textAlign: 'center', marginTop: 16, marginBottom: 12 },
  bottomBar: { height: 65, flexDirection: 'row', borderTopWidth: 1, borderColor: C.line, backgroundColor: C.bg },
  bottomItem: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 7 },
  bottomText: { color: C.subtle, fontSize: 11.5 },
  bottomSelected: { color: C.green },
  contentPadding: { paddingHorizontal: 15, paddingTop: 8, paddingBottom: 24 },
  backLine: { flexDirection: 'row', alignItems: 'center', gap: 7, paddingVertical: 8, marginBottom: 4 },
  backLineText: { color: C.white, fontSize: 15 },
  detailCard: { padding: 13, paddingVertical: 15, borderRadius: 15, backgroundColor: '#151A16', alignItems: 'center', borderWidth: 1, borderColor: '#353935', overflow: 'hidden' },
  secondaryLabel: { color: C.white, fontSize: 16, fontWeight: '700', textAlign: 'center' },
  detailStatus: { color: '#20E733', backgroundColor: '#1B3D1A', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 5, fontSize: 12, marginTop: 10, fontWeight: '800' },
  detailTeamsRow: { flexDirection: 'row', alignItems: 'center', marginTop: 12, marginBottom: 16, width: '100%', gap: 6 },
  detailTeam: { flex: 1, alignItems: 'center', gap: 7 },
  detailTeamText: { color: C.white, fontSize: 14, lineHeight: 19, textAlign: 'center', fontWeight: '600' },
  detailScore: { textAlign: 'center', fontSize: 29, fontWeight: '900', color: C.white },
  detailScoreBox: { backgroundColor: '#102820', borderColor: '#385D35', borderWidth: 1, borderRadius: 11, paddingHorizontal: 11, paddingVertical: 9 },
  detailMeta: { width: '100%', borderTopWidth: 1, borderColor: '#353935', paddingTop: 12, gap: 10 },
  detailMetaRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, flexWrap: 'wrap' },
  detailMetaText: { color: C.white, fontSize: 12, textAlign: 'center' },
  detailOutline: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#20A92D', borderRadius: 9, paddingHorizontal: 7, paddingVertical: 12, gap: 6 },
  dimText: { color: C.subtle, fontSize: 12, lineHeight: 19, textAlign: 'center' },
  detailActions: { flexDirection: 'row', gap: 10, marginVertical: 13 },
  actionButton: { flex: 1, backgroundColor: C.card, borderRadius: 12, padding: 14, alignItems: 'center', gap: 7 },
  actionLabel: { color: C.white, fontSize: 12, textAlign: 'center' },
  sectionTitle: { color: C.white, fontSize: 18, fontWeight: '700', marginVertical: 14 },
  informationBox: { backgroundColor: '#151A16', borderColor: '#353935', borderWidth: 1, borderRadius: 13, marginTop: 12, overflow: 'hidden' },
  infoHeading: { padding: 14, borderBottomWidth: 1, borderColor: '#353935', backgroundColor: '#252525', flexDirection: 'row', alignItems: 'center', gap: 9 },
  infoTitle: { color: C.white, fontSize: 17, fontWeight: '800', flex: 1 },
  infoItem: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, marginHorizontal: 14, borderBottomWidth: 1, borderColor: '#353935' },
  infoLabel: { color: C.subtle, fontSize: 11, marginBottom: 3 },
  infoRow: { color: C.white, fontSize: 14, fontWeight: '600', lineHeight: 20 },
  sectionIntroduction: { color: C.subtle, marginBottom: 14, fontSize: 12.5, lineHeight: 19 },
  articleCard: { borderRadius: 13, backgroundColor: C.card, marginBottom: 14, overflow: 'hidden' },
  articleImage: { width: '100%', aspectRatio: 1.9, backgroundColor: C.raised },
  articleBody: { padding: 15 },
  articleHead: { flexDirection: 'row', justifyContent: 'space-between', gap: 8, alignItems: 'center' },
  articleLeague: { color: C.subtle, fontSize: 11 },
  transferTag: { color: C.green, fontWeight: '700', fontSize: 10 },
  articleTitle: { color: C.white, fontSize: 16.5, fontWeight: '700', lineHeight: 23, marginTop: 9 },
  articleDescription: { color: C.subtle, fontSize: 12.5, lineHeight: 19, marginTop: 9 },
  articleFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 15, gap: 8 },
  articleTime: { color: C.subtle, fontSize: 11 },
  articleLink: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  drawerLayer: { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, zIndex: 90, flexDirection: 'row' },
  drawerBackdrop: { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, backgroundColor: C.shade },
  drawerPanel: { width: '82%', backgroundColor: '#272727', borderRightWidth: 1, borderColor: C.line },
  drawerInner: { paddingHorizontal: 18, paddingTop: 32, paddingBottom: 30 },
  drawerHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 30 },
  drawerBrand: { color: C.white, fontSize: 25, fontWeight: '800' },
  drawerCaption: { color: C.subtle, fontWeight: '700', letterSpacing: 1, fontSize: 11, marginBottom: 10 },
  drawerItem: { flexDirection: 'row', alignItems: 'center', gap: 15, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#353535' },
  drawerItemText: { color: C.white, fontSize: 15 },
  modalBackdrop: { flex: 1, backgroundColor: C.shade, alignItems: 'center', justifyContent: 'center', padding: 22 },
  modalCard: { backgroundColor: '#292929', borderRadius: 16, padding: 18, width: '100%', maxHeight: '76%', borderColor: C.line, borderWidth: 1 },
  modalTitleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 },
  modalTitle: { color: C.white, fontSize: 19, fontWeight: '700' },
  calendarList: { marginTop: 13 },
  calendarOption: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 15, paddingHorizontal: 12, borderBottomColor: C.line, borderBottomWidth: 1 },
  calendarOptionSelected: { backgroundColor: '#30412F' },
  calendarText: { flex: 1, color: C.white, fontSize: 14 },
  aboutParagraph: { fontSize: 13.5, lineHeight: 21, color: C.subtle, marginBottom: 15 },
  aboutLink: { flexDirection: 'row', gap: 7, alignItems: 'center', marginTop: 7, marginBottom: 8 },
});
