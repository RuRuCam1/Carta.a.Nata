"""Comprueba recursos locales e integridad del contenido, sin subirlo a ningún servicio."""
from pathlib import Path
from zipfile import ZipFile
import json
import sys
import re
import base64
from xml.etree import ElementTree

base = Path(__file__).resolve().parent
assets = base/'app/src/main/assets'
personal = (assets/'01.jpg').exists()
src = base / ('personal/historia.json' if personal else 'web/ejemplo.json')
story = json.loads(src.read_text(encoding='utf-8'))
assert len(story['relatos']) == 17 and len(story['recuerdos']) == 3
expected = {'index.html','lectura.json'}
reader=json.loads((assets/'lectura.json').read_text(encoding='utf-8'))
assert reader['relatos']==story['relatos'][:16] and len(reader['fechas'])==len(reader['titulos'])==16
assert all(reader[k]==story[k] for k in ('saludo','carta','firma'))
if personal:
    expected.update({'lago.png','bosque.png'})
    expected.update(f'{i:02}.jpg' for i in range(1,17))
assert {p.name for p in assets.iterdir()} == expected, 'Recursos inesperados en assets'
for path, editor in [(base/'Taller-Recuerdos.html', True), (base/'Estacion28-Album.html',False), (assets/'index.html',False)]:
    page = path.read_text(encoding='utf-8')
    assert 'const desktop=' + ('true;' if editor else 'false;') in page
    assert not re.search(r'@@[a-zA-Z_\-]+@@', page)
    raw = page.split('/*CARTA_INICIO*/const defaults=', 1)[1].split(';/*CARTA_FIN*/',1)[0]
    assert json.loads(raw)==story
    cards=json.loads(page.split('const fotosAlbum=',1)[1].split(';\nconst numero=',1)[0])
    assert len(cards)==17 and not cards[-1]['src']
    for i, card in enumerate(cards[:16],1):
        if personal:
            name=f'{i:02}.jpg'
            raw=(base/'personal/album'/name).read_bytes()
            assert (assets/name).read_bytes()==raw
            uri='data:image/jpeg;base64,'+base64.b64encode(raw).decode()
            assert card['src']==(name if path.parent==assets else uri)
        else:
            assert card['src'].startswith('data:image/svg+xml;base64,')
            ElementTree.fromstring(base64.b64decode(card['src'].split(',')[1]))
    print('Verificado',path.name)
project=base/'apple/Estacion28.xcodeproj'
pbx=(project/'project.pbxproj').read_text(encoding='utf-8')
ids=re.findall(r'\b[A-Fa-f0-9]{24}\b',pbx)
defs=re.findall(r'\b([A-Fa-f0-9]{24})\s*=\s*\{',pbx)
assert set(ids)==set(defs) and len(defs)==len(set(defs))
scheme=ElementTree.parse(project/'xcshareddata/xcschemes/Estacion28.xcscheme')
assert all(node.attrib['BlueprintIdentifier'] in defs for node in scheme.iter('BuildableReference'))
for src in ['Estacion28App.swift','../Estacion28-Album.html','Assets.xcassets']:
    assert src in pbx and (base/'apple'/src).exists()
png=(base/'apple/Assets.xcassets/AppIcon.appiconset/Icon.png').read_bytes()
assert png[16:24]==bytes.fromhex('0000040000000400') and png[25]==2
print('Referencias e icono de Xcode verificados. Compilar en macOS para probar iOS.')
if len(sys.argv)>1:
    with ZipFile(sys.argv[1]) as apk:
        assert apk.testzip() is None
        files={k[7:] for k in apk.namelist() if k.startswith('assets/') and not k.endswith('/')}
        assert expected==files
        for name in files:
            assert (assets/name).read_bytes()==apk.read('assets/'+name)
        assert 'classes.dex' in apk.namelist()
        print('Verificado el contenido del APK.')
