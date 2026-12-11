import React, { useEffect, useState } from 'react';
import {
  Modal, View, Text, Pressable,
  StyleSheet, ScrollView
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

type Props = {
  visible: boolean;
  dark: boolean;
  onClose: () => void;
};

type IconName = keyof typeof Ionicons.glyphMap;

const steps: {
  title: string;
  text: string;
  icon: IconName;
}[] = [
  {
    title: 'Conoce GolFlash en 30 segundos',
    text: 'Descubre las funciones de tu aplicaci\u00f3n deportiva.',
    icon: 'football-outline'
  },
  {
    title: 'Partidos en directo',
    text: 'Consulta marcadores, horarios y resultados deportivos.',
    icon: 'radio-outline'
  },
  {
    title: 'Explora competiciones',
    text: 'Encuentra tus equipos, ligas y competiciones favoritas.',
    icon: 'globe-outline'
  },
  {
    title: 'Detalles del partido',
    text: 'Toca un encuentro para consultar sus jugadores y estad\u00edsticas disponibles.',
    icon: 'stats-chart-outline'
  },
  {
    title: 'Tus favoritos',
    text: 'Toca la estrella para guardar los partidos que te interesan.',
    icon: 'star-outline'
  },
  {
    title: 'Noticias y fichajes',
    text: 'Consulta las novedades del mundo del f\u00fatbol.',
    icon: 'newspaper-outline'
  },
  {
    title: 'Notificaciones',
    text: 'Consulta tus avisos deportivos desde el icono de la campana.',
    icon: 'notifications-outline'
  },
  {
    title: 'Personaliza GolFlash',
    text: 'Configura el idioma, la apariencia y tus preferencias.',
    icon: 'settings-outline'
  },
  {
    title: '\u00a1Todo listo!',
    text: 'Disfruta GolFlash. Puedes volver a ver este tutorial desde Configuraci\u00f3n.',
    icon: 'checkmark-circle-outline'
  }
];

export default function TutorialModal({
  visible, dark, onClose
}: Props) {
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (visible) setStep(0);
  }, [visible]);

  const current = steps[step];
  const last = step === steps.length - 1;

  const bg = dark ? '#292929' : '#FFFFFF';
  const fg = dark ? '#FFFFFF' : '#182018';
  const muted = dark ? '#BDBDBD' : '#596359';
  const green = dark ? '#83D94B' : '#328A26';

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={[styles.card, {
          backgroundColor: bg,
          borderColor: dark ? '#414141' : '#DDDDDD'
        }]}>
          <ScrollView
            bounces={false}
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.progress}>
              {steps.map((_, i) => (
                <View
                  key={i}
                  style={{
                    height: 7,
                    width: i === step ? 25 : 7,
                    borderRadius: 10,
                    backgroundColor:
                      i === step ? green : '#888888'
                  }}
                />
              ))}
            </View>

            <View style={styles.icon}>
              <Ionicons
                name={current.icon}
                size={58}
                color={green}
              />
            </View>

            <Text style={[styles.title, {
              color: fg
            }]}>
              {current.title}
            </Text>

            <Text style={[styles.description, {
              color: muted
            }]}>
              {current.text}
            </Text>

            <Text style={{
              color: muted,
              fontSize: 12,
              marginTop: 16
            }}>
              {step + 1} / {steps.length}
            </Text>

            <View style={styles.buttons}>
              <Pressable
                style={styles.secondary}
                onPress={() => {
                  if (step === 0) onClose();
                  else setStep(s => Math.max(0, s - 1));
                }}
              >
                <Text style={{ color: muted, fontSize: 15 }}>
                  {step === 0 ? 'Saltar' : 'Anterior'}
                </Text>
              </Pressable>

              <Pressable
                style={[styles.primary, {
                  backgroundColor: green
                }]}
                onPress={() => {
                  if (last) onClose();
                  else setStep(s =>
                    Math.min(steps.length - 1, s + 1)
                  );
                }}
              >
                <Text style={{
                  color: dark ? '#102010' : '#FFFFFF',
                  fontWeight: '800',
                  fontSize: 15
                }}>
                  {last ? 'Finalizar' :
                    step === 0 ? 'Empezar' : 'Siguiente'}
                </Text>
              </Pressable>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20
  },
  card: {
    width: '100%',
    maxWidth: 460,
    maxHeight: '85%',
    padding: 24,
    borderRadius: 26,
    borderWidth: 1
  },
  progress: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6
  },
  icon: {
    alignItems: 'center',
    paddingVertical: 26
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    lineHeight: 31
  },
  description: {
    fontSize: 16,
    lineHeight: 24,
    marginTop: 12
  },
  buttons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 26,
    gap: 12
  },
  secondary: {
    paddingVertical: 14,
    paddingHorizontal: 10
  },
  primary: {
    paddingVertical: 15,
    paddingHorizontal: 24,
    borderRadius: 12
  }
});