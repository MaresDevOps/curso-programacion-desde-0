from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.enum.shapes import MSO_SHAPE

BG = RGBColor(11, 16, 32)
SURFACE = RGBColor(18, 25, 51)
BORDER = RGBColor(45, 58, 92)
TEXT = RGBColor(241, 245, 249)
MUTED = RGBColor(148, 163, 184)
ACCENT = RGBColor(56, 189, 248)
PURPLE = RGBColor(165, 180, 252)
GREEN = RGBColor(52, 211, 153)
AMBER = RGBColor(251, 191, 36)
PINK = RGBColor(244, 114, 182)
RED = RGBColor(251, 113, 133)
CODE_BG = RGBColor(10, 15, 29)

prs = Presentation()
prs.slide_width = Inches(13.333)
prs.slide_height = Inches(7.5)
blank_layout = prs.slide_layouts[6]


def new_slide(tag, tag_color, num, title, subtitle=None, notes=""):
    slide = prs.slides.add_slide(blank_layout)
    bg = slide.background.fill
    bg.solid()
    bg.fore_color.rgb = BG

    # Tag pill
    pill = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(0.65), Inches(0.45), Inches(3.8), Inches(0.4))
    pill.fill.solid()
    pill.fill.fore_color.rgb = SURFACE
    pill.line.color.rgb = tag_color
    pill.line.width = Pt(1.2)
    tf = pill.text_frame
    tf.word_wrap = False
    p = tf.paragraphs[0]
    p.alignment = PP_ALIGN.CENTER
    r = p.add_run()
    r.text = tag.upper()
    r.font.size = Pt(11)
    r.font.bold = True
    r.font.color.rgb = tag_color

    # Slide number
    tb_num = slide.shapes.add_textbox(Inches(11.6), Inches(0.48), Inches(1.1), Inches(0.35))
    p = tb_num.text_frame.paragraphs[0]
    p.alignment = PP_ALIGN.RIGHT
    r = p.add_run()
    r.text = f"{num:02d} / 14"
    r.font.size = Pt(12)
    r.font.color.rgb = MUTED

    # Title
    if title:
        tb = slide.shapes.add_textbox(Inches(0.65), Inches(1.05), Inches(12.0), Inches(0.75))
        tf = tb.text_frame
        tf.word_wrap = True
        p = tf.paragraphs[0]
        r = p.add_run()
        r.text = title
        r.font.size = Pt(34)
        r.font.bold = True
        r.font.color.rgb = TEXT

    if subtitle:
        tb = slide.shapes.add_textbox(Inches(0.65), Inches(1.78), Inches(11.5), Inches(0.6))
        tf = tb.text_frame
        tf.word_wrap = True
        p = tf.paragraphs[0]
        r = p.add_run()
        r.text = subtitle
        r.font.size = Pt(16)
        r.font.color.rgb = MUTED

    # Footer line
    line = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(0.65), Inches(6.9), Inches(12.03), Inches(0.015))
    line.fill.solid()
    line.fill.fore_color.rgb = BORDER
    line.line.fill.background()

    tb_f = slide.shapes.add_textbox(Inches(0.65), Inches(6.98), Inches(12.0), Inches(0.35))
    p = tb_f.text_frame.paragraphs[0]
    r = p.add_run()
    r.text = "Curso de Programación desde 0"
    r.font.size = Pt(11)
    r.font.color.rgb = MUTED

    if notes:
        slide.notes_slide.notes_text_frame.text = notes
    return slide


def add_card(slide, left, top, width, height, title, body_lines, title_color=ACCENT, border_color=BORDER, bg_color=SURFACE):
    card = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(left), Inches(top), Inches(width), Inches(height))
    card.fill.solid()
    card.fill.fore_color.rgb = bg_color
    card.line.color.rgb = border_color
    card.line.width = Pt(1.2)
    tf = card.text_frame
    tf.word_wrap = True
    tf.margin_left = Inches(0.24)
    tf.margin_right = Inches(0.24)
    tf.margin_top = Inches(0.2)
    tf.margin_bottom = Inches(0.18)

    p0 = tf.paragraphs[0]
    r0 = p0.add_run()
    r0.text = title
    r0.font.size = Pt(17)
    r0.font.bold = True
    r0.font.color.rgb = title_color

    for line in body_lines:
        p = tf.add_paragraph()
        p.space_before = Pt(7)
        r = p.add_run()
        r.text = line
        r.font.size = Pt(14)
        r.font.color.rgb = TEXT
    return card


