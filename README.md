# Drift

A calm, HDR home screen for LG OLED TVs. A clock, your apps, and a slow 4K sky. No ads, no rows of suggestions, no root.

![Drift's home screen: a clock and a row of app names over a sunrise at sea](docs/home.jpg)

- **Moving, Drifting or Black.** Thirteen 4K HDR10 scenes: night skies and sunsets filmed in Chile, slow pans across South African skies, or a plain black screen with only a clock.
- **Home opens Drift.** Turn it on once, and the Home button, closing an app and switching on the TV all lead here. LG's own home screen shows for a moment first, and is always one button away.
- **Spotify on the home screen.** Your playlists, what is playing, and pause under your thumb (needs Premium).
- **Weather when it matters.** Beside the date: usually just what it's like outside, but "Rain at 4 PM", "Snow until 6 PM" or "Freezing by 9 PM" when that's coming in the next 12 hours. It isn't a source of weather warnings.
- **Easy on an OLED.** Names fade after 25 seconds, the small clock moves every minute, and after 10 minutes untouched the picture goes black.
- **Yours to change.** Plain HTML, CSS and JavaScript, with the apps and timings in one short file.

| | |
|---|---|
| ![The music player beside the clock](docs/player.jpg) | ![Choosing a playlist](docs/playlists.jpg) |
| ![The background options](docs/backgrounds.jpg) | ![Resting: only the picture and a small clock](docs/resting.jpg) |

The screenshots are ordinary (SDR) pictures with sample music. On the TV the scenes are HDR. Pictured: ALMA (ESO/NAOJ/NRAO)/C. Malin, ESO/B. Tafreshi and Poly Haven.

## Will it work on my TV?

Drift is made and tested on one set: an **LG C6 OLED (OLED55C6AUA) on webOS 26**. Other recent LG TVs may work, but nobody has tried. It is installed through LG's own Developer Mode, and changes nothing else on the TV.

## Install

It takes about 15 minutes, once. You need a computer on the same Wi-Fi with Python 3 and OpenSSH, and about 300 MB free on the TV.

**On the TV**

1. Install **Developer Mode** from LG's app store.
2. Make a free account at [webostv.developer.lge.com](https://webostv.developer.lge.com), and sign in with it in the Developer Mode app.
3. Turn on **Dev Mode Status**. The TV restarts.
4. Open Developer Mode again and turn on **Key Server**. Leave this screen up: it shows the TV's IP address and a passphrase.

**On your computer**

```bash
git clone https://github.com/hossam-zaki/drift.git
cd drift
python3 setup.py
```

Setup asks which city you want weather for, offers to connect your own Spotify, downloads the scenes (about 260 MB, once), then asks for your TV's address and passphrase and installs Drift. You can skip any question and run it again later. Turn Key Server off afterwards.

Your answers stay on your computer and your TV. Git ignores the files they are kept in.

**Make it your home screen.** In Drift, press Down, choose **Home opens LG** so it reads **Home opens Drift**, and choose Allow if the TV asks. Switch it back before you uninstall Drift.

## Keep it installed

LG's Developer Mode lapses after about 40 days, and the TV then removes Drift. Open Developer Mode and press EXTEND now and then, or run this weekly:

```bash
python3 renew.py 192.168.1.50
```

## The remote

| Press | What it does |
|---|---|
| Left, Right, OK | Open an app. The console asks for its HDMI port once |
| Up | The music player while there is a song, otherwise clears the screen |
| Down | Backgrounds, the Home button setting, and LG's own home screen |
| Back | One step back, then clears the screen |
| Anything, while resting | Brings the names back. If music is playing, Pause is ready under OK |

## Spotify

You need Premium, and your own free Spotify developer app, because Spotify limits how many people one app can serve.

1. At [developer.spotify.com/dashboard](https://developer.spotify.com/dashboard), create an app. Set its redirect address to `http://127.0.0.1:8766/callback`, and tick **Web API** and **Web Playback SDK**.
2. Run `python3 setup.py` and paste the app's Client ID when asked. You sign in on Spotify's own page.

Good to know:

- An LG TV plays one sound or video at a time. While music plays on the TV, the background is a slowly drifting still of the same scene. Playing on a phone or speaker keeps the moving video.
- Spotify's web player isn't officially supported on LG TVs. If it stops working, Drift can still control Spotify on another device.
- Spotify asks you to connect again after about 6 months. Run setup again.
- **Never share `app/spotify-login.js`, or a `Drift.ipk` built after connecting.** Both hold a key to your Spotify playback. Git ignores them here.

## Change it

- **City or Spotify:** `python3 setup.py`
- **Apps and timings:** edit [`app/config.js`](app/config.js), then:

```bash
python3 build.py
python3 install.py 192.168.1.50
```

To try Drift on your computer, run `node demo/serve.js` and open http://127.0.0.1:8765. HDR video needs a browser that plays HEVC, such as Safari, or Chrome on a recent Mac.

To remove Drift:

```bash
python3 install.py 192.168.1.50 --uninstall
```

## How the Home button works

LG doesn't let an app replace its home screen. So a small helper on the TV listens for which app is in front, through the same local interface that phone remote apps use. When LG's home screen appears, it opens Drift. That is why LG's screen flashes up first. Nothing is patched, and turning the setting off stops it.

What leaves your TV: requests to Spotify if you connect it, and to [open-meteo.com](https://open-meteo.com) if you turn weather on. Drift has no accounts and no analytics.

## Credits

- **[Free My TV](https://github.com/simbasjungles/free-my-tv)** (MIT): the packager, installer, renewal script and TV service come from it. The Home button service is danieldietzler's [pull request 652](https://github.com/simbasjungles/free-my-tv/pull/652). If you want films, series and picks on your home screen, use Free My TV.
- **[CleanFrame](https://github.com/nthnclrk/CleanFrame)**: the inspiration.
- **Moving scenes:** ESO/B. Tafreshi and ALMA (ESO/NAOJ/NRAO)/C. Malin, from [eso.org](https://www.eso.org/public/videos/), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Changed: converted to HDR10, slowed slightly, trimmed, with fades added.
- **Drifting scenes:** made from [Poly Haven](https://polyhaven.com) skies by Greg Zaal, Jarod Guest and Rico Cilliers, CC0.
- **Typeface:** Albert Sans, SIL Open Font License.

Built with [Claude Code](https://claude.com/claude-code).

## License

[MIT](LICENSE) for the code. The scenes keep their own licenses, above. Not affiliated with LG, Spotify, or any app named here.
