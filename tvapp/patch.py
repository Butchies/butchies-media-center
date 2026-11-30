"""Macht aus der offiziellen Jellyfin-App für Android TV (GPL-2.0) die „Butchies Media Center“-TV-App.
Aufruf im Quellordner von jellyfin-androidtv:  python3 <bmc>/tvapp/patch.py <bmc>/tvapp
Ändert nur: Paketname, App-Name, Signatur (gleicher Schlüssel wie bisher → Update über die alte App möglich),
Symbole/Banner/Logo. Die Wiedergabe-Technik (Erkennung von 4K, HDR, HEVC, Tonformaten) bleibt original."""
import pathlib, re, shutil, sys

SRC = pathlib.Path('.')
TV = pathlib.Path(sys.argv[1])
APP_ID = 'de.butchies.mediacenter.tv'


def sub(path, old, new, count=1):
    p = SRC / path
    s = p.read_text(encoding='utf-8')
    if old not in s:
        sys.exit('Stelle nicht gefunden in %s: %r' % (path, old[:60]))
    p.write_text(s.replace(old, new, count), encoding='utf-8')


g = 'app/build.gradle.kts'
sub(g, 'applicationId = namespace', 'applicationId = "%s"' % APP_ID)
sub(g, 'resValue("string", "app_id", namespace!!)', 'resValue("string", "app_id", "%s")' % APP_ID)
sub(g, 'resValue("string", "app_search_suggest_authority", "${namespace}.content")',
    'resValue("string", "app_search_suggest_authority", "%s.content")' % APP_ID)
sub(g, 'resValue("string", "app_search_suggest_intent_data", "content://${namespace}.content/intent")',
    'resValue("string", "app_search_suggest_intent_data", "content://%s.content/intent")' % APP_ID)
sub(g, '\tsigningConfigs {\n', '\tsigningConfigs {\n\t\tcreate("butchies") {\n\t\t\tstoreFile = rootProject.file("butchies/butchies.jks")\n'
       '\t\t\tstorePassword = "butchies-app"\n\t\t\tkeyAlias = "butchies"\n\t\t\tkeyPassword = "butchies-app"\n\t\t}\n')
sub(g, 'signingConfig = signingConfigs.findByName("release")', 'signingConfig = signingConfigs.getByName("butchies")')

sub('app/src/main/res/values/strings.xml', 'tools:ignore="UnusedResources">Jellyfin</string>',
    'tools:ignore="UnusedResources">Butchies Media Center</string>')

res = SRC / 'app/src/main/res'
for f in ('mipmap-anydpi-v26/app_icon.xml', 'drawable/app_logo.xml', 'drawable-v24/app_logo.xml', 'drawable/ic_jellyfin.xml'):
    (res / f).unlink()
for f in [x for x in (TV / 'res').rglob('*') if x.is_file()]:
    dst = res / f.relative_to(TV / 'res')
    dst.parent.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(f, dst)
print('Butchies-Anpassungen angewendet.')

# sichtbare Begrüßung/Suche mit Butchies-Namen (Deutsch + Englisch); technische Hinweise bleiben original
for path, pairs in (('app/src/main/res/values-de/strings.xml',
                     [('Willkommen bei Jellyfin!', 'Willkommen im Butchies Media Center!'),
                      ('>Jellyfin durchsuchen<', '>Butchies Media Center durchsuchen<')]),
                    ('app/src/main/res/values/strings.xml',
                     [('Welcome to Jellyfin!', 'Welcome to Butchies Media Center!'),
                      ('>Search Jellyfin<', '>Search Butchies Media Center<')])):
    p = SRC / path
    s = p.read_text(encoding='utf-8')
    for a, b in pairs:
        s = s.replace(a, b)
    p.write_text(s, encoding='utf-8')
print('Texte angepasst.')

# Server-Adresse ist schon eingetragen (Heimnetz-Adresse des NAS, keine Zugangsdaten): beim ersten Start verbindet sich die App von selbst.
# Klappt es nicht (z. B. unterwegs), bleibt das Feld offen und lässt sich ändern.
sub('app/src/main/java/org/jellyfin/androidtv/ui/startup/fragment/ServerAddFragment.kt',
    '\t\t\tbinding.address.requestFocus()\n',
    '\t\t\tbinding.address.setText("http://192.168.178.25:8097")\n\t\t\tbinding.address.requestFocus()\n\t\t\tsubmitAddress()\n')
print('Server-Adresse voreingestellt.')
