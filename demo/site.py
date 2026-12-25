#!/usr/bin/env python3
"""Makes site/, the web version of the demo: the real app, with one small video that any browser can play.

    python3 demo/site.py            # downloads the video from the releases page
    python3 demo/site.py web.mp4    # uses this one
"""
import os
import shutil
import sys
import urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT, SITE = os.path.dirname(HERE), os.path.join(os.path.dirname(HERE), 'site')
VIDEO = 'https://github.com/hossam-zaki/drift/releases/download/scenes-2/web.mp4'

shutil.rmtree(SITE, ignore_errors=True)
# Never anyone's own city or Spotify key, even when this is run on a computer that has them.
shutil.copytree(os.path.join(ROOT, 'app'), os.path.join(SITE, 'tv'),
                ignore=shutil.ignore_patterns('*.mp4', '*.part', '.*', 'my-settings.js', 'spotify-login.js'))
for name in ('my-settings.js', 'spotify-login.js'):
    with open(os.path.join(SITE, 'tv', name), 'w') as f:
        f.write('// Nothing here in the demo\n')
shutil.copy(os.path.join(HERE, 'index.html'), SITE)
shutil.copy(os.path.join(ROOT, 'docs', 'home.jpg'), SITE)
scenes = os.path.join(SITE, 'tv', 'scenes.js')
with open(scenes, encoding='utf-8') as f:
    text = f.read()
with open(scenes, 'w', encoding='utf-8') as f:
    f.write(text.replace('media/scenes.mp4', 'media/web.mp4'))
video = os.path.join(SITE, 'tv', 'media', 'web.mp4')
if len(sys.argv) > 1:
    shutil.copy(sys.argv[1], video)
else:
    urllib.request.urlretrieve(VIDEO, video)
print('Made site/')
