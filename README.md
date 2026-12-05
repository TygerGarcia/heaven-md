# Heaven-Md

A multi-device WhatsApp bot built with Node.js and Baileys. It ships with group
management, downloads, stickers, media tools, AI helpers, economy commands, a
level/XP/streak rewards system (`.rank`, `.streak`, `.top`) and a plugin system. YouTube audio downloads include a metadata card (title, artist,
duration, views, thumbnail) and ID3 tags with cover art.

The bundled default theme is **Ultra Ego Vegeta** (`THEME=SUHAIL`), and the bot
name is **Heaven-Md**.

## Requirements

- Node.js **22.5 or newer**
- npm
- ffmpeg (media commands)
- yt-dlp (`.play` / `.song` audio downloads; bundled automatically via the `yt-dlp-exec` npm dependency — no system install needed on npm-only hosts)
- Optional: MongoDB or PostgreSQL for persistent data

## Quick start

```bash
npm install
cp .env.example .env
# edit .env with your numbers and keys
npm start
```

On the first run, if `SESSION_ID` is empty, the bot prints a QR code or asks for
a pairing code in the terminal. Link it from
**WhatsApp → Settings → Linked devices**.

## Termux (Android)

```bash
bash install-termux.sh        # full setup
# or, to install only the dependencies:
bash termux-deps.sh
npm run termux
```

Use `bash termux-deps.sh --clean` to remove `node_modules` before reinstalling.

The installer sets up Node.js, ffmpeg, ImageMagick and the native libraries for
`canvas`. It also installs `git`, so Baileys' dependencies resolve on older
setups. Native builds can take several minutes on a phone.

### Shared storage vs Termux home

Android does **not allow symlinks** on shared storage such as
`/storage/emulated/0`, and `npm`/`node-gyp` need them. On shared storage native
modules like `canvas` cannot be built (`EACCES: permission denied, symlink ...
python3`). `canvas` is optional and the bot runs without it; only the `.ttp`
and `.say` sticker commands need it.

For full functionality, copy the project into Termux's own home directory:

```bash
cp -r "/storage/emulated/0/opencode Projects/Suhail-Md-3.0-main" ~/Heaven-Md
cd ~/Heaven-Md
npm approve-scripts canvas   # allow the optional canvas build
bash termux-deps.sh --clean
```

Everything then builds and runs from `~/Heaven-Md`. Re-copy the folder after
changing files outside Termux.

## Troubleshooting

### Termux says `Unable to locate package cairo` or `pixman`

Termux renamed those packages. Use the installer, or install the current names:

```bash
pkg install nodejs ffmpeg yt-dlp git python imagemagick libcairo libpixman pango librsvg libjpeg-turbo giflib libwebp
```

Do not run `npm install pixman`: `pixman` and `cairo` are Termux system
libraries, not npm packages.

### `npm error code EALLOWGIT`

npm 12 blocks Git dependencies by default. This repo ships an `.npmrc` that
allows them and overrides Baileys' `libsignal` Git dependency with a pinned
GitHub tarball, so no SSH key is needed. If you deleted `.npmrc`, recreate it:

```ini
allow-git=all
allow-remote=all
```

### `EACCES: permission denied, symlink ... python3` while building canvas

The project is on Android shared storage, where symlinks are disabled. `canvas`
is optional, so the install continues without it; only `.ttp` and `.say`
stickers need it. To build it, move the project to Termux home and approve it:

```bash
cp -r "/storage/emulated/0/opencode Projects/Suhail-Md-3.0-main" ~/Heaven-Md
cd ~/Heaven-Md
npm approve-scripts canvas
bash termux-deps.sh --clean
```

### `sharp` did not load

`sharp` only ships prebuilt binaries for desktop platforms, so on Android
`require("sharp")` may fail. This project adds `@img/sharp-wasm32`, a WebAssembly
`sharp` build, as an optional dependency, so a normal `npm install` should make
`sharp` work on Android. If it still fails, reinstall; the bot detects this and
still starts, and only image resizing (and sticker plugins that use `sharp`,
such as `say.smd`) are affected.

### Commands fail because `canvas` did not build

Make sure the cairo/pango packages above are installed, then build from Termux
home (see the shared-storage note). `.ttp` and `.say` are the only commands that
use `canvas`.

## Configuration

Copy `.env.example` to `.env` and fill in what you need:

