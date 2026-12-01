# SwingScout

An iPhone app for the dugout. It tracks the batting order, shows a scouting card
for whoever's up (last time up, today's line, tendencies, swing feedback), reads
it aloud through your Meta glasses, and lets you log each at-bat in a couple of
taps — with a still from the glasses camera attached.

Works for softball and baseball. Built with Expo, so you can develop on Windows.

---

## What you need

| Thing | Cost | Why |
|---|---|---|
| Node.js LTS (nodejs.org) | free | runs the project on your PC |
| Expo account (expo.dev) | free tier works | EAS builds the iPhone app in the cloud |
| Apple Developer Program | $99/yr | required to install your own apps on an iPhone |
| Meta AI app + your glasses | — | the glasses connect to the app through Meta AI |
| iPhone on iOS 17 or newer | — | Meta's glasses SDK requires iOS 17 |

You do **not** need a Mac or Xcode.

---

## One-time setup

### 1. Install and name the app

Open a terminal (PowerShell) in this folder:

```powershell
npm install
npm install -g eas-cli
```

Open `app.json` and replace `CHANGEME` in **both** `bundleIdentifier` and
`package` with something unique to you, like `com.trevor.swingscout`.

### 2. Glasses: turn on Developer Mode

1. Pair your glasses in the **Meta AI** app as normal.
2. In Meta AI: **Settings → App Info**, tap the **App version** row 5 times.
3. Turn on **Developer Mode** and confirm.

While Developer Mode is on, the `"metaAppId": "0"` in `app.json` is fine.
When you want to share the app with other coaches, create an app in the
[Meta Wearables Developer Center](https://wearables.developer.meta.com/),
put its App ID and Client Token into `app.json`, and rebuild.

### 3. iPhone: turn on Developer Mode

**Settings → Privacy & Security → Developer Mode → On** (the phone restarts).
This option shows up after the first development build is installed, so if you
don't see it yet, do step 4 first and come back.

### 4. Build the app for your iPhone

```powershell
eas login
eas init                 # links this folder to your Expo account
eas device:create        # gives you a link — open it ON YOUR IPHONE to register it
npm run build:dev        # = eas build --profile development --platform ios
```

EAS will ask you to sign in with your Apple ID and will create the signing
certificates for you (say yes to everything). The build runs in the cloud and
takes about 15–25 minutes. When it finishes, open the link/QR code on your
iPhone to install **SwingScout**.

You only rebuild when native stuff changes (`app.json` plugins, new packages
with native code). Normal code changes reload instantly — see below.

### 5. Run it

```powershell
npm start
```

Open SwingScout on the iPhone — it finds the dev server on your PC. Your PC and
phone must be on the same Wi-Fi (allow Node through Windows Firewall when
asked). If they can't see each other, run `npx expo start --dev-client --tunnel`.

Edit any file under `src/` and the app updates on your phone in a second or two.

### 6. Connect the glasses (in the app)

Tap the **🕶 Not set up** bar on the home screen:

1. **Connect** — jumps to Meta AI, approve SwingScout, it jumps back.
2. **Allow camera** — approve in Meta AI.
3. **Test the camera** — start the camera and you should see the live view.

No glasses nearby? Use **"Use phone camera as glasses"** on that screen to
test everything with the iPhone camera.

To hear scouting reports in the glasses, connect them as a Bluetooth audio
device in iPhone Settings (they usually already are) and hit **Play test**.

---

## Using it at the field

The development build needs your PC running `npm start`. For game day, make a
standalone build that works on its own:

```powershell
npm run build:preview
```

Install that one from the link like before. Your data stays on the phone.

**Before the game:** add your team (and any opponent you want to scout) →
add players → **Start a game** → tap players in batting order → **Play ball**.

**Each at-bat:**

1. The scouting card shows who's up, what they did last time, and tips.
   When the batter changes, it's read aloud automatically (toggle at the bottom).
2. Start the glasses camera and tap **📸 Snap swing** at contact.
3. Tap the result (1B, K, GO…), tap where it went on the field, add RBI and any
   swing notes (late, rolled over, chased…).
4. **Save · next batter**.

Long-press any logged at-bat to delete it. Change the order mid-game with
**Edit** at the end of the lineup strip. Use **− / +** in the header for the inning.

The swing-note chips are what drive the **Swing feedback** tips: tag "rolled
over" twice and the card will tell you about it next time that hitter is up.

---

## How it's built

```
src/
  app/                    screens (Expo Router — each file is a screen)
    index.tsx             home: glasses status, games, teams
    glasses.tsx           connect/permission/test, mock mode
    teams/new.tsx         create team
    teams/[id].tsx        roster
    player/[id].tsx       player report + full at-bat history
    game/new.tsx          pick team, opponent, batting order
    game/[id]/index.tsx   live game: lineup strip, camera, scouting card, logging
    game/[id]/lineup.tsx  mid-game lineup changes
  glasses/GlassesProvider.tsx   all Meta glasses logic (one place)
  lib/stats.ts            batting line, tendencies, swing tips, spoken report
  lib/results.ts          result codes, field zones, swing tags
  lib/photos.ts           saves glasses photos into app storage
  store/useStore.ts       teams/players/games/at-bats, saved on the phone
```

The glasses connection uses
[`expo-meta-wearables-dat`](https://www.npmjs.com/package/expo-meta-wearables-dat),
a community wrapper around Meta's official Wearables Device Access Toolkit.

---

## Known limits (and what's next)

- **Stills, not video clips (yet).** The glasses module gives a live view and
  photo capture, but doesn't save video to a file. Recording a clip per at-bat
  needs a small custom native module — that's the next phase, and also what
  unlocks automatic swing analysis (Apple Vision body-pose tracking).
- **Meta's toolkit is a developer preview.** You can use it yourself and share
  with testers through the Meta Wearables Developer Center, but not publish to
  the App Store until Meta allows it.
- **Data lives on one phone.** No cloud sync yet; adding Supabase later would let
  several coaches share the same history.
- **New React Native architecture.** Expo SDK 58 runs the new architecture,
  which the glasses wrapper lists as untested. If the glasses screen crashes,
  that's the first thing to check — open an issue on the wrapper's GitHub.

## Troubleshooting

| Problem | Fix |
|---|---|
| "Glasses SDK failed to start" | You're in Expo Go. Open the SwingScout app EAS installed instead. |
| Connect never comes back from Meta AI | Update Meta AI, confirm Developer Mode is on, try again. |
| Camera won't start | Open the glasses' arms, make sure they're connected in Meta AI, check for a glasses firmware update. |
| "Glasses are too hot" | Let them cool; lower streaming time between at-bats. |
| Phone can't reach `npm start` | Same Wi-Fi + allow Firewall, or use `--tunnel`. |
| Need to rebuild? | Only after changing `app.json` or adding native packages: `npm run build:dev`. |