def add_code(slide, left, top, width, height, filename, code_text, header_color=ACCENT):
    box = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(left), Inches(top), Inches(width), Inches(height))
    box.fill.solid()
    box.fill.fore_color.rgb = CODE_BG
    box.line.color.rgb = BORDER
    box.line.width = Pt(1.2)
    tf = box.text_frame
    tf.word_wrap = True
    tf.margin_left = Inches(0.24)
    tf.margin_right = Inches(0.24)
    tf.margin_top = Inches(0.18)

    p0 = tf.paragraphs[0]
    r0 = p0.add_run()
    r0.text = filename
    r0.font.size = Pt(12)
    r0.font.bold = True
    r0.font.color.rgb = header_color

    p1 = tf.add_paragraph()
    p1.space_before = Pt(10)
    r1 = p1.add_run()
    r1.text = code_text
    r1.font.name = "Courier New"
    r1.font.size = Pt(13.5)
    r1.font.color.rgb = TEXT
    return box


# Slide 1: Cover
s1 = new_slide("Curso Introductorio • Nivel Principiante", ACCENT, 1, None, None,
               "Da la bienvenida al grupo. Explica que no necesitan experiencia previa ni matemáticas avanzadas.")
tb = s1.shapes.add_textbox(Inches(0.65), Inches(1.7), Inches(6.6), Inches(1.7))
tf = tb.text_frame
tf.word_wrap = True
p = tf.paragraphs[0]
r = p.add_run()
r.text = "Programación desde 0"
r.font.size = Pt(48)
r.font.bold = True
r.font.color.rgb = TEXT

p2 = tf.add_paragraph()
p2.space_before = Pt(14)
r2 = p2.add_run()
r2.text = "De la lógica cotidiana al código real. Aprende a resolver problemas paso a paso con algoritmos, pseudocódigo y práctica interactiva."
r2.font.size = Pt(18)
r2.font.color.rgb = MUTED

add_card(s1, 0.65, 4.7, 2.0, 1.1, "6 Módulos", ["Ruta práctica"], ACCENT)
add_card(s1, 2.85, 4.7, 2.0, 1.1, "100%", ["Desde cero"], GREEN)
add_card(s1, 5.05, 4.7, 2.1, 1.1, "Sin", ["requisitos previos"], AMBER)

add_code(s1, 7.55, 1.75, 5.1, 4.05, "mi_primer_algoritmo.psc",
"""INICIO
  DEFINIR estudiante COMO Texto
  ESCRIBIR "¿Cómo te llamas?"
  LEER estudiante

  ESCRIBIR "¡Bienvenido, " + estudiante + "!"
  ESCRIBIR "Hoy empiezas a programar."
FIN""")

# Slide 2: Roadmap
s2 = new_slide("Mapa del Curso", PURPLE, 2, "¿Qué aprenderás en este curso?",
               "Una ruta progresiva diseñada para construir tu lógica de programación desde las bases.")
mods = [
    ("01 • Algoritmos y Lógica", ["Descomponer problemas en pasos claros, ordenados y sin ambigüedad."], ACCENT),
    ("02 • Pseudocódigo", ["Escribir soluciones en español estructurado antes de un lenguaje real."], PURPLE),
    ("03 • Variables y Datos", ["Guardar información en memoria, tipos de datos y operadores."], GREEN),
    ("04 • Condicionales", ["Tomar decisiones inteligentes dentro de un programa con SI / SINO."], AMBER),
    ("05 • Ciclos / Bucles", ["Automatizar tareas repetitivas con PARA y MIENTRAS."], PINK),
    ("06 • Funciones y Código", ["Organizar código reutilizable y traducirlo a Python o JavaScript."], RED),
]
for i, (t, b, c) in enumerate(mods):
    col = i % 3
    row = i // 3
    add_card(s2, 0.65 + col * 4.08, 2.55 + row * 2.1, 3.85, 1.88, t, b, c)

