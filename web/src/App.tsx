import { useState } from 'react'
import { motion } from 'framer-motion'
import {
  Download, Smartphone, Trophy, Radio, Bell,
  Newspaper, Star, Tv, Sun, Moon, ShieldCheck,
  ArrowRight, Zap, Globe
} from 'lucide-react'
import './App.css'

const features = [
  { icon: Radio, title: 'Resultados en directo', text: 'Sigue los marcadores y partidos en tiempo real.' },
  { icon: Trophy, title: 'Competiciones', text: 'Explora ligas y torneos de diferentes países.' },
  { icon: Bell, title: 'Notificaciones', text: 'Recibe alertas de tus encuentros favoritos.' },
  { icon: Tv, title: 'GolFlash TV', text: 'Explora la programación deportiva disponible.' },
  { icon: Star, title: 'Favoritos', text: 'Organiza tus equipos y partidos favoritos.' },
  { icon: Newspaper, title: 'Noticias y fichajes', text: 'Descubre las novedades del mundo deportivo.' }
]

export default function App() {
  const [light, setLight] = useState(false)
  const [message, setMessage] = useState('')

  async function download() { window.location.assign("https://expo.dev/artifacts/eas/tkckNaoRXM_NHNGHVqxP0COBvZGNkDBhlHRMFRC-pZw.apk"); return;
    const url = '/downloads/GolFlash.apk'
    try {
      const response = await fetch(url, { method: 'HEAD' })
      if (!response.ok || response.headers.get('content-type')?.includes('text/html')) {
        setMessage('La APK estará disponible próximamente.')
        return
      }
      const link = document.createElement('a')
      link.href = url
      link.download = 'GolFlash.apk'
      link.click()
      setMessage('Descarga iniciada.')
    } catch {
      setMessage('No se pudo conectar con el servidor.')
    }
  }

  return (
    <div className={light ? 'site light' : 'site'}>
      <header>
        <a className="brand" href="#inicio">
          <Zap fill="currentColor" />
          GOL<span>FLASH</span>
        </a>
        <nav>
          <a href="#inicio">Inicio</a>
          <a href="#funciones">Funciones</a>
          <a href="#instalacion">Instalación</a>
        </nav>
        <button className="theme" onClick={() => setLight(!light)} aria-label="Cambiar tema">
          {light ? <Moon /> : <Sun />}
        </button>
      </header>

      <main>
        <section className="hero" id="inicio">
          <motion.div
            initial={{ opacity: 0, y: 25 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7 }}
          >
            <div className="eyebrow"><Radio size={16}/> TU CENTRO DEPORTIVO</div>
            <h1>EL DEPORTE<br/>EN TUS <span>MANOS.</span></h1>
            <p>Vive cada partido, descubre las últimas noticias y sigue a tus equipos favoritos desde una sola aplicación.</p>

            <button className="download" onClick={download}>
              <Download />
              <div>Descargar GolFlash<small>APK para Android</small></div>
              <ArrowRight />
            </button>

            {message && <p role="status">{message}</p>}

            <div className="trust">
              <span><Smartphone size={17}/> Android</span>
              <span><ShieldCheck size={17}/> Descarga directa</span>
              <span><Globe size={17}/> Deportes</span>
            </div>
          </motion.div>

          <motion.div className="visual"
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8 }}
          >
            <div className="phone">
              <div className="phone-brand"><Zap/> GOLFLASH</div>
              <div className="live"><Radio size={15}/> EN DIRECTO</div>
              <div className="score">
                <small>VISTA PREVIA</small>
                <div className="teams"><Trophy/><strong>2 - 1</strong><Trophy/></div>
                <div className="teams"><span>Local</span><span>Visitante</span></div>
              </div>
              <div className="phone-card"><Tv/> GOLFLASH TV</div>
              <div className="phone-card"><Trophy/> Competiciones</div>
              <div className="phone-card"><Newspaper/> Noticias deportivas</div>
              <div className="phone-nav"><Radio/><Star/><Globe/><Newspaper/></div>
            </div>
          </motion.div>
        </section>

        <section id="funciones" className="section">
          <div className="eyebrow">DESCUBRE GOLFLASH</div>
          <h2>Todo lo que necesitas.</h2>
          <div className="features">
            {features.map(({ icon: Icon, title, text }) => (
              <motion.article key={title}
                initial={{ opacity: 0, y: 15 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                whileHover={{ y: -5 }}
              >
                <Icon size={28}/>
                <h3>{title}</h3>
                <p>{text}</p>
              </motion.article>
            ))}
          </div>
        </section>

        <section id="instalacion" className="section">
          <div className="eyebrow">EMPIEZA AHORA</div>
          <h2>Instala GolFlash.</h2>
          <div className="features steps">
            <article><b>01</b><h3>Descarga</h3><p>Descarga el archivo APK en tu dispositivo Android.</p></article>
            <article><b>02</b><h3>Instala</h3><p>Abre el archivo y sigue las instrucciones de Android. Verifica su procedencia antes de instalar.</p></article>
            <article><b>03</b><h3>Disfruta</h3><p>Abre GolFlash y explora todas sus funciones.</p></article>
          </div>
          <button className="download" onClick={download}><Download/> Descargar APK</button>
          {message && <p role="status">{message}</p>}
        </section>
      </main>

      <footer>
        <strong>GOLFLASH</strong>
        <p>Tu pasión por el deporte, en un solo lugar.</p>
        <small>© {new Date().getFullYear()} GolFlash. Todos los derechos reservados.</small>
      </footer>
    </div>
  )
}



