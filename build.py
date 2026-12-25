#!/usr/bin/env python3
"""Packs app/ and service/ into Drift.ipk, the package an LG TV installs. Python 3 only.

    python3 build.py

Change app/config.js (apps, weather), then run this and install.py again.
The packing code is from Free My TV (MIT, github.com/simbasjungles/free-my-tv).
"""
import hashlib
import io
import json
import os
import tarfile
import time
import urllib.request

ROOT = os.path.dirname(os.path.abspath(__file__))
IPK = os.path.join(ROOT, 'Drift.ipk')


def tar_gz(entries):
    """A .tar.gz from [(name, bytes or None for a directory)], owned by root, as ares-package makes them."""
    buf = io.BytesIO()
    now = int(time.time())
    with tarfile.open(fileobj=buf, mode='w:gz', format=tarfile.PAX_FORMAT) as tar:
        for name, data in entries:
            info = tarfile.TarInfo(name)
            info.mtime = now
            info.uid = info.gid = 0
            if data is None:
                info.type = tarfile.DIRTYPE
                info.mode = 0o755
                tar.addfile(info)
            else:
                info.size = len(data)
                info.mode = 0o644
                tar.addfile(info, io.BytesIO(data))
    return buf.getvalue()


def ar(members):
    out = io.BytesIO()
    out.write(b'!<arch>\n')
    now = int(time.time())
    for name, data in members:
        out.write(('%-16s%-12d%-6d%-6d%-8s%-10d`\n' % (name, now, 0, 0, '100644', len(data))).encode('ascii'))
        out.write(data)
        if len(data) % 2:
            out.write(b'\n')
    return out.getvalue()


def read(path):
    with open(path, 'rb') as f:
        return f.read()


def videos():
    """The two long scene files are too big for git: they come from this project's release, once, and are checked."""
    with open(os.path.join(ROOT, 'videos.json'), encoding='utf-8') as f:
        wanted = json.load(f)
    for name, sha in wanted['sha256'].items():
        path = os.path.join(ROOT, 'app', 'media', name)
        if os.path.exists(path):
            continue
        print('Downloading ' + name + ' ...')
        digest, part = hashlib.sha256(), path + '.part'
        with urllib.request.urlopen(wanted['from'] + name, timeout=60) as r, open(part, 'wb') as out:
            for chunk in iter(lambda: r.read(1 << 20), b''):
                digest.update(chunk)
                out.write(chunk)
        if digest.hexdigest() != sha:
            os.remove(part)
            raise SystemExit(name + ' did not arrive intact. Try again.')
        os.replace(part, path)
    return wanted['sha256']      # an older version's videos may still be in the folder: leave them out


def build():
    wanted = videos()
    info = json.loads(read(os.path.join(ROOT, 'appinfo.json')))
    app_id, version, service_id = info['id'], info['version'], info['id'] + '.service'
    files = {name: read(os.path.join(ROOT, name)) for name in ('appinfo.json', 'icon.png', 'largeIcon.png', 'splash.png')}
    for folder, _, names in os.walk(os.path.join(ROOT, 'app')):
        for name in names:
            if not name.startswith('.') and not name.endswith('.part') and (not name.endswith('.mp4') or name in wanted):
                path = os.path.join(folder, name)
                files[os.path.relpath(path, os.path.join(ROOT, 'app')).replace(os.sep, '/')] = read(path)
    dumps = lambda x: json.dumps(x, indent=2).encode('utf-8')
    service = {'service.js': read(os.path.join(ROOT, 'service', 'service.js')),
               'package.json': dumps({'name': service_id, 'version': version, 'main': 'service.js'}),
               'services.json': dumps({'id': service_id, 'description': 'Drift',
                                       'services': [{'name': service_id, 'description': 'Drift'}]})}
    package = dumps({'id': app_id, 'version': version, 'app': app_id, 'services': [service_id]})
    base, sbase = 'usr/palm/applications/' + app_id, 'usr/palm/services/' + service_id
    entries = [('usr', None), ('usr/palm', None), ('usr/palm/applications', None), (base, None)]
    seen = set()
    for path in sorted(files):
        parent = os.path.dirname(path)
        if parent and parent not in seen:
            seen.add(parent)
            entries.append((base + '/' + parent, None))
        entries.append((base + '/' + path, files[path]))
    entries += [('usr/palm/services', None), (sbase, None)] + [(sbase + '/' + n, service[n]) for n in sorted(service)]
    entries += [('usr/palm/packages', None), ('usr/palm/packages/' + app_id, None),
                ('usr/palm/packages/' + app_id + '/packageinfo.json', package)]
    size = sum(len(d) for _, d in entries if d)
    control = ('Package: %s\nVersion: %s\nSection: misc\nPriority: optional\nArchitecture: all\nInstalled-Size: %d\n'
               'Maintainer: Drift\nDescription: A calm HDR home screen.\n'
               'webOS-Package-Format-Version: 2\nwebOS-Packager-Version: 1.0.0\n' % (app_id, version, size))
    with open(IPK, 'wb') as f:
        f.write(ar([('debian-binary', b'2.0\n'), ('control.tar.gz', tar_gz([('control', control.encode())])),
                    ('data.tar.gz', tar_gz(entries))]))
    print('Built Drift.ipk (%s %s, %.0f MB)' % (app_id, version, os.path.getsize(IPK) / 1e6))


if __name__ == '__main__':
    build()
