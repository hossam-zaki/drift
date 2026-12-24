#!/usr/bin/env python3
"""Connects Drift to your Spotify account (Premium). Run once, and again about every 6 months.

    python3 connect-spotify.py CLIENT_ID          # for the TV: then run build.py and install.py
    python3 connect-spotify.py CLIENT_ID --demo   # for the demo on this computer

CLIENT_ID is from an app you create at developer.spotify.com/dashboard, with this redirect address and with
"Web API" and "Web Playback SDK" ticked:

    http://127.0.0.1:8766/callback

You sign in on Spotify's own page; this never sees your password. It saves a key in spotify-login.js that can read
your playlists and control playback, so don't share that file, or a Drift.ipk built after running this.
"""
import base64
import hashlib
import http.server
import json
import os
import re
import secrets
import sys
import urllib.error
import urllib.parse
import urllib.request
import webbrowser

HERE = os.path.dirname(os.path.abspath(__file__))
REDIRECT = 'http://127.0.0.1:8766/callback'
SCOPES = ('streaming user-read-email user-read-private user-read-playback-state user-modify-playback-state '
          'user-read-currently-playing playlist-read-private playlist-read-collaborative user-library-read')


def main():
    args = [a for a in sys.argv[1:] if a != '--demo']
    if len(args) != 1 or not re.fullmatch(r'[0-9a-zA-Z]{32}', args[0]):
        raise SystemExit(__doc__)
    client = args[0]
    out = os.path.join(HERE, 'demo') if '--demo' in sys.argv else os.path.join(HERE, 'app')
    verifier, state, got = secrets.token_urlsafe(64), secrets.token_urlsafe(16), {}
    challenge = base64.urlsafe_b64encode(hashlib.sha256(verifier.encode()).digest()).decode().rstrip('=')

    class Handler(http.server.BaseHTTPRequestHandler):
        def do_GET(self):
            url = urllib.parse.urlparse(self.path)
            q = {k: v[0] for k, v in urllib.parse.parse_qs(url.query).items()}
            ok = url.path == '/callback' and secrets.compare_digest(q.get('state', ''), state)
            if ok:
                got.update(q)
            self.send_response(200 if ok else 404)
            self.send_header('Content-Type', 'text/plain; charset=utf-8')
            self.end_headers()
            self.wfile.write(b'You can close this page and go back to the terminal.' if ok else b'Not found')

        def log_message(self, *a):
            pass

    server = http.server.HTTPServer(('127.0.0.1', 8766), Handler)
    link = 'https://accounts.spotify.com/authorize?' + urllib.parse.urlencode({
        'client_id': client, 'response_type': 'code', 'redirect_uri': REDIRECT, 'scope': SCOPES, 'state': state,
        'code_challenge_method': 'S256', 'code_challenge': challenge})
    print('Sign in on the Spotify page that opens. If none does, open this link:\n\n' + link + '\n')
    webbrowser.open(link)
    while not got:
        server.handle_request()
    server.server_close()
    if 'code' not in got:
        raise SystemExit('Spotify did not connect: ' + got.get('error', 'no answer'))
    data = urllib.parse.urlencode({'grant_type': 'authorization_code', 'code': got['code'], 'redirect_uri': REDIRECT,
                                   'client_id': client, 'code_verifier': verifier}).encode()
    try:
        with urllib.request.urlopen('https://accounts.spotify.com/api/token', data, timeout=30) as r:
            token = json.load(r)['refresh_token']
    except urllib.error.HTTPError as e:
        raise SystemExit('Spotify refused the connection (error %d). Check the Client ID and redirect address.' % e.code)
    path = os.path.join(out, 'spotify-login.js')
    fd = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
    with os.fdopen(fd, 'w') as f:
        f.write('var SPOTIFY = ' + json.dumps({'clientId': client, 'refresh': token}) + ';\n')
    print('Connected.' + ('' if '--demo' in sys.argv else ' Now run build.py, then install.py.'))


if __name__ == '__main__':
    main()
