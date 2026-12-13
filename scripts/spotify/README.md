# Top artists: your Spotify on the home page

The "On repeat this month" row in Off the clock shows your own top artists to every visitor, with no sign-in: the last four weeks first, topped up from the last six months when that list is short.
Headliner had each visitor log in to their own Spotify (client-side PKCE). Here the page shows one
person's listening, so your credentials stay on the server: a small Vercel function,
`api/spotify/top-artists.ts`, holds them and returns only names, Spotify links, one image and up to
two genres per artist.

You do this once, on your Mac.

## 1. Get a Spotify app with a client secret

1. Open https://developer.spotify.com/dashboard and log in.
2. Reuse the Headliner app, or create a new one (any name and description, tick Web API).
   Every dashboard app has a client secret, including Headliner's, even though Headliner never used it.
3. In the app's settings, under Redirect URIs, add exactly `http://127.0.0.1:8888/callback` and save.
   Keep Headliner's existing redirect URIs if you reuse that app.

## 2. Put the client id and secret in .env.local

In the portfolio folder, create `.env.local` with two lines (your values, no quotes):

```
SPOTIFY_CLIENT_ID=your client id
SPOTIFY_CLIENT_SECRET=your client secret
```

`.env.local` is ignored by git. Never put these in a file that gets committed, and never give them a
`VITE_` prefix (that would ship them to every visitor's browser).

## 3. Connect your account

```
npm run spotify:connect
```

It opens Spotify's consent page (or prints the link), asking only for `user-top-read`. Click Agree.
The script then:

- saves `SPOTIFY_REFRESH_TOKEN` into `.env.local` (file mode 600),
- writes your current top artists to `src/data/topArtists.snapshot.json`,
- prints the three variable names to add in Vercel. It never prints the values.

It stops after the callback, or after 5 minutes if nothing arrives.

## 4. Add the three variables in Vercel

Vercel dashboard, your project, Settings, Environment Variables. Add, for Production (and Preview if
you like), copying each value from `.env.local`:

- `SPOTIFY_CLIENT_ID`
- `SPOTIFY_CLIENT_SECRET`
- `SPOTIFY_REFRESH_TOKEN`

Then redeploy so the function sees them.

## 5. Commit the snapshot

Commit `src/data/topArtists.snapshot.json`. It is the fallback the page shows if the function is not
configured or Spotify is down. Run `npm run spotify:connect` again whenever you want to refresh it.

## Good to know

- The function caches for 12 hours at Vercel's edge (and may serve the previous answer for up to a
  day more while it refreshes), so changes in your listening show up within about half a day.
- It uses Spotify's medium term range (roughly the last six months) and the top 10 artists.
- `npm run dev` serves the same function locally, reading the three values from `.env.local`.
  `vite preview` does not, so there the row shows the snapshot (or nothing if it is empty).
- If you revoke the app's access in your Spotify account settings, the row quietly falls back to the
  snapshot. Run `npm run spotify:connect` again and update `SPOTIFY_REFRESH_TOKEN` in Vercel.
- When both the function and the snapshot are empty, the row is not rendered at all.
- Until the three variables are set in Vercel, the function answers 503 and the browser console shows
  one "Failed to load resource" line on the home page. It goes away once they are added.
- The function takes no parameters. Any address with a query string is redirected to the plain one,
  so nobody can skip the 12-hour cache by adding `?something` and make every visit reach Spotify.

The row shows his top artists from the last four weeks (Spotify's short_term range), so it changes month to month on its own; the function refreshes it at most twice a day (12 hour cache).
