# ¿Qué veo hoy?

Recomienda una película según tu estado de ánimo, tu tiempo y tus plataformas.

Hecho con React, Vite, una función serverless de Vercel y la API de TMDB.

El modo ruleta ("Sorpréndeme") elige al azar entre tus plataformas, sin mirar ánimo ni tiempo.

Las películas marcadas como "Ya la he visto" se guardan en el navegador (localStorage).

## Arrancar en local

1. Crea una cuenta en TMDB y copia tu "API Read Access Token" (Ajustes > API).
2. Copia `.env.example` como `.env.local` y pega el token.
3. Ejecuta `npm install` y después `npm run dev`.
Con `npm run dev` se ve la interfaz, pero la búsqueda no funciona porque no arranca `/api`.

## Publicar

Importa el repositorio en Vercel y añade la variable de entorno `TMDB_TOKEN`.

## Créditos

This product uses the TMDB API but is not endorsed or certified by TMDB.
Disponibilidad en plataformas: JustWatch.
