"""Ejecutar con python tests/interfaz.py [chromium|webkit] y Playwright >= 1.45."""
from pathlib import Path
from os import getenv
from shutil import which
from sys import argv
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright

RAIZ = Path(__file__).resolve().parents[1]
ORIGEN = "http://127.0.0.1/"


def recursos_locales(ruta):
    # Playwright sirve los archivos directamente, sin abrir puertos ni usar la red.
    url = ruta.request.url
    archivo = (RAIZ / urlsplit(url).path.lstrip("/")).resolve()
    if not url.startswith(ORIGEN) or ruta.request.resource_type == "media":
        ruta.fulfill(status=204)
    elif RAIZ in archivo.parents and archivo.is_file():
        ruta.fulfill(path=archivo)
    else:
        ruta.fulfill(status=404)


def probar_acceso(p, especial):
    n = p.evaluate("CONTENIDO.acceso.preguntas.length")
    assert p.locator("#preguntas input").count() == n
    assert p.evaluate("""CONTENIDO.acceso.preguntas.every((q, i) =>
        document.getElementById('preg' + i).labels[0].textContent.includes(q.etiqueta))""")
    assert p.locator(".pista:visible").count() == 0
    if especial:
        p.tap("#verPistas")
    else:
        p.fill("#preg0", "prueba-incorrecta")
        p.tap("#accesoBoton")
        assert p.evaluate("document.querySelector('#accesoError').textContent === CONTENIDO.acceso.error")
        assert p.locator(".pista:visible").count() == 0
        p.tap("#accesoBoton")
    assert p.locator(".pista:visible").count() == n
    assert p.evaluate("""CONTENIDO.acceso.preguntas.every((q, i) =>
        document.getElementById('pista' + i).textContent.includes(q.pista))""")

    p.tap("#modoInvitada")
    secciones = p.evaluate("CONTENIDO.secciones.length")
    menu = p.locator("#menu .chip")
    assert menu.count() == secciones + 1
    menu.last.tap()
    assert p.is_visible("#acceso") and not p.is_visible("#carta")
    assert p.evaluate("[...document.querySelectorAll('#preguntas input')].every(i => !i.value)")

    # Las respuestas y la clave nunca salen del navegador.
    p.evaluate("""() => {
        window.variante = s => "  " + String(s).toUpperCase().replace(/[AEIOU]/, "$&\u0301") + "  ";
        CONTENIDO.acceso.preguntas.forEach((q, i) => {
            document.getElementById("preg" + i).value = variante(q.respuesta);
        });
    }""")
    p.tap("#accesoBoton")
    assert p.is_visible("#carta") and menu.count() == secciones + 2
    assert p.is_visible("#aniversario") == especial
    assert p.is_visible("#botonMusica") == p.evaluate("Boolean(CONTENIDO.cancion)")
    assert p.evaluate("document.querySelector('#audio').paused")
    assert p.evaluate("""dia => {
        const inicio = Date.parse(CONTENIDO.fechaAniversario + 'T00:00:00Z');
        const dias = (Date.UTC(2028, 1, dia) - inicio) / 86400000;
        const contador = document.querySelector('#contador');
        if (!(dias >= 0)) return !contador.getClientRects().length;
        return contador.getClientRects().length > 0 && contador.textContent.includes(String(dias));
    }""", 28 if especial else 27)


def probar_carta(p):
    menu = p.locator("#menu .chip")
    for i in range(menu.count()):
        menu.nth(i).tap()
        assert p.locator("#menu .activo").count() == 1
        assert p.evaluate("""i => {
            const s = [...CONTENIDO.secciones, CONTENIDO.secreto, CONTENIDO.final][i];
            const texto = document.querySelector('#contenido').textContent;
            return texto.includes(s.titulo) && (s === CONTENIDO.secreto ||
                [...(s.parrafos || []), ...(s.lista || [])].every(t => texto.includes(t)));
        }""", i)
        if i == menu.count() - 2:
            assert p.is_visible("#claveSecreta")
            p.fill("#claveSecreta", "incorrecta")
            p.tap("#botonSecreto")
            assert p.evaluate("document.querySelector('#errorSecreto').textContent === CONTENIDO.secreto.error")
            p.eval_on_selector("#claveSecreta", "el => el.value = variante(CONTENIDO.secreto.clave)")
            p.press("#claveSecreta", "Enter")
            assert p.evaluate("""CONTENIDO.secreto.parrafos.every(t =>
                document.querySelector('#contenido').textContent.includes(t))""")
        assert p.evaluate("document.documentElement.scrollWidth <= innerWidth")
    p.eval_on_selector("#fondoCorazones", "el => el.replaceChildren()")
    p.tap("#botonFinal")
    reducido = p.evaluate("matchMedia('(prefers-reduced-motion: reduce)').matches")
    assert p.locator(".corazon-flotante").count() == (0 if reducido else 40)
    # El latido mantiene el corazón en movimiento durante toda la escena.
    p.tap("#corazonGrande", force=True)
    menu.nth(menu.count() - 2).tap()
    assert not p.is_visible("#claveSecreta")