# Slide 3: Myths vs Reality
s3 = new_slide("Mentalidad de Programador", ACCENT, 3, "¿Qué es programar realmente?",
               "No es memorizar comandos raros: es dar instrucciones precisas a una computadora para resolver un problema.")
add_card(s3, 0.65, 2.6, 5.85, 3.8, "Mitos comunes", [
    "• 'Necesito ser un genio en matemáticas.'",
    "• 'Tengo que memorizar todo el código.'",
    "• 'Si me sale un error, no sirvo para esto.'",
    "• 'Lo primero es elegir el lenguaje más difícil.'"
], RED, RED)
add_card(s3, 6.8, 2.6, 5.85, 3.8, "La realidad", [
    "• Lo esencial es la lógica cotidiana y la constancia.",
    "• Los programadores consultan documentación cada día.",
    "• Los errores son pistas para mejorar tu solución.",
    "• Si dominas la lógica, aprendes cualquier lenguaje."
], GREEN, GREEN)

# Slide 4: Algorithms
s4 = new_slide("Módulo 1 • Algoritmos", ACCENT, 4, "¿Qué es un Algoritmo?",
               "Una secuencia ordenada y finita de pasos que permite resolver un problema o realizar una tarea.")
props = [
    ("1. Preciso", ["Cada paso indica exactamente qué hacer, sin ambigüedad."], ACCENT),
    ("2. Definido", ["Mismos datos de entrada → siempre el mismo resultado."], PURPLE),
    ("3. Finito", ["Tiene un inicio y un final claro."], GREEN),
    ("4. Ordenado", ["El orden importa para llegar al resultado correcto."], AMBER),
]
for i, (t, b, c) in enumerate(props):
    add_card(s4, 0.65 + i * 3.05, 2.55, 2.85, 2.5, t, b, c)
add_card(s4, 0.65, 5.35, 12.0, 1.2, "Modelo universal de todo algoritmo",
         ["ENTRADA (Datos)   →   PROCESO (Pasos / Cálculos)   →   SALIDA (Resultado)"], ACCENT, ACCENT)

# Slide 5: Everyday Algorithm Example
s5 = new_slide("Módulo 1 • Algoritmos", ACCENT, 5, "Ejemplo: Calcular el área de un triángulo",
               "Cómo transformamos un problema real en pasos que una computadora entiende.")
add_card(s5, 0.65, 2.55, 6.0, 4.0, "Pasos en lenguaje natural", [
    "1. Inicio del algoritmo.",
    "2. Solicitar al usuario la base del triángulo.",
    "3. Solicitar al usuario la altura del triángulo.",
    "4. Calcular: area = (base × altura) / 2.",
    "5. Mostrar el resultado de area en pantalla.",
    "6. Fin del algoritmo."
], ACCENT)
add_card(s5, 6.95, 2.55, 5.7, 1.15, "ENTRADA", ["base = 10,  altura = 6"], ACCENT, ACCENT)
add_card(s5, 6.95, 3.95, 5.7, 1.15, "PROCESO", ["area = (10 * 6) / 2  →  30"], PURPLE, PURPLE)
add_card(s5, 6.95, 5.35, 5.7, 1.15, "SALIDA", ['"El área es: 30"'], GREEN, GREEN)

# Slide 6: Flowcharts
s6 = new_slide("Módulo 1 • Algoritmos", ACCENT, 6, "Diagramas de Flujo",
               "Representar visualmente un algoritmo ayuda a detectar errores lógicos antes de escribir código.")
syms = [
    ("Óvalo (Terminal)", ["Marca el INICIO y el FIN del algoritmo."], ACCENT),
    ("Paralelogramo (E/S)", ["Representa LEER datos o ESCRIBIR resultados."], GREEN),
    ("Rectángulo (Proceso)", ["Operaciones, cálculos o asignación de valores."], PURPLE),
    ("Rombo (Decisión)", ["Evalúa una condición Sí / No y divide el flujo."], AMBER),
]
for i, (t, b, c) in enumerate(syms):
    add_card(s6, 0.65 + i * 3.05, 2.75, 2.85, 3.4, t, b, c, c)

