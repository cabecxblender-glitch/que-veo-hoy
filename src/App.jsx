import { useEffect, useState } from 'react'

const ANIMOS = [
  ['risa', 'Quiero reírme'], ['tension', 'Quiero tensión'],
  ['emocion', 'Quiero emocionarme'], ['familia', 'Plan en familia'],
  ['accion', 'Quiero acción'], ['miedo', 'Quiero pasar miedo'],
  ['pensar', 'Quiero comerme el coco'], ['evadirme', 'Quiero evadirme'],
  ['aprender', 'Quiero aprender algo'],
]
const TIEMPOS = [['100', 'Hasta 1 h 40'], ['130', 'Hasta 2 h 10'], ['300', 'Sin prisa']]
const PLATAFORMAS = [['8', 'Netflix'], ['119', 'Prime Video'], ['337', 'Disney+'], ['1899', 'HBO Max'], ['63', 'Filmin']]

const CLAVE = 'que-veo-hoy:vistas'

function leerVistas() {
  try {
    return JSON.parse(localStorage.getItem(CLAVE)) || []
  } catch {
    return []
  }
}

function Grupo({ titulo, opciones, activas, onElegir }) {
  return (
    <fieldset>
      <legend>{titulo}</legend>
      {opciones.map(([id, texto]) => (
        <button key={id} type="button" aria-pressed={activas.includes(id)} onClick={() => onElegir(id)}>
          {texto}
        </button>
      ))}
    </fieldset>
  )
}

function Trailer({ clave, titulo }) {
  const [abierto, setAbierto] = useState(false)
  return (
    <>
      <button type="button" aria-expanded={abierto} onClick={() => setAbierto(!abierto)}>
        {abierto ? 'Cerrar tráiler' : 'Ver tráiler'}
      </button>
      {abierto && (
        <iframe
          className="trailer"
          src={`https://www.youtube-nocookie.com/embed/${clave}`}
          title={`Tráiler de ${titulo}`}
          allow="encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
        />
      )}
    </>
  )
}

export default function App() {
  const [animo, setAnimo] = useState('')
useEffect(() => { document.body.dataset.animo = animo }, [animo])
  const [tiempo, setTiempo] = useState('130')
  const [plataformas, setPlataformas] = useState(['8'])
  const [peli, setPeli] = useState(null)
  const [vistas, setVistas] = useState([])
  const [estado, setEstado] = useState('')
  const [cargando, setCargando] = useState(false)

  const [giro, setGiro] = useState(null)
  const [porRuleta, setPorRuleta] = useState(false)

  const [yaVistas, setYaVistas] = useState(leerVistas)

  useEffect(() => {
    try {
      localStorage.setItem(CLAVE, JSON.stringify(yaVistas))
    } catch {
      // Sin almacenamiento disponible: la lista dura hasta recargar
    }
  }, [yaVistas])

  function marcarVista() {
    setYaVistas((l) => [...l, { id: peli.id, titulo: peli.titulo }])
    recomendar(porRuleta)
  }

  function quitarVista(id) {
    setYaVistas((l) => l.filter((p) => p.id !== id))
    setVistas((v) => v.filter((x) => x !== id))
  }

  const alternar = (id) =>
    setPlataformas((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]))

  async function girar(carteles) {
    if (!carteles?.length || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    for (let i = 0; i < 16; i++) {
      setGiro(carteles[i % carteles.length])
      await new Promise((r) => setTimeout(r, 70 + i * 12))
    }
    setGiro(null)
  }

  async function recomendar(ruleta = false) {
    setCargando(true)
    setEstado('')
    setPorRuleta(ruleta)
    try {
      const params = new URLSearchParams({
        animo: ruleta ? 'ruleta' : animo,
        tiempo: ruleta ? '300' : tiempo,
        plataformas: plataformas.join('|'), excluir: [...vistas, ...yaVistas.map((p) => p.id)].join(','),
      })
      const res = await fetch(`/api/recomienda?${params}`)
      const datos = await res.json()
      if (!res.ok) throw new Error(datos.error)
      setPeli(null)
      await girar(datos.carteles)
      setPeli(datos.peli)
      if (datos.peli) setVistas((v) => [...v, datos.peli.id])
      else setEstado('No quedan películas con esos filtros. Prueba con más tiempo u otra plataforma.')
    } catch (e) {
      setPeli(null)
      setEstado(e.message || 'No se ha podido buscar. Inténtalo de nuevo.')
    } finally {
      setCargando(false)
    }
  }

  return (
    <main>
      <h1>¿Qué veo hoy?</h1>
      <Grupo titulo="¿Qué te apetece?" opciones={ANIMOS} activas={[animo]} onElegir={setAnimo} />
      <Grupo titulo="¿Cuánto tiempo tienes?" opciones={TIEMPOS} activas={[tiempo]} onElegir={setTiempo} />
      <Grupo titulo="¿Dónde puedes verla?" opciones={PLATAFORMAS} activas={plataformas} onElegir={alternar} />
      <button className="buscar" onClick={() => recomendar()} disabled={cargando || !plataformas.length || !animo}>
        {cargando && !porRuleta ? 'Buscando…' : peli && !porRuleta ? 'Dame otra' : 'Recomiéndame una'}
      </button>
      <button className="ruleta" onClick={() => recomendar(true)} disabled={cargando || !plataformas.length}>
        {cargando && porRuleta ? 'Girando…' : 'Sorpréndeme'}
      </button>
      {giro && <img className="carrete" src={giro} alt="" />}
      <p role="status">{estado}</p>

      {peli && (
        <article className="entrada">
          {peli.poster && <img src={peli.poster} alt={`Póster de ${peli.titulo}`} />}
          <div>
            <h2>{peli.titulo}</h2>
            <p><strong>{peli.anio}, {peli.duracion} min, nota {peli.nota}</strong></p>
            <p>{peli.sinopsis || 'Sin sinopsis en español.'}</p>
            <button type="button" onClick={marcarVista} disabled={cargando}>Ya la he visto</button>
          </div>
        </article>
      )}
      {peli?.trailer && <Trailer key={peli.id} clave={peli.trailer} titulo={peli.titulo} />}

      {yaVistas.length > 0 && (
        <details>
          <summary>Ya vistas ({yaVistas.length})</summary>
          <ul>
            {yaVistas.map((p) => (
              <li key={p.id}>
                {p.titulo} <button type="button" onClick={() => quitarVista(p.id)}>Quitar</button>
              </li>
            ))}
          </ul>
        </details>
      )}

      <footer>
  <a href="https://www.themoviedb.org" target="_blank" rel="noreferrer">
    <img src="/tmdb.svg" alt="TMDB" height="32" />
  </a>
  <p>This application uses TMDB and the TMDB APIs but is not endorsed, certified, or otherwise approved by TMDB.</p>
  <p>Disponibilidad en plataformas: JustWatch.</p>
</footer>
    </main>
  )
}
