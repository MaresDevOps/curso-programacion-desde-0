#!/usr/bin/env python3
"""Genera presentacion-parte-2.html y presentacion-parte-2.pptx (16 diapositivas, 16:9)."""
import html
from pathlib import Path
from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN
from pptx.enum.shapes import MSO_SHAPE

OUT_DIR = Path(__file__).resolve().parent

SLIDES = [
    {
        "tag": "Curso de Programación · Parte 2",
        "color": "accent",
        "cover": True,
        "title": "De la Lógica al Desarrollo Real",
        "subtitle": "Estructuras de datos, Python desde 0, Programación Orientada a Objetos y Desarrollo Web con Git y GitHub.",
        "pills": ["01 Estructuras & Algoritmos", "02 Python desde 0", "03 POO", "04 Web + Git/GitHub"],
        "notes": "Bienvenida a la Parte 2 del curso. Aquí damos el salto de algoritmos y pseudocódigo a herramientas reales de la industria.",
    },
    {
        "tag": "Mapa del Curso · Parte 2",
        "color": "purple",
        "title": "4 bloques para convertirte en desarrollador",
        "subtitle": "Cada bloque construye sobre lo que ya dominas: variables, condicionales, ciclos y funciones.",
        "cards": [
            ("01 · Estructuras y Algoritmos", "Arreglos, cadenas, matrices 2D, búsqueda, ordenamiento y recursividad.", "accent"),
            ("02 · Python desde 0", "Traduce tu pseudocódigo a Python real con listas, diccionarios y funciones.", "green"),
            ("03 · Orientación a Objetos", "Modela sistemas reales con clases, objetos, herencia y polimorfismo.", "amber"),
            ("04 · Web + Git y GitHub", "Crea páginas interactivas con HTML/CSS/JS y publícalas en GitHub Pages.", "pink"),
        ],
        "notes": "Explica cómo los 4 bloques se conectan y al final todos arman un proyecto integrador.",
    },
    {
        "tag": "Bloque 1 · Estructuras de Datos",
        "color": "accent",
        "title": "Arreglos y Listas: múltiples valores en orden",
        "subtitle": "En lugar de crear 30 variables (nota1, nota2...), guardamos toda la colección bajo un solo nombre.",
        "code": (
            "// Índices siempre empiezan en 0\n"
            "notas <- [85, 92, 78, 100, 88]\n\n"
            "ESCRIBIR notas[0]   // 85 (primer elemento)\n"
            "ESCRIBIR notas[4]   // 88 (último elemento)\n\n"
            "suma <- 0\n"
            "PARA i <- 0 HASTA 4 HACER\n"
            "  suma <- suma + notas[i]\n"
            "FINPARA\n"
            "ESCRIBIR \"Promedio: \", suma / 5"
        ),
        "bullets": [
            "Acceso instantáneo por posición (índice 0, 1, 2...).",
            "Recorrido natural con ciclos PARA o MIENTRAS.",
            "Operaciones clave: agregar, eliminar, buscar y medir longitud.",
            "Cuidado común: acceder a un índice fuera de rango provoca error.",
        ],
        "notes": "Dibuja en el pizarrón las casillas [0][1][2][3][4] para reforzar que el primer índice es 0.",
    },
    {
        "tag": "Bloque 1 · Estructuras de Datos",
        "color": "accent",
        "title": "Cadenas de Texto (Strings)",
        "subtitle": "Una cadena es una secuencia de caracteres que podemos medir, transformar y analizar.",
        "code": (
            "nombre <- \"Ximena Mares\"\n\n"
            "longitud(nombre)       // 12 caracteres\n"
            "mayusculas(nombre)     // \"XIMENA MARES\"\n"
            "minusculas(nombre)     // \"ximena mares\"\n"
            "contiene(nombre, \"Mares\") // VERDADERO\n"
            "subcadena(nombre, 0, 6)   // \"Ximena\""
        ),
        "bullets": [
            "Concatenación: unir textos con + o plantillas.",
            "Limpieza: quitar espacios sobrantes (trim / strip) antes de validar.",
            "Comparación: normalizar a minúsculas evita errores al validar correos.",
            "Casos de uso: contraseñas, buscadores, formularios y reportes.",
        ],
        "notes": "Muestra cómo validar un correo electrónico o contar vocales recorriendo carácter por carácter.",
    },
    {
        "tag": "Bloque 1 · Estructuras de Datos",
        "color": "accent",
        "title": "Matrices (Tablas 2D): filas y columnas",
        "subtitle": "Una matriz es una lista de listas. Se accede con dos índices: matriz[fila][columna].",
        "code": (
            "// Calificaciones: 2 alumnos x 3 materias\n"
            "tabla <- [\n"
            "  [90, 85, 95],   // Fila 0: Emiliano\n"
            "  [88, 94, 91]    // Fila 1: Ximena\n"
            "]\n\n"
            "ESCRIBIR tabla[1][2]  // 91\n\n"
            "PARA f <- 0 HASTA 1 HACER\n"
            "  PARA c <- 0 HASTA 2 HACER\n"
            "    ESCRIBIR tabla[f][c]\n"
            "  FINPARA\n"
            "FINPARA"
        ),
        "bullets": [
            "Ciclo externo recorre filas; ciclo interno recorre columnas.",
            "Base de hojas de cálculo, tableros de juegos (ajedrez, gato) e imágenes.",
            "Cada píxel de una foto es una celda (fila, columna) con color RGB.",
        ],
        "notes": "Relaciona las matrices con Excel o un tablero de gato (3x3).",
    },
    {
        "tag": "Bloque 1 · Algoritmos Clásicos",
        "color": "accent",
        "title": "Búsqueda y Ordenamiento",
        "subtitle": "Cómo encuentran datos millones de registros en milisegundos las aplicaciones reales.",
        "cards": [
            ("Búsqueda Lineal · O(n)", "Revisa uno por uno desde el inicio. Funciona en cualquier lista, pero es lenta en listas enormes.", "accent"),
            ("Búsqueda Binaria · O(log n)", "Divide una lista ORDENADA a la mitad cada paso. En 1,000,000 de datos tarda máximo 20 pasos.", "green"),
            ("Ordenamiento Burbuja", "Compara pares vecinos e intercambia si están al revés hasta que toda la lista queda ordenada.", "amber"),
            ("Ordenamiento Profesional", "Los lenguajes modernos usan Timsort / Quicksort (.sort()) con eficiencia O(n log n).", "purple"),
        ],
        "notes": "Haz la dinámica de buscar una palabra en un diccionario abriendo siempre a la mitad (búsqueda binaria).",
    },
    {
        "tag": "Bloque 1 · Algoritmos Clásicos",
        "color": "accent",
        "title": "Recursividad: funciones que se llaman a sí mismas",
        "subtitle": "Resolver un problema grande dividiéndolo en una versión más pequeña del mismo problema.",
        "code": (
            "FUNCION factorial(n)\n"
            "  SI n <= 1 ENTONCES\n"
            "    RETORNAR 1            // Caso base (detiene el ciclo)\n"
            "  FIN_SI\n"
            "  RETORNAR n * factorial(n - 1)  // Paso recursivo\n"
            "FIN_FUNCION\n\n"
            "// factorial(4) = 4 * 3 * 2 * 1 = 24"
        ),
        "bullets": [
            "Regla #1: SIEMPRE debe existir un Caso Base que detenga las llamadas.",
            "Regla #2: Cada llamada recursiva debe acercarse al caso base.",
            "Sin caso base ocurre desbordamiento de pila (Stack Overflow).",
            "Ideal para carpetas/archivos, árboles genealógicos, laberintos y fractales.",
        ],
        "notes": "Explica la analogía de las muñecas rusas (matrioshkas) o espejos enfrentados.",
    },
    {
        "tag": "Bloque 2 · Python desde 0",
        "color": "green",
        "title": "De Pseudocódigo a Python en 1 minuto",
        "subtitle": "Si ya entiendes pseudocódigo, ya sabes el 80% de Python: su sintaxis es casi español en inglés.",
        "code": (
            "# Pseudocódigo                 |  Python real\n"
            "# ---------------------------- | -------------------------------\n"
            "# LEER nombre                  |  nombre = input('Tu nombre: ')\n"
            "# LEER edad                    |  edad = int(input('Edad: '))\n"
            "# SI edad >= 18 ENTONCES       |  if edad >= 18:\n"
            "#   ESCRIBIR 'Mayor'           |      print(f'Hola {nombre}, mayor')\n"
            "# SINO                         |  else:\n"
            "#   ESCRIBIR 'Menor'           |      print(f'Hola {nombre}, menor')\n"
            "# FINSI                        |  # La indentación cierra el bloque"
        ),
        "bullets": [
            "Python usa indentación (4 espacios) en lugar de llaves o FINSI.",
            "input() siempre devuelve texto; usa int() o float() para números.",
            "print(f\"...\") permite insertar variables directo dentro del texto.",
        ],
        "notes": "Ejecuta este ejemplo en vivo para que vean lo natural que es el salto desde CodeZero.",
    },
    {
        "tag": "Bloque 2 · Python desde 0",
        "color": "green",
        "title": "Listas y Diccionarios en Python",
        "subtitle": "Las dos estructuras más usadas en Python para datos, APIs y ciencia de datos.",
        "code": (
            "# Lista (ordenada por índice)\n"
            "alumnos = ['Emiliano', 'Ximena']\n"
            "alumnos.append('Mateo')\n\n"
            "# Diccionario (clave -> valor)\n"
            "perfil = {\n"
            "    'nombre': 'Ximena',\n"
            "    'xp': 240,\n"
            "    'activo': True\n"
            "}\n"
            "print(perfil['nombre'], 'tiene', perfil['xp'], 'XP')"
        ),
        "bullets": [
            "Listas [...]: ideales para colecciones ordenadas y recorridos con for.",
            "Diccionarios {...}: ideales para representar entidades (usuario, producto, JSON).",
            "Métodos útiles: .append(), .pop(), .get(), len(), sum(), sorted().",
        ],
        "notes": "Conecta los diccionarios de Python con el formato JSON que usan todas las APIs web.",
    },
    {
        "tag": "Bloque 2 · Python desde 0",
        "color": "green",
        "title": "Funciones, Módulos y Manejo de Errores",
        "subtitle": "Escribe código limpio, reutilizable y resistente a entradas inesperadas.",
        "code": (
            "import math\n\n"
            "def area_circulo(radio: float) -> float:\n"
            "    return math.pi * (radio ** 2)\n\n"
            "try:\n"
            "    r = float(input('Radio: '))\n"
            "    print(f'Área: {area_circulo(r):.2f}')\n"
            "except ValueError:\n"
            "    print('Por favor ingresa un número válido.')"
        ),
        "bullets": [
            "def + return encapsula lógica reutilizable en funciones pequeñas.",
            "import reutiliza librerías estándar (math, random, datetime, json).",
            "try / except evita que el programa se cierre por errores del usuario.",
            "Leer el traceback (última línea del error) te dice el tipo y línea exacta.",
        ],
        "notes": "Enseña a no temer a los mensajes de error: son pistas que indican la línea exacta a corregir.",
    },
    {
        "tag": "Bloque 3 · Orientación a Objetos (POO)",
        "color": "amber",
        "title": "Clases y Objetos: modelando el mundo real",
        "subtitle": "Una Clase es el plano o molde; un Objeto es cada instancia creada con sus propios datos.",
        "code": (
            "class Estudiante:\n"
            "    def __init__(self, nombre, xp=0):\n"
            "        self.nombre = nombre      # Atributo\n"
            "        self.xp = xp              # Atributo\n\n"
            "    def completar_reto(self, puntos):   # Método\n"
            "        self.xp += puntos\n"
            "        print(f'{self.nombre} ahora tiene {self.xp} XP')\n\n"
            "e1 = Estudiante('Emiliano', 70)\n"
            "e2 = Estudiante('Ximena', 120)\n"
            "e2.completar_reto(50)  # Ximena ahora tiene 170 XP"
        ),
        "bullets": [
            "Atributos: qué TIENE el objeto (nombre, correo, xp).",
            "Métodos: qué SABE HACER el objeto (completar_reto, enviar_tarea).",
            "__init__ es el constructor que inicializa cada nuevo objeto.",
        ],
        "notes": "Usa la analogía de un molde de galletas (clase) y las galletas horneadas (objetos).",
    },
    {
        "tag": "Bloque 3 · Orientación a Objetos (POO)",
        "color": "amber",
        "title": "Los 4 Pilares de la POO",
        "subtitle": "Principios que permiten construir software grande sin que se vuelva un caos.",
        "cards": [
            ("1. Abstracción", "Mostrar solo lo esencial y ocultar la complejidad interna (como usar un volante sin ver el motor).", "accent"),
            ("2. Encapsulamiento", "Proteger los datos internos del objeto y modificarlos solo mediante métodos seguros.", "green"),
            ("3. Herencia", "Una clase hija reutiliza y extiende una clase padre: class Profesor(Usuario).", "amber"),
            ("4. Polimorfismo", "Objetos distintos responden al mismo método a su manera: perro.hablar() vs gato.hablar().", "pink"),
        ],
        "notes": "Conecta Herencia con CodeZero: Usuario -> Estudiante y Profesor comparten nombre y correo.",
    },
    {
        "tag": "Bloque 4 · Desarrollo Web",
        "color": "pink",
        "title": "El Trío de la Web: HTML, CSS y JavaScript",
        "subtitle": "Todo sitio y aplicación web moderna se construye combinando estas tres tecnologías.",
        "cards": [
            ("HTML · Estructura", "El esqueleto de la página: títulos <h1>, párrafos <p>, botones <button>, formularios e imágenes.", "amber"),
            ("CSS · Diseño Visual", "La presentación: colores, tipografías, espacios, Flexbox/Grid, modo oscuro y diseño adaptable.", "accent"),
            ("JavaScript · Lógica", "El cerebro en el navegador: responde a clics, valida datos, actualiza el DOM y llama APIs.", "green"),
            ("Base de Datos / API", "Guarda la información en la nube (como Supabase/PostgreSQL) para compartirla entre usuarios.", "purple"),
        ],
        "notes": "Usa la analogía de una casa: HTML son los muros, CSS la pintura/muebles y JS la electricidad.",
    },
    {
        "tag": "Bloque 4 · Desarrollo Web",
        "color": "pink",
        "title": "Tu Primera App Interactiva en el Navegador",
        "subtitle": "Con menos de 15 líneas conectas un botón HTML con lógica real en JavaScript.",
        "code": (
            "<!-- index.html -->\n"
            "<h2 id=\"contador\">Clics: 0</h2>\n"
            "<button id=\"btn\">Sumar +1</button>\n\n"
            "<script>\n"
            "  let total = 0;\n"
            "  const btn = document.getElementById('btn');\n"
            "  const txt = document.getElementById('contador');\n"
            "  btn.addEventListener('click', () => {\n"
            "    total++;\n"
            "    txt.textContent = `Clics: ${total}`;\n"
            "  });\n"
            "</script>"
        ),
        "bullets": [
            "DOM (Document Object Model): permite a JS leer y cambiar cualquier elemento HTML.",
            "Eventos: click, input, submit y keydown hacen viva la interfaz.",
            "Puedes abrir cualquier archivo .html directo en Chrome o publicarlo gratis.",
        ],
        "notes": "Menciona que CodeZero mismo está hecho exactamente con HTML, CSS, JavaScript y Supabase.",
    },
    {
        "tag": "Bloque 4 · Git y GitHub",
        "color": "pink",
        "title": "Git y GitHub en 5 Comandos Esenciales",
        "subtitle": "Controla versiones de tu código, colabora en equipo y publica tu portafolio en internet.",
        "code": (
            "git init                        # 1. Crea repositorio local\n"
            "git status                      # 2. Revisa archivos modificados\n"
            "git add .                       # 3. Prepara cambios para guardar\n"
            "git commit -m \"Primera versión\" # 4. Guarda punto en el historial\n"
            "git push origin main            # 5. Sube tu código a GitHub"
        ),
        "bullets": [
            "Git = máquina del tiempo local para nunca perder avances.",
            "GitHub = nube para compartir código, trabajar en ramas y Pull Requests.",
            "GitHub Pages = hosting gratuito HTTPS directo desde tu repositorio.",
        ],
        "notes": "Muestra el repositorio real del curso (curso-programacion-desde-0) como ejemplo vivo.",
    },
    {
        "tag": "Cierre y Proyecto Integrador",
        "color": "green",
        "title": "Elige tu Proyecto Final y Sigue Practicando",
        "subtitle": "La mejor forma de consolidar lo aprendido es construir algo real y publicarlo en tu GitHub.",
        "cards": [
            ("Reto A · Gestor de Tareas en Python", "Usa listas, diccionarios, funciones y POO para agregar, completar y guardar pendientes.", "green"),
            ("Reto B · Mini Trivia Web", "HTML + CSS + JS con puntaje, temporizador y despliegue gratis en GitHub Pages.", "pink"),
            ("Reto C · Sistema Escolar con POO", "Clases Estudiante, Materia y Grupo con cálculo de promedios y reportes.", "amber"),
            ("Practica hoy en CodeZero", "Resuelve retos, diseña diagramas y evalúa tus algoritmos propios en Laboratorio Libre.", "accent"),
        ],
        "notes": "Cierra motivando al grupo a elegir uno de los 3 retos y subir su avance a GitHub.",
    },
]

