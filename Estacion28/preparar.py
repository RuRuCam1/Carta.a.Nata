"""Genera la demo sin conexión o una edición personal desde una carpeta local."""
import argparse
from base64 import b64encode
import json
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parent
WEB = ROOT / 'web'
PERSONAL = ROOT / 'personal'
ASSETS = ROOT / 'app/src/main/assets'


def read(f):
    return f.read_text(encoding='utf-8')


def uri(mime, raw):
    return 'data:' + mime + ';base64,' + b64encode(raw).decode('ascii')


def js(value):
    return json.dumps(value, ensure_ascii=False).replace('<',r'\u003c')


def landscape(i):
    """Postales vectoriales de demostración. No necesitan acceso a la red."""
    hue = (196 + i*23) % 360
    y = 235 + (i%4)*15
    label = f'<text x="400" y="450" text-anchor="middle" font-family="serif" font-size="42" fill="#ffeac5">Nº {i:02}</text>' if i>0 else ''
    svg = f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 520" width="800" height="520">
    <defs><linearGradient id="a" x2="0" y2="1">
    <stop stop-color="#191c46"/><stop offset=".42" stop-color="hsl({hue},39%,47%)"/>
    <stop offset=".64" stop-color="#ffb696"/><stop offset="1" stop-color="#2b2552"/></linearGradient></defs>
    <path fill="url(#a)" d="M0 0H800V520H0Z"/>
    <circle cx="{610-i*23}" cy="{y-38}" r="42" fill="#ffedbc"/>
    <path fill="#534568" d="M0 300L145 {y-35}L291 300L502 {y-50}L710 280L800 234V360H0Z"/>
    <path fill="#272847" d="M0 205L165 290L300 332L501 312L800 229V353H0Z"/>
    <path fill="#9f5466" d="M345 313L384 284L423 313V346H345Z"/>
    <path fill="#ffd8a0" d="M355 318H370V335H355Z M380 316H392V346H380Z M399 318H414V335H399Z"/>
    <path fill="#252342" d="M339 311L384 277L430 311L425 317L384 289L343 316Z"/>
    <path d="M0 354H800M351 366H422M331 377H438M357 388H417" stroke="#ffccae" stroke-width="3" opacity=".45"/>
    {label}</svg>"""
    return uri('image/svg+xml', svg.encode())


def generate(private=False):
    folder = PERSONAL if private else WEB
    labels = json.loads(read(folder / 'rotulos.json'))
    data = json.loads(read(folder/'historia.json' if private else WEB/'ejemplo.json'))
    if len(data['relatos']) != 17 or len(data['recuerdos']) != 3:
        raise ValueError('Se esperan 17 espacios para dedicatorias y tres recuerdos.')
    def label(match):
        value = labels[match.group(1)]
        if re.search(r"""[<>&'"$\x60\\\n\r]""", value):
            raise ValueError('Carácter especial en el rótulo ' + match.group(1))
        return value
    html = read(WEB / 'base.html')
    for key, file in [('app','viaje.js'),('albumstyle','album.css'),('albumjs','album.js'),('train','tren.js')]:
        html = html.replace('@@'+key+'@@', read(WEB / file))
    html = re.sub(r'@@etiqueta_(\w+)@@', label, html)
    for name in ['cormorant-garamond','caveat','nunito-sans']:
        html = html.replace('@@'+name+'@@',b64encode((WEB/(name+'.woff2')).read_bytes()).decode())
    licenses = '\n'.join(read(p) for p in sorted(WEB.glob('OFL*.txt')))
    html = html.replace('</html>', '<!--\n'+licenses.replace('--','- -')+'\n--></html>')
    if not private:
        html = html.replace("'km'", "'kmDemo'")
    resources = {}
    if private:
        prompts = json.loads(read(folder/'preguntas.json'))
        photos = [row.split('|') for row in read(folder/'fotos.txt').splitlines()]
        if len(prompts)!=17 or len(photos)!=16:
            raise ValueError('Se necesitan 16 fotos y 17 preguntas.')
    else:
        prompts = ['¿Qué pasó antes de tomar esta foto?']*16 + ['¿A quién pertenece este boleto?']
        photos = [['',f'Postal {i:02}','','Paisaje de muestra'] for i in range(1,17)]
    cards = []
    for i, (_,day,time,caption) in enumerate(photos,1):
        if private:
            name = f'{i:02}.jpg'
            resources[name] = (folder/'album'/name).read_bytes()
            thumb = uri('image/jpeg', (folder/'mini'/name).read_bytes())
        else:
            name = thumb = landscape(i)
        cards.append(dict(src=name,thumb=thumb,caption=caption,day=day,time=time,prompt=prompts[i-1]))
    cards.append(dict(src='',thumb='',caption=labels['extra'],day='',time='',prompt=prompts[-1]))
    reader = {key:data[key] for key in ('saludo','carta','firma')}
    reader['relatos'] = data['relatos'][:16]
    reader['fechas'] = [c['day'] or c['caption'] for c in cards[:16]]
    reader['titulos'] = [c['caption'] for c in cards[:16]]
    reader['subtitle'] = labels['caratula']
    resources['lectura.json'] = js(reader).encode('utf-8')
    android = html.replace("img-src data:","img-src 'self' data:")
    for i,stem in enumerate(('lago','bosque')):
        placeholder = 'data:image/png;base64,@@'+stem+'@@'
        if private:
            name = stem+'.png'
            resources[name] = (folder/name).read_bytes()
            image = uri('image/png', resources[name])
            android = android.replace(placeholder,name)
        else:
            image = landscape(-i)
            android = android.replace(placeholder,image)
        html = html.replace(placeholder,image)
    def render(source, editor):
        return source.replace('@@desktop@@','true' if editor else 'false').replace('@@album@@',js(cards)).replace('@@story@@',js(data))
    resources['index.html'] = render(android,False).encode('utf-8')
    if private:
        for card in cards[:-1]:
            card['src'] = uri('image/jpeg',resources[card['src']])
    ASSETS.mkdir(parents=True,exist_ok=True)
    # Estos 18 nombres pertenecen exclusivamente al generador.
    for name in ['lago.png','bosque.png'] + [f'{i:02}.jpg' for i in range(1,17)]:
        if name not in resources:
            (ASSETS/name).unlink(missing_ok=True)
    for name,raw in resources.items():
        (ASSETS/name).write_bytes(raw)
    for name,editor in [('Estacion28-Album.html',False),('Taller-Recuerdos.html',True)]:
        (ROOT/name).write_text(render(html,editor),encoding='utf-8')
    print('Edición personal' if private else 'Ejemplo sin fotos personales', '· HTML y recursos Android preparados.')


if __name__=='__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--personal',action='store_true',help='Usar el respaldo local de personal/')
    generate(parser.parse_args().personal)