def escenario(browser, hora, ancho, alto, reducir, boton):
    # En Tokio ya es 28 en ambos casos. Ciudad de México cambia a las 06 UTC.
    especial = hora == "06:01"
    p = browser.new_page(
        viewport={"width": ancho, "height": alto}, timezone_id="Asia/Tokyo",
        is_mobile=True, has_touch=True, reduced_motion="reduce" if reducir else "no-preference",
    )
    errores = []
    p.on("pageerror", lambda error: errores.append("JavaScript"))
    p.on("console", lambda m: errores.append("consola") if m.type == "error" else None)
    p.route("**/*", recursos_locales)
    p.clock.set_fixed_time(f"2028-02-28T{hora}:00Z")
    p.goto(ORIGEN + "index.html")
    p.evaluate("document.fonts.ready")
    assert p.is_visible("#intro") and not p.is_visible("#acceso")
    assert p.is_visible("body.aniversario") == especial
    assert p.evaluate("document.documentElement.scrollWidth <= innerWidth")
    p.tap(boton)
    p.wait_for_selector("#acceso", timeout=1000 if reducir else 6000)
    assert not p.is_visible("#intro")
    assert p.evaluate("document.documentElement.scrollWidth <= innerWidth")
    probar_acceso(p, especial)
    probar_carta(p)
    if reducir:
        assert p.evaluate("document.getAnimations().every(a => a.effect.getTiming().iterations !== Infinity)")
    assert not errores, errores
    p.close()
    print(f"OK {ancho}×{alto}, día {28 if especial else 27}, {boton}, movimiento reducido={reducir}")


def probar_transiciones(browser):
    p = browser.new_page(viewport={"width": 844, "height": 390}, has_touch=True)
    errores = []
    p.on("pageerror", lambda e: errores.append("JavaScript"))
    p.on("console", lambda m: errores.append("consola") if m.type == "error" else None)
    p.route("**/*", recursos_locales)
    # Simular el control opcional sin solicitar, sintetizar ni reproducir audio.
    p.route("**/app.js", lambda ruta: ruta.fulfill(content_type="text/javascript", body="""
        CONTENIDO.fechaAniversario = '2027-01-27';
        CONTENIDO.cancion = 'control-de-prueba';
        const audioPrueba = document.querySelector('#audio');
        Object.defineProperty(audioPrueba, 'paused', {value: true, writable: true});
        audioPrueba.play = async () => { audioPrueba.paused = false; };
        audioPrueba.pause = () => { audioPrueba.paused = true; };
    """ + (RAIZ / "app.js").read_text(encoding="utf-8")))
    p.clock.install(time="2028-02-28T05:59:00Z")
    p.goto(ORIGEN + "index.html")
    p.press("#abrirSobre", "Enter")
    assert p.is_visible("#intro.abriendo")
    p.tap("#omitirIntro")
    p.tap("#modoInvitada")
    assert not p.is_visible("#aniversario")
    p.clock.fast_forward(61000)
    assert p.is_visible("#carta") and p.is_visible("#aniversario")
    assert p.inner_text("#duracion") == "1 año, 1 mes y 1 día juntos"
    p.clock.fast_forward(86400000)
    assert not p.is_visible("body.aniversario") and not p.is_visible("#aniversario")
    assert p.evaluate("audioPrueba.paused")
    p.click("#botonMusica")
    assert not p.evaluate("audioPrueba.paused")
    p.click("#botonMusica")
    assert p.evaluate("audioPrueba.paused")
    assert not errores, errores
    p.close()
    print("OK 844×390, omisión durante la apertura, días 27 → 28 → 29 y controles simulados")


if __name__ == "__main__":
    with sync_playwright() as pw:
        motor = argv[1] if len(argv) > 1 else "chromium"
        navegador = pw[motor].launch(executable_path=which("chromium") if motor == "chromium" else getenv("WEBKIT_EXECUTABLE_PATH"))
        print(motor, navegador.version)
        escenario(navegador, "05:59", 320, 568, True, "#omitirIntro")
        escenario(navegador, "06:01", 390, 844, False, "#abrirSobre")
        escenario(navegador, "06:01", 820, 1180, True, "#abrirSobre")
        probar_transiciones(navegador)
        navegador.close()