# ---------- 1. HTML GENERATOR ----------
COLOR_HEX = {
    "accent": "#38bdf8",
    "purple": "#a5b4fc",
    "green": "#34d399",
    "amber": "#fbbf24",
    "pink": "#f472b6",
}


def build_html():
    total = len(SLIDES)
    slides_html = []
    for i, s in enumerate(SLIDES, 1):
        pill_cls = "" if s["color"] == "accent" else f" {s['color']}"
        if s.get("cover"):
            pills_html = "".join(f'<span class="cover-chip">{html.escape(p)}</span>' for p in s["pills"])
            body = f"""
            <div class="cover-body">
              <h1>{html.escape(s['title'])}</h1>
              <p class="subtitle">{html.escape(s['subtitle'])}</p>
              <div class="cover-chips">{pills_html}</div>
            </div>
            """
        elif "cards" in s:
            cards_html = "".join(
                f"""<div class="card card-{c[2]}">
                      <h3 style="color:{COLOR_HEX[c[2]]}">{html.escape(c[0])}</h3>
                      <p>{html.escape(c[1])}</p>
                    </div>"""
                for c in s["cards"]
            )
            body = f"""
            <div>
              <h2>{html.escape(s['title'])}</h2>
              <p class="subtitle">{html.escape(s['subtitle'])}</p>
            </div>
            <div class="grid-2">{cards_html}</div>
            """
        else:
            bullets_html = "".join(f"<li>{html.escape(b)}</li>" for b in s["bullets"])
            body = f"""
            <div>
              <h2>{html.escape(s['title'])}</h2>
              <p class="subtitle">{html.escape(s['subtitle'])}</p>
            </div>
            <div class="split">
              <pre class="code-box"><code>{html.escape(s['code'])}</code></pre>
              <div class="card">
                <h3 style="color:{COLOR_HEX[s['color']]}">Puntos clave</h3>
                <ul class="bullet-list">{bullets_html}</ul>
              </div>
            </div>
            """

        slides_html.append(
            f"""
            <section class="slide{' active' if i == 1 else ''}" data-index="{i - 1}" data-notes="{html.escape(s['notes'])}">
              <div class="slide-top">
                <span class="pill{pill_cls}">{html.escape(s['tag'])}</span>
                <span class="slide-num">{i:02d} / {total:02d}</span>
              </div>
              <div class="slide-main">{body}</div>
              <div class="slide-foot">
                <span>CodeZero · Programación Parte 2</span>
                <span>De la Lógica al Desarrollo Real</span>
              </div>
            </section>
            """
        )

    doc = f"""<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Programación Parte 2 — De la Lógica al Desarrollo Real</title>
<style>
  :root {{
    --bg: #0b1020; --surface: #121933; --border: rgba(148,163,184,0.2);
    --text: #f1f5f9; --muted: #94a3b8;
    --accent: #38bdf8; --purple: #a5b4fc; --green: #34d399; --amber: #fbbf24; --pink: #f472b6;
    --font-sans: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    --font-mono: 'JetBrains Mono', 'Fira Code', ui-monospace, Menlo, monospace;
  }}
  * {{ box-sizing: border-box; margin: 0; padding: 0; }}
  html, body {{ height: 100%; background: #060913; color: var(--text); font-family: var(--font-sans); overflow: hidden; }}
  .deck-wrapper {{
    width: 100vw; height: 100vh; display: flex; flex-direction: column; align-items: center; justify-content: center;
    padding: 18px 24px 66px;
    background: radial-gradient(ellipse 80% 60% at 15% 10%, rgba(56,189,248,0.12), transparent 60%),
                radial-gradient(ellipse 70% 60% at 85% 90%, rgba(244,114,182,0.12), transparent 60%), #060913;
  }}
  .stage {{
    position: relative; width: min(1200px, 100%); aspect-ratio: 16 / 9; max-height: calc(100vh - 92px);
    background: var(--bg); border: 1px solid var(--border); border-radius: 22px;
    box-shadow: 0 30px 90px rgba(0,0,0,0.65); overflow: hidden;
  }}
  .slide {{
    position: absolute; inset: 0; padding: 42px 52px; display: flex; flex-direction: column; justify-content: space-between;
    opacity: 0; pointer-events: none; transform: translateX(30px); transition: opacity .3s ease, transform .3s ease;
  }}
  .slide.active {{ opacity: 1; pointer-events: auto; transform: translateX(0); z-index: 2; }}
  .slide::before {{
    content: ''; position: absolute; inset: 0; pointer-events: none;
    background-image: linear-gradient(rgba(148,163,184,0.04) 1px, transparent 1px),
                      linear-gradient(90deg, rgba(148,163,184,0.04) 1px, transparent 1px);
    background-size: 40px 40px;
  }}
  .slide > * {{ position: relative; z-index: 1; }}
  .slide-top {{ display: flex; align-items: center; justify-content: space-between; }}
  .pill {{
    padding: 6px 14px; border-radius: 999px; font-size: 12px; font-weight: 700; letter-spacing: .05em; text-transform: uppercase;
    background: rgba(56,189,248,0.14); color: var(--accent); border: 1px solid rgba(56,189,248,0.3);
  }}
  .pill.purple {{ background: rgba(165,180,252,0.14); color: var(--purple); border-color: rgba(165,180,252,0.3); }}
  .pill.green {{ background: rgba(52,211,153,0.14); color: var(--green); border-color: rgba(52,211,153,0.3); }}
  .pill.amber {{ background: rgba(251,191,36,0.14); color: var(--amber); border-color: rgba(251,191,36,0.3); }}
  .pill.pink {{ background: rgba(244,114,182,0.14); color: var(--pink); border-color: rgba(244,114,182,0.3); }}
  .slide-num {{ font-family: var(--font-mono); font-size: 13px; color: var(--muted); }}
  .slide-main {{ flex: 1; display: flex; flex-direction: column; justify-content: center; gap: 20px; padding: 14px 0; }}
  h1 {{ font-size: clamp(36px, 4.6vw, 58px); font-weight: 800; line-height: 1.08; background: linear-gradient(135deg, #fff, #38bdf8 55%, #f472b6); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }}
  h2 {{ font-size: clamp(24px, 3vw, 36px); font-weight: 800; line-height: 1.15; margin-bottom: 6px; }}
  .subtitle {{ font-size: clamp(14px, 1.5vw, 18px); color: var(--muted); line-height: 1.45; max-width: 960px; }}
  .cover-body {{ display: flex; flex-direction: column; gap: 20px; }}
  .cover-chips {{ display: flex; flex-wrap: wrap; gap: 10px; margin-top: 8px; }}
  .cover-chip {{ padding: 10px 16px; border-radius: 12px; background: var(--surface); border: 1px solid var(--border); font-size: 14px; font-weight: 600; color: var(--text); }}
  .grid-2 {{ display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }}
  .split {{ display: grid; grid-template-columns: 1.15fr 0.85fr; gap: 18px; align-items: stretch; }}
  .card {{ background: var(--surface); border: 1px solid var(--border); border-radius: 16px; padding: 20px 22px; display: flex; flex-direction: column; gap: 10px; }}
  .card h3 {{ font-size: 18px; font-weight: 700; }}
  .card p {{ font-size: 14.5px; color: var(--muted); line-height: 1.5; }}
  .code-box {{
    background: #070b18; border: 1px solid rgba(56,189,248,0.22); border-radius: 16px; padding: 18px 20px;
    font-family: var(--font-mono); font-size: 13.5px; line-height: 1.58; color: #e2e8f0; overflow: auto; white-space: pre;
  }}
  .bullet-list {{ list-style: none; display: flex; flex-direction: column; gap: 10px; }}
  .bullet-list li {{ font-size: 14.5px; color: #cbd5e1; line-height: 1.45; padding-left: 18px; position: relative; }}
  .bullet-list li::before {{ content: '▸'; position: absolute; left: 0; color: var(--accent); font-weight: 700; }}
  .slide-foot {{ display: flex; justify-content: space-between; font-size: 12px; color: var(--muted); border-top: 1px solid var(--border); padding-top: 12px; }}
  .controls {{
    position: fixed; bottom: 14px; left: 50%; transform: translateX(-50%); display: flex; align-items: center; gap: 10px;
    background: rgba(18,25,51,0.9); border: 1px solid var(--border); padding: 8px 14px; border-radius: 999px; backdrop-filter: blur(10px); z-index: 20;
  }}
  .controls button {{
    background: transparent; border: 1px solid var(--border); color: var(--text); padding: 6px 12px; border-radius: 999px; cursor: pointer; font-size: 13px;
  }}
  .controls button:hover {{ border-color: var(--accent); color: var(--accent); }}
  .notes-bar {{
    position: fixed; bottom: 64px; left: 50%; transform: translateX(-50%); max-width: 820px; width: 90%;
    background: rgba(11,16,32,0.96); border: 1px solid var(--accent); border-radius: 12px; padding: 12px 16px;
    font-size: 13px; color: #cbd5e1; display: none; z-index: 25;
  }}
  .notes-bar.open {{ display: block; }}
  @media print {{
    @page {{ size: 13.333in 7.5in; margin: 0; }}
    html, body {{ height: auto; overflow: visible; background: #0b1020; -webkit-print-color-adjust: exact; print-color-adjust: exact; }}
    .deck-wrapper {{ display: block; height: auto; width: auto; padding: 0; background: none; }}
    .stage {{ width: 13.333in; max-height: none; aspect-ratio: auto; border: none; border-radius: 0; box-shadow: none; overflow: visible; }}
    .slide {{ position: relative; width: 13.333in; height: 7.5in; opacity: 1 !important; transform: none !important; pointer-events: auto; page-break-after: always; break-after: page; }}
    .slide:last-child {{ page-break-after: auto; }}
    .controls, .notes-bar {{ display: none !important; }}
  }}
</style>
</head>
<body>
  <div class="deck-wrapper">
    <div class="stage">{''.join(slides_html)}</div>
  </div>
  <div class="notes-bar" id="notesBar"></div>
  <div class="controls">
    <button id="prevBtn">← Anterior</button>
    <span id="counter" style="font-family:var(--font-mono);font-size:13px;color:var(--muted);">01 / {total:02d}</span>
    <button id="nextBtn">Siguiente →</button>
    <button id="notesBtn">Notas (N)</button>
    <button id="fsBtn">Pantalla completa (F)</button>
  </div>
<script>
  const slides = [...document.querySelectorAll('.slide')];
  const counter = document.getElementById('counter');
  const notesBar = document.getElementById('notesBar');
  let idx = 0;
  function show(n) {{
    idx = (n + slides.length) % slides.length;
    slides.forEach((s, i) => s.classList.toggle('active', i === idx));
    counter.textContent = String(idx + 1).padStart(2, '0') + ' / ' + String(slides.length).padStart(2, '0');
    notesBar.textContent = 'Notas del instructor: ' + (slides[idx].dataset.notes || '');
  }}
  document.getElementById('prevBtn').onclick = () => show(idx - 1);
  document.getElementById('nextBtn').onclick = () => show(idx + 1);
  document.getElementById('notesBtn').onclick = () => notesBar.classList.toggle('open');
  document.getElementById('fsBtn').onclick = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
  window.addEventListener('keydown', (e) => {{
    if (e.key === 'ArrowRight' || e.key === ' ') show(idx + 1);
    else if (e.key === 'ArrowLeft') show(idx - 1);
    else if (e.key.toLowerCase() === 'n') notesBar.classList.toggle('open');
    else if (e.key.toLowerCase() === 'f') document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
  }});
  show(0);
</script>
</body>
</html>"""
    out = OUT_DIR / "presentacion-parte-2.html"
    out.write_text(doc, encoding="utf-8")
    print("Wrote", out)


