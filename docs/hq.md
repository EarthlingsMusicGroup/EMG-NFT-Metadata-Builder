# Earthlings HQ

`/hq` is a closed-beta listening room. It is not linked from the public pages, and the page is `noindex`. The metadata builder at `/builder` is unchanged.

Phase 1 is one walkable floor: a BoomBox corner, a lounge, and a dark wall reserved for a later picture. Avatars are simple low-poly figures with display names. Presence, positions, and text chat use Supabase Realtime. Chat history is stored in `public.hangout_messages`.

The migration in this repo has not been applied. Apply it yourself when you are ready.

## Environment variables

Set these in the host (Vercel) and in `.env.local` for local work. Do not commit the values. Never put the service-role or secret key in a `NEXT_PUBLIC_` variable.

| Name | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | `https://pzihslqmzutcyxhhchsm.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | The publishable key, or the legacy anon key. Same project as spacebar.music. |
| `NEXT_PUBLIC_HQ_AUDIO_SOURCE` | `playlist` (default) or `stream`. |
| `NEXT_PUBLIC_HQ_STREAM_URL` | `https` URL used when the source is `stream`. |
| `NEXT_PUBLIC_HQ_ROOM_GLTF` | Optional `https` glTF for the room. Placeholder geometry is used when this is empty. |
| `NEXT_PUBLIC_HQ_BOOMBOX_GLTF` | Optional `https` glTF for the BoomBox. |
| `NEXT_PUBLIC_HQ_BASIS_PATH` | Optional `https` folder (trailing slash) that hosts the Basis transcoder (`basis_transcoder.js` and `.wasm`). Loaded only when a glTF URL is set. |
| `NEXT_PUBLIC_HQ_PREVIEW` | `1` opens the room without sign-in. Honored only when `NODE_ENV` is not `production`. |

Sign-in is email and password, the same Supabase Auth accounts as spacebar.music. Add `https://earthlingsmusic.com/hq` to the project's auth redirect URLs if you later turn on email links. Phase 1 does not send those links.

Audio and glTF hosts have to be allowed by the content security policy. The Supabase origin, its realtime websocket, and `https://ipfs.io` are already allowed. Any other stream or glTF origin is added at **build time** from the `NEXT_PUBLIC_HQ_*` URLs above. Set them before the production build, then redeploy.

A future radio stream can be switched without a code change by setting `hangout_room.audio_mode` to `stream` and `stream_url` to an `https` URL (admin only). The env vars are the other switch. Playlist mode does not bundle audio. It reads the existing BoomBox clock and catalog through `hangout_boombox_clock` and `hangout_boombox_tracks`.

## Apply the migration

File: `supabase/migrations/20261201220000_hangout_floor.sql`

From a machine you trust, after review:

```bash
supabase link --project-ref pzihslqmzutcyxhhchsm
supabase db push
```

That writes to the hosted database. Do not run it until you mean to. The file does not seed accounts.

Realtime policies in that file apply only to the private topic `hangout:floor`. They do not open other topics.

## Add beta members

The list holds 25 people. The existing `admin` role (the owner, today) can enter before taking a seat, and is the only role that can moderate.

In the SQL editor, as the database owner:

```sql
insert into public.hangout_members (user_id, display_name)
values ('00000000-0000-0000-0000-000000000000', 'Their name');
```

Replace the id with the person's `auth.users.id`. The email on that account must already exist. Display names are what the room shows.

After the owner is inside, **Moderate…** can add someone by email and display name. That calls `hangout_invite_member`. It fails with a clear message when the list is full, the email has no account, or the name is empty.

Removing a row frees a seat. Mute and kick do not.

Mute lasts 10 minutes. Kick lasts a day. Lock keeps people who are already inside and refuses new tickets until an admin unlocks the room.

## Local test

```bash
pnpm install
pnpm dev
```

Open `http://localhost:3000/hq`.

- Without the two Supabase variables, the page says the room is not configured.
- With them, sign in as an allow-listed account after the migration is applied.
- `NEXT_PUBLIC_HQ_PREVIEW=1` (development only) walks the room with two local stand-ins. Preview does not write to the database and does not stream music.

`/builder` should still load.

Quality buttons in the room: Low, Mid, Desktop. Low drops the extra light, grain, and audio-reactive bars, and shows at most 8 full avatars.

## Phone budget

The placeholder scene is measured by `node --experimental-strip-types --import ./scripts/hq-register.mjs ./scripts/hq-budget.selfcheck.mts`.

Targets: first load of the hangout (not the site shell, not the music) at or under 12 MB, hard cap 18 MB; 80,000 visible triangles; 50 draw calls. `scripts/measure-hq-budget.mjs` prints the gzip size of the `/hq` client chunks after `pnpm build` and exits non-zero above the hard cap.

## Later

`src/lib/hq/live-session.ts` is the voice and video seam. It returns nothing, so the east wall stays dark. A later phase can return a session from there without rebuilding the floor.

Real glTF should be KTX2/Basis (ETC1S for props, UASTC for the BoomBox and key walls), 1024 textures, 2048 only for a hero. Do not ship 4K or uncompressed images in the scene.