# Slide 7: Pseudocode
s7 = new_slide("Módulo 2 • Pseudocódigo", PURPLE, 7, "¿Qué es el Pseudocódigo?",
               "Un lenguaje intermedio en español que imita la estructura del código real sin sintaxis compleja.")
add_card(s7, 0.65, 2.55, 5.6, 4.0, "Palabras clave esenciales", [
    "• INICIO / FIN — Delimitan el algoritmo",
    "• DEFINIR x — Declara una variable",
    "• LEER x — Pide un dato al usuario",
    "• ESCRIBIR ... — Muestra resultados en pantalla",
    "• x <- valor — Guarda un valor en x"
], PURPLE)
add_code(s7, 6.55, 2.55, 6.1, 4.0, "area_triangulo.psc",
"""INICIO
  ESCRIBIR "Ingresa la base:"
  LEER base
  ESCRIBIR "Ingresa la altura:"
  LEER altura

  area <- (base * altura) / 2
  ESCRIBIR "El área es: ", area
FIN""", PURPLE)

# Slide 8: Desk check
s8 = new_slide("Módulo 2 • Pseudocódigo", PURPLE, 8, "Prueba de escritorio: Promedio escolar",
               "Simular el algoritmo paso a paso te permite verificar que funciona correctamente.")
add_code(s8, 0.65, 2.55, 6.3, 4.0, "promedio.psc",
"""INICIO
  LEER nota1
  LEER nota2
  LEER nota3
  promedio <- (nota1 + nota2 + nota3) / 3
  ESCRIBIR "Promedio: ", promedio

  SI promedio >= 6 ENTONCES
    ESCRIBIR "Estado: Aprobado"
  SINO
    ESCRIBIR "Estado: Reprobado"
  FINSI
FIN""", PURPLE)
add_card(s8, 7.25, 2.55, 5.4, 4.0, "Trazado con datos de ejemplo", [
    "• nota1 = 8",
    "• nota2 = 9",
    "• nota3 = 7",
    "• promedio = (8 + 9 + 7) / 3 = 8",
    "• ¿8 >= 6? → Verdadero",
    "• Salida: Estado: Aprobado"
], GREEN, GREEN)

# Slide 9: Variables & Data Types
s9 = new_slide("Módulo 3 • Variables y Datos", GREEN, 9, "Variables y Tipos de Datos",
               "Una variable es como una caja con etiqueta en memoria donde guardas un valor que puede cambiar.")
types = [
    ("Entero (25)", ["Números sin decimales: edades, contadores, puntos."], ACCENT),
    ("Real (19.99)", ["Números con decimales: precios, promedios, peso."], PURPLE),
    ('Texto ("Ana")', ["Cadenas de texto entre comillas: nombres, mensajes."], GREEN),
    ("Booleano", ["Solo dos valores: VERDADERO o FALSO."], AMBER),
]
for i, (t, b, c) in enumerate(types):
    add_card(s9, 0.65 + i * 3.05, 2.55, 2.85, 2.55, t, b, c)
add_card(s9, 0.65, 5.35, 12.0, 1.2, "Operadores clave",
         ["Aritméticos: +  -  *  /  MOD   |   Relacionales: ==  !=  >  <  >=  <=   |   Lógicos: Y  O  NO"], GREEN)

# Slide 10: Conditionals
s10 = new_slide("Módulo 4 • Condicionales", AMBER, 10, "Estructuras Condicionales (SI / SINO)",
                "Permiten que tu programa tome decisiones según una condición verdadera o falsa.")
add_code(s10, 0.65, 2.55, 6.0, 4.0, "acceso_evento.psc",
"""INICIO
  LEER edad

  SI edad >= 18 ENTONCES
    ESCRIBIR "Acceso permitido"
  SINO
    ESCRIBIR "Acceso denegado"
  FINSI
FIN""", AMBER)
add_card(s10, 6.95, 2.55, 5.7, 4.0, "¿Cómo decide el programa?", [
    "• Evalúa la expresión: edad >= 18",
    "• Si es VERDADERA → ejecuta el bloque ENTONCES.",
    "• Si es FALSA → ejecuta el bloque SINO.",
    "• Puedes encadenar más casos con SINO SI.",
    "• Combina condiciones con Y (ambas) u O (al menos una)."
], AMBER, AMBER)