# ---------- 2. PPTX GENERATOR ----------
BG = RGBColor(11, 16, 32)
SURFACE = RGBColor(18, 25, 51)
BORDER = RGBColor(45, 58, 92)
TEXT = RGBColor(241, 245, 249)
MUTED = RGBColor(148, 163, 184)
CODE_BG = RGBColor(7, 11, 24)
PALETTE = {
    "accent": RGBColor(56, 189, 248),
    "purple": RGBColor(165, 180, 252),
    "green": RGBColor(52, 211, 153),
    "amber": RGBColor(251, 191, 36),
    "pink": RGBColor(244, 114, 182),
}


def build_pptx():
    prs = Presentation()
    prs.slide_width = Inches(13.333)
    prs.slide_height = Inches(7.5)
    blank = prs.slide_layouts[6]
    total = len(SLIDES)

    for num, s in enumerate(SLIDES, 1):
        sl = prs.slides.add_slide(blank)
        sl.background.fill.solid()
        sl.background.fill.fore_color.rgb = BG
        c = PALETTE[s["color"]]

        # Pill
        pill = sl.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(0.65), Inches(0.45), Inches(4.4), Inches(0.38))
        pill.fill.solid()
        pill.fill.fore_color.rgb = SURFACE
        pill.line.color.rgb = c
        pill.line.width = Pt(1.2)
        p = pill.text_frame.paragraphs[0]
        p.alignment = PP_ALIGN.CENTER
        r = p.add_run()
        r.text = s["tag"].upper()
        r.font.size = Pt(10.5)
        r.font.bold = True
        r.font.color.rgb = c

        # Slide num
        tb = sl.shapes.add_textbox(Inches(11.4), Inches(0.47), Inches(1.25), Inches(0.35))
        p = tb.text_frame.paragraphs[0]
        p.alignment = PP_ALIGN.RIGHT
        r = p.add_run()
        r.text = f"{num:02d} / {total:02d}"
        r.font.size = Pt(12)
        r.font.color.rgb = MUTED

        if s.get("cover"):
            tb_t = sl.shapes.add_textbox(Inches(0.65), Inches(1.8), Inches(12.0), Inches(1.3))
            tb_t.text_frame.word_wrap = True
            r = tb_t.text_frame.paragraphs[0].add_run()
            r.text = s["title"]
            r.font.size = Pt(46)
            r.font.bold = True
            r.font.color.rgb = TEXT

            tb_s = sl.shapes.add_textbox(Inches(0.65), Inches(3.2), Inches(11.0), Inches(1.0))
            tb_s.text_frame.word_wrap = True
            r = tb_s.text_frame.paragraphs[0].add_run()
            r.text = s["subtitle"]
            r.font.size = Pt(20)
            r.font.color.rgb = MUTED

            for idx_p, label in enumerate(s["pills"]):
                chip = sl.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(0.65 + idx_p * 3.05), Inches(4.65), Inches(2.85), Inches(0.58))
                chip.fill.solid()
                chip.fill.fore_color.rgb = SURFACE
                chip.line.color.rgb = BORDER
                p = chip.text_frame.paragraphs[0]
                p.alignment = PP_ALIGN.CENTER
                r = p.add_run()
                r.text = label
                r.font.size = Pt(13)
                r.font.bold = True
                r.font.color.rgb = TEXT
        else:
            tb_t = sl.shapes.add_textbox(Inches(0.65), Inches(1.02), Inches(12.0), Inches(0.68))
            tb_t.text_frame.word_wrap = True
            r = tb_t.text_frame.paragraphs[0].add_run()
            r.text = s["title"]
            r.font.size = Pt(31)
            r.font.bold = True
            r.font.color.rgb = TEXT

            tb_s = sl.shapes.add_textbox(Inches(0.65), Inches(1.72), Inches(11.8), Inches(0.55))
            tb_s.text_frame.word_wrap = True
            r = tb_s.text_frame.paragraphs[0].add_run()
            r.text = s["subtitle"]
            r.font.size = Pt(15)
            r.font.color.rgb = MUTED

            if "cards" in s:
                positions = [(0.65, 2.45), (6.8, 2.45), (0.65, 4.65), (6.8, 4.65)]
                for (title_c, body_c, col_c), (lx, ty) in zip(s["cards"], positions):
                    box = sl.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(lx), Inches(ty), Inches(5.88), Inches(1.98))
                    box.fill.solid()
                    box.fill.fore_color.rgb = SURFACE
                    box.line.color.rgb = BORDER
                    tf = box.text_frame
                    tf.word_wrap = True
                    tf.margin_left, tf.margin_right, tf.margin_top = Inches(0.24), Inches(0.24), Inches(0.2)
                    r0 = tf.paragraphs[0].add_run()
                    r0.text = title_c
                    r0.font.size = Pt(17)
                    r0.font.bold = True
                    r0.font.color.rgb = PALETTE[col_c]
                    p1 = tf.add_paragraph()
                    p1.space_before = Pt(8)
                    r1 = p1.add_run()
                    r1.text = body_c
                    r1.font.size = Pt(13.5)
                    r1.font.color.rgb = MUTED
            else:
                code_box = sl.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(0.65), Inches(2.45), Inches(6.95), Inches(4.2))
                code_box.fill.solid()
                code_box.fill.fore_color.rgb = CODE_BG
                code_box.line.color.rgb = c
                tf = code_box.text_frame
                tf.word_wrap = True
                tf.margin_left, tf.margin_right, tf.margin_top = Inches(0.22), Inches(0.2), Inches(0.2)
                for idx_l, ln in enumerate(s["code"].splitlines()):
                    pl = tf.paragraphs[0] if idx_l == 0 else tf.add_paragraph()
                    rl = pl.add_run()
                    rl.text = ln
                    rl.font.name = "DejaVu Sans Mono"
                    rl.font.size = Pt(12)
                    rl.font.color.rgb = TEXT

                info = sl.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(7.85), Inches(2.45), Inches(4.83), Inches(4.2))
                info.fill.solid()
                info.fill.fore_color.rgb = SURFACE
                info.line.color.rgb = BORDER
                tf2 = info.text_frame
                tf2.word_wrap = True
                tf2.margin_left, tf2.margin_right, tf2.margin_top = Inches(0.22), Inches(0.22), Inches(0.2)
                r0 = tf2.paragraphs[0].add_run()
                r0.text = "Puntos clave"
                r0.font.size = Pt(17)
                r0.font.bold = True
                r0.font.color.rgb = c
                for b in s["bullets"]:
                    pb = tf2.add_paragraph()
                    pb.space_before = Pt(10)
                    rb = pb.add_run()
                    rb.text = f"▸ {b}"
                    rb.font.size = Pt(13)
                    rb.font.color.rgb = TEXT

        # Footer
        line = sl.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(0.65), Inches(6.92), Inches(12.03), Inches(0.015))
        line.fill.solid()
        line.fill.fore_color.rgb = BORDER
        line.line.fill.background()
        tbf = sl.shapes.add_textbox(Inches(0.65), Inches(6.98), Inches(12.0), Inches(0.32))
        rf = tbf.text_frame.paragraphs[0].add_run()
        rf.text = "CodeZero · Programación Parte 2 — De la Lógica al Desarrollo Real"
        rf.font.size = Pt(10.5)
        rf.font.color.rgb = MUTED

        if s.get("notes"):
            sl.notes_slide.notes_text_frame.text = s["notes"]

    out = OUT_DIR / "presentacion-parte-2.pptx"
    prs.save(out)
    print("Wrote", out)


if __name__ == "__main__":
    build_html()
    build_pptx()
