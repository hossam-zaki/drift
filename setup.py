#!/usr/bin/env python3
"""Sets up your own Drift: your city, your Spotify (optional), then builds it and puts it on your TV.

    python3 setup.py

Run it again whenever you want to change something. Your answers stay on this computer and your TV, in
app/my-settings.js and app/spotify-login.js. Git ignores both. Needs Python 3 only.
"""
import json
import os
import re
import subprocess
import sys
import urllib.parse
import urllib.request

ROOT = os.path.dirname(os.path.abspath(__file__))
SETTINGS = os.path.join(ROOT, 'app', 'my-settings.js')
LOGIN = os.path.join(ROOT, 'app', 'spotify-login.js')


def ask(question, default=''):
    return input(question + ' ').strip() or default


def yes(question):
    return ask(question + ' (y/n)', 'n').lower().startswith('y')


def find(city):
    """Places by that name, from open-meteo.com: [(label, latitude, longitude, country code)]. "Paris, Texas" works."""
    name, _, region = (p.strip() for p in city.partition(','))
    url = 'https://geocoding-api.open-meteo.com/v1/search?' + urllib.parse.urlencode({'name': name, 'count': 50, 'language': 'en', 'format': 'json'})
    with urllib.request.urlopen(url, timeout=15) as r:
        places = json.load(r).get('results') or []
    found = []
    for p in places:
        parts = [p.get('name'), p.get('admin1'), p.get('country')]
        words = ' '.join([x for x in parts[1:] if x] + [p.get('country_code') or '']).lower()
        if all(w in words for w in region.lower().replace(',', ' ').split()):
            found.append((', '.join(x for x in parts if x), p['latitude'], p['longitude'], p.get('country_code')))
    return found[:6]


def location():
    if os.path.exists(SETTINGS) and not yes('Your weather location is already set. Change it?'):
        return
    while True:
        city = ask('Which city is the weather for? Press Return for no weather:')
        if not city:
            weather = None
            break
        try:
            places = find(city)
        except OSError:
            print('Could not reach open-meteo.com. Check your connection and try again.')
            continue
        if not places:
            print('No place found by that name. Try the full name, or just the city.')
            continue
        for i, p in enumerate(places, 1):
            print('  %d. %s' % (i, p[0]))
        pick = ask('Which one? Press Return to search again:')
        if not pick.isdigit() or not 1 <= int(pick) <= len(places):
            continue
        label, lat, lon, country = places[int(pick) - 1]
        usual = 'F' if country in ('US', 'BS', 'BZ', 'KY', 'LR', 'PW') else 'C'
        unit = ask('Fahrenheit or Celsius? (F/C, Return for %s)' % usual, usual).upper()
        # Two decimals is about a kilometre: enough for weather.
        weather = {'lat': round(lat, 2), 'lon': round(lon, 2), 'unit': 'fahrenheit' if unit.startswith('F') else 'celsius'}
        print('Weather: ' + label)
        break
    with open(SETTINGS, 'w', encoding='utf-8') as f:
        f.write('// Yours, written by setup.py. Anything in config.js can be changed here too.\nCONFIG.weather = ' + json.dumps(weather) + ';\n')


def spotify():
    if os.path.exists(LOGIN):
        if not yes('Spotify is already connected. Connect it again?'):
            return
    elif not yes('Connect your Spotify? It needs Premium.'):
        return
    print('''
Spotify needs you to have your own free developer app:
  1. Sign in at https://developer.spotify.com/dashboard and choose Create app. Any name will do.
  2. Set the redirect address to  http://127.0.0.1:8766/callback
  3. Tick Web API and Web Playback SDK, save, and copy the Client ID.
''')
    client = ask('Paste the Client ID, or press Return to skip:')
    if not client:
        return
    if not re.fullmatch(r'[0-9a-zA-Z]{32}', client):
        print('That is not a Client ID (32 letters and numbers). Skipping Spotify; run setup.py again to add it.')
        return
    if subprocess.call([sys.executable, os.path.join(ROOT, 'connect-spotify.py'), client]):
        print('Spotify was not connected. The rest carries on; run setup.py again to add it.')


def television():
    subprocess.check_call([sys.executable, os.path.join(ROOT, 'build.py')])
    print('\nOn the TV, open Developer Mode with Dev Mode Status and Key Server on. It shows the IP address and passphrase.')
    ip = ask("Your TV's IP address, or press Return to install later:")
    if not ip:
        print('When you are ready: python3 install.py and the IP address')
    elif not re.fullmatch(r'\d{1,3}(\.\d{1,3}){3}', ip):
        raise SystemExit('That is not an IP address. Run python3 install.py and the address, like 192.168.1.50')
    else:
        raise SystemExit(subprocess.call([sys.executable, os.path.join(ROOT, 'install.py'), ip]))


if __name__ == '__main__':
    try:
        location()
        spotify()
        television()
    except (KeyboardInterrupt, EOFError):
        raise SystemExit('\nStopped. Run setup.py again any time.')
