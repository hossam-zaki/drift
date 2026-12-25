# For an AI assistant helping someone install Drift

Drift is a home screen for LG webOS TVs, installed through LG's own Developer Mode. No root. Tested on one TV, an LG C6 on webOS 26: say so if theirs is different.

## Before you start
- Python 3, and `ssh` and `ssh-keygen`. Nothing else to install.
- The person has to do these on the TV: install **Developer Mode** from LG's app store, sign in with a free account from webostv.developer.lge.com, turn on **Dev Mode Status** (the TV restarts), then turn on **Key Server**. That screen shows the TV's IP address and a passphrase.

## Install
1. Weather is optional. Ask for their city, look it up at `https://geocoding-api.open-meteo.com/v1/search?name=CITY`, and write `app/my-settings.js`: `CONFIG.weather = {"lat": 38.72, "lon": -9.14, "unit": "celsius"};`. For no weather: `CONFIG.weather = null;`
2. `python3 build.py` downloads the scenes once (about 260 MB) and makes `Drift.ipk`.
3. The first install asks for the passphrase, so let the person run it in their own terminal and type it there: `python3 install.py TV_IP`. Later installs need no passphrase, and you can run them.
4. On the TV: Down, **Settings**, **Home button opens**, **Drift**, then **Allow**.
5. Turn Key Server off again.

Spotify is optional and needs Premium: see the README. The person signs in on Spotify's page themselves.

## Rules
- Don't ask for the passphrase or any Spotify password in chat.
- Never commit, upload or print `app/spotify-login.js`, `app/my-settings.js`, or any `Drift.ipk` built after connecting Spotify.
- To undo everything: set **Home button opens** back to **LG home**, then `python3 install.py TV_IP --uninstall`.

## Changing Drift
- Plain ES5 JavaScript in `app/`, with no build step. TVs run old browsers: no modules, no arrow functions, no async.
- The TV has one video decoder. `app/scenes.js` lists where each scene sits in one video file, and Drift jumps within it. Opening another file makes the TV show its HDR logo again.
- `node demo/serve.js` shows it at http://127.0.0.1:8765. Test the arrow keys, Return and Esc.