# Slide 11: Loops
s11 = new_slide("Módulo 5 • Ciclos / Bucles", PINK, 11, "Ciclos: Automatizar lo Repetitivo",
                "En lugar de repetir la misma línea 100 veces, usamos PARA o MIENTRAS.")
add_code(s11, 0.65, 2.55, 5.85, 2.7, "Ciclo PARA (vueltas conocidas)",
"""PARA i <- 1 HASTA 10 HACER
  ESCRIBIR "5 x ", i, " = ", 5 * i
FINPARA""", PINK)
add_code(s11, 6.8, 2.55, 5.85, 2.7, "Ciclo MIENTRAS (condición dinámica)",
"""n <- 5
MIENTRAS n > 0 HACER
  ESCRIBIR n
  n <- n - 1
FINMIENTRAS""", ACCENT)
add_card(s11, 0.65, 5.48, 12.0, 1.12, "¡Cuidado con el ciclo infinito!",
         ["En MIENTRAS, actualiza siempre la variable de control para que la condición llegue a ser falsa."], PINK, PINK)

# Slide 12: Functions
s12 = new_slide("Módulo 6 • Funciones", GREEN, 12, "Funciones: Divide y Vencerás",
                "Una función agrupa instrucciones con un nombre para reutilizarlas y mantener el código limpio.")
add_card(s12, 0.65, 2.55, 5.6, 4.0, "¿Por qué usar funciones?", [
    "• Reutilización: escribes la lógica una vez y la usas donde quieras.",
    "• Claridad: el programa principal se lee como un índice limpio.",
    "• Mantenimiento: corriges una fórmula en un solo lugar.",
    "• Parámetros = entradas • RETORNAR = salida."
], GREEN)
add_code(s12, 6.55, 2.55, 6.1, 4.0, "funcion_descuento.psc",
"""FUNCION calcularPrecioFinal(precio, desc)
  RETORNAR precio - (precio * desc / 100)
FINFUNCION

INICIO
  total <- calcularPrecioFinal(500, 20)
  ESCRIBIR "Total a pagar: $", total
FIN""", GREEN)

# Slide 13: From Pseudocode to Real Code
s13 = new_slide("El Salto a Lenguajes Reales", ACCENT, 13, "Misma lógica, distintos lenguajes",
                "Cuando dominas el pseudocódigo, aprender Python o JavaScript es solo cambiar el vocabulario.")
add_code(s13, 0.65, 2.6, 3.85, 3.8, "Pseudocódigo",
"""PARA i <- 1 HASTA 5 HACER
  SI i MOD 2 == 0 ENTONCES
    ESCRIBIR i, " es par"
  FINSI
FINPARA""", PURPLE)
add_code(s13, 4.74, 2.6, 3.85, 3.8, "Python",
"""for i in range(1, 6):
  if i % 2 == 0:
    print(i, "es par")""", GREEN)
add_code(s13, 8.83, 2.6, 3.85, 3.8, "JavaScript",
"""for (let i = 1; i <= 5; i++) {
  if (i % 2 === 0) {
    console.log(i, "es par");
  }
}""", AMBER)

# Slide 14: Closing
s14 = new_slide("¡Manos a la Obra!", GREEN, 14, "A programar se aprende programando",
                "Abre la plataforma de práctica por módulos: ordena algoritmos, ejecuta pseudocódigo en vivo y valida tus soluciones.")
add_card(s14, 0.65, 2.85, 3.85, 3.2, "1. Practica 20 min al día",
         ["La constancia diaria vale más que estudiar 5 horas solo un domingo."], ACCENT, ACCENT)
add_card(s14, 4.74, 2.85, 3.85, 3.2, "2. No temas equivocarte",
         ["Cada error que entiendes y corriges fortalece tu lógica."], GREEN, GREEN)
add_card(s14, 8.83, 2.85, 3.85, 3.2, "3. Explica tu solución",
         ["Si puedes explicarle tu algoritmo a alguien más, ya lo dominaste."], AMBER, AMBER)

output_path = "/home/ubuntu/repos/curso-programacion-desde-0/presentacion/presentacion-programacion-desde-0.pptx"
prs.save(output_path)
print("Saved:", output_path)