| Variable | Purpose |
| --- | --- |
| `OWNER_NUMBER` | Your WhatsApp number in international format, without `+`. Separate multiple numbers with commas. |
| `OWNER_NAME` | Display name for the owner. |
| `SESSION_ID` | Existing WhatsApp session, if you already have one. |
| `PREFIX` | Command prefix. Default `.`; use `all` for no prefix. |
| `MODE` | `public` or `private`. |
| `THEME` | Theme key. Default `SUHAIL` (Ultra Ego Vegeta). |
| `MONGODB_URI` | MongoDB connection string, optional. |
| `DATABASE_URL` | PostgreSQL connection string, optional. |
| `OPENAI_API_KEY` | OpenAI key for AI commands, optional. |
| `HF_TOKEN` | Hugging Face token for image generation, optional. |
| `TELEGRAM_BOT_TOKEN` | Token used by the Telegram sticker downloader, optional. |
| `REMOVE_BG_KEY` | remove.bg key, optional. |
| `SCAN_URL` | Optional QR/pairing page shown in session error logs. |
| `PLUGIN_LIST_URL` | Optional JSON catalog used by the `.listplugin` command. |
| `COMMAND_COOLDOWN_MS` | Per-user command cooldown in milliseconds. Default `20000` (20 seconds); admins and the owner are exempt. Set to `0` to disable. |

Other settings live in `config.js` and can also be supplied as environment
variables. See the comments there for the full list.

## Project layout

```text
index.js          entry point
config.js         runtime configuration
lib/              core bot, helpers, database and scratch code
plugins/          command modules (*.smd)
Themes/           menu and message themes
data/             local store, LID map and JSON data
```

## Docker

```bash
docker build -t heaven-md .
docker run --env-file .env -p 8000:8000 heaven-md
```

## Deploying on bot-hosting.net

Bot-Hosting supports WhatsApp (Baileys) bots with sessions that survive
restarts. Tested configuration:

1. Create a **WhatsApp / Node.js** deployment (Node.js 22+).
2. Upload the project as an archive **without** `node_modules/`, `temp/`
   contents, or `.env` — the server runs `npm install` itself, and
   `node_modules` alone is ~150 MB. This repo's `.dockerignore` lists the
   same exclusions. Start command: `npm start`.
3. Set these variables in the panel (Environment → secrets):
   - `OWNER_NUMBER` — your number, international format without `+`
   - `OWNER_NAME`, `BOT_NAME` — display names
   - `SESSION_ID` — an existing session, **or** include the
     `lib/Heaven_Baileys/` folder in the upload to stay logged in, **or**
     leave empty and pair on first run via the panel console / `GET /qr`
   - `WEB_ADMIN_TOKEN` — a long random value; required to use the `/chat`
     and `/qr` web endpoints once the port is public
   - `MODE=public`, `PREFIX=.`, `TZ=Asia/Karachi` (or your timezone)
   - Optional keys: `OPENAI_API_KEY`, `HF_TOKEN`, `TELEGRAM_BOT_TOKEN`,
     `REMOVE_BG_KEY`, `MONGODB_URI`, `DATABASE_URL`
4. `.play`/`.song` use the `yt-dlp-exec` npm package (its postinstall
   downloads the yt-dlp binary for the server's platform during
   `npm install`, so npm-only containers work with no system packages).
   Sticker/video conversion still needs **ffmpeg** on the server; without
   it, audio downloads automatically fall back to native m4a. Check the
   environment with `npm run doctor` in the console.
5. **Updating later:** push new code to GitHub, set `GITHUB=owner/repo`
   (or `UPDATE_ZIP_URL` to a direct zip link) in the panel env vars, then
   run **`.update`** in WhatsApp. It pulls the zip (or `git pull` if the
   deployment is a git checkout), runs `npm install` when dependencies
   changed, and restarts the bot. `.env`, the WhatsApp session, `data/`,
   and `node_modules/` are never overwritten.

> ⚠️ **Plan sizing:** the bot idles at ~180 MB RAM and media commands spike
> well above that. The free plan (256 MB RAM) is likely to OOM under load;
> Starter+ (2 GB) is recommended. Free deployments also need manual renewal
> every 4 days in the panel.

## Scripts

```bash
npm start        # run the bot
npm run termux   # run on Termux
npm run run      # start with PM2 as Heaven-Md
npm run stop     # stop the PM2 process
```

## Notes

- Keep `.env` private. It is gitignored.
- The bot can run without MongoDB/PostgreSQL, but some features need a database.
- Command names, plugin extensions and the default theme key are kept stable so
  existing plugins and settings continue to work.

## License

MIT. See [LICENSE](LICENSE).
