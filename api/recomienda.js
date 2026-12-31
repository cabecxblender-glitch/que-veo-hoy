// Función serverless: el token de TMDB nunca llega al navegador.
const GENEROS = {
  risa: '35', tension: '53|9648', emocion: '18|10749', familia: '16|10751',
  accion: '28', miedo: '27', pensar: '878|9648', evadirme: '14|12', aprender: '99|36',
}

async function tmdb(ruta, params = {}) {
  const query = new URLSearchParams({ language: 'es-ES', ...params })
  const res = await fetch(`https://api.themoviedb.org/3${ruta}?${query}`, {
    headers: { Authorization: `Bearer ${process.env.TMDB_TOKEN}` },
  })
  if (!res.ok) throw new Error(`TMDB respondió ${res.status}`)
  return res.json()
}

const alAzar = (lista) => lista[Math.floor(Math.random() * lista.length)]

export default async function handler(req, res) {
  const { animo, tiempo = '130', plataformas = '8', excluir = '' } = req.query
  const ruleta = animo === 'ruleta'
  if (!ruleta && !GENEROS[animo]) return res.status(400).json({ error: 'Estado de ánimo no válido.' })

  const filtros = {
    ...(!ruleta && { with_genres: GENEROS[animo] }),
    'with_runtime.gte': '60',
    'with_runtime.lte': tiempo,
    watch_region: 'ES',
    with_watch_providers: plataformas,
    with_watch_monetization_types: 'flatrate',
    'vote_count.gte': '300',
    'vote_average.gte': '6',
  }

  try {
    const primera = await tmdb('/discover/movie', filtros)
    const vistas = new Set(excluir.split(',').map(Number))
    // Páginas en orden aleatorio, limitadas a las 10 más populares
    const paginas = Array.from({ length: Math.min(primera.total_pages, 10) }, (_, i) => i + 1)
      .sort(() => Math.random() - 0.5)

    for (const page of paginas) {
      const datos = page === 1 ? primera : await tmdb('/discover/movie', { ...filtros, page })
      const libres = datos.results.filter((p) => !vistas.has(p.id))
      if (!libres.length) continue

      const p = await tmdb(`/movie/${alAzar(libres).id}`, {
        append_to_response: 'videos',
        include_video_language: 'es,en',
      })
      const trailers = (p.videos?.results || [])
        .filter((v) => v.site === 'YouTube' && v.type === 'Trailer')
      const trailer = trailers.find((v) => v.iso_639_1 === 'es') || trailers[0]
      return res.status(200).json({
        carteles: ruleta
          ? libres.filter((x) => x.poster_path).slice(0, 8)
              .map((x) => `https://image.tmdb.org/t/p/w342${x.poster_path}`)
          : [],
        peli: {
          id: p.id,
          trailer: trailer?.key,
          titulo: p.title,
          anio: p.release_date?.slice(0, 4),
          duracion: p.runtime,
          nota: p.vote_average.toFixed(1),
          sinopsis: p.overview,
          poster: p.poster_path && `https://image.tmdb.org/t/p/w500${p.poster_path}`,
        },
      })
    }
    res.status(200).json({ peli: null })
  } catch (e) {
    console.error(e)
    res.status(502).json({ error: 'No se ha podido conectar con TMDB. Revisa el token.' })
  }
}
