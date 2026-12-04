window.CURRICULUM = [
  {
    id: 'mod-1',
    number: '01',
    title: 'Algoritmos y Lógica',
    subtitle: 'Aprende a ordenar pasos y modelar soluciones antes de escribir código.',
    color: '#38bdf8',
    theory: {
      summary:
        'Un algoritmo es una secuencia ordenada, precisa y finita de pasos para resolver un problema. Todo algoritmo sigue el modelo Entrada → Proceso → Salida.',
      points: [
        '<strong>Preciso:</strong> cada instrucción debe ser clara y sin ambigüedad.',
        '<strong>Finito:</strong> siempre debe tener un inicio y un final.',
        '<strong>Ordenado:</strong> el orden de los pasos determina si la solución funciona.',
        '<strong>Diagramas de flujo:</strong> Óvalo (Inicio/Fin), Paralelogramo (Entrada/Salida), Rectángulo (Proceso), Rombo (Decisión).'
      ]
    },
    exercises: [
      {
        id: 'm1-e1',
        type: 'order',
        xp: 50,
        title: 'Ordena el algoritmo: Área de un triángulo',
        prompt:
          'Arrastra o usa las flechas para acomodar los pasos en el orden lógico correcto para calcular el área de un triángulo.',
        hint: 'Piensa en Entrada → Proceso → Salida: primero necesitas los datos (base y altura) antes de calcular.',
        correctOrder: [
          'INICIO del algoritmo.',
          'Pedir al usuario la base del triángulo.',
          'Pedir al usuario la altura del triángulo.',
          'Calcular area = (base * altura) / 2.',
          'Mostrar el valor de area en pantalla.',
          'FIN del algoritmo.'
        ]
      },
      {
        id: 'm1-e2',
        type: 'order',
        xp: 60,
        title: 'Ordena el algoritmo: ¿Número par o impar?',
        prompt:
          'Ordena los pasos del algoritmo que recibe un número entero y decide si es par o impar usando el residuo de dividir entre 2.',
        hint: 'Primero lees el número, luego calculas el residuo (numero MOD 2), después evalúas si es 0 y finalmente muestras el resultado.',
        correctOrder: [
          'INICIO del algoritmo.',
          'Leer un número entero ingresado por el usuario.',
          'Calcular residuo = numero MOD 2.',
          'Evaluar la condición: ¿residuo es igual a 0?',
          'Si es verdadero, mostrar "El número es par"; si no, mostrar "El número es impar".',
          'FIN del algoritmo.'
        ]
      },
      {
        id: 'm1-e3',
        type: 'quiz',
        xp: 60,
        title: 'Quiz: Fundamentos de Algoritmos y Diagramas',
        prompt: 'Responde estas 3 preguntas rápidas para validar tus bases antes de pasar a pseudocódigo.',
        questions: [
          {
            q: '¿Qué símbolo se usa en un diagrama de flujo para representar una decisión (Sí / No)?',
            options: ['Rectángulo', 'Rombo', 'Óvalo', 'Círculo'],
            answer: 1,
            explanation: 'El rombo representa una pregunta o condición lógica que divide el flujo en dos caminos.'
          },
          {
            q: '¿Cuál es el orden correcto del modelo universal de cualquier algoritmo?',
            options: [
              'Salida → Proceso → Entrada',
              'Proceso → Entrada → Salida',
              'Entrada → Proceso → Salida',
              'Decisión → Salida → Entrada'
            ],
            answer: 2,
            explanation: 'Todo programa recibe datos (Entrada), los transforma (Proceso) y entrega un resultado (Salida).'
          },
          {
            q: 'Si un algoritmo nunca termina de ejecutarse, ¿qué propiedad está rompiendo?',
            options: ['Finito', 'Ordenado', 'Definido', 'Modular'],
            answer: 0,
            explanation: 'Un algoritmo debe ser finito: siempre tiene que llegar a un final tras un número determinado de pasos.'
          }
        ]
      }
    ]
  },

  {
    id: 'mod-2',
    number: '02',
    title: 'Pseudocódigo Básico',
    subtitle: 'Escribe tus primeros algoritmos en español y ejecútalos en vivo.',
    color: '#818cf8',
    theory: {
      summary:
        'El pseudocódigo usa palabras en español para expresar algoritmos. En esta plataforma puedes escribir y ejecutar tu código al instante.',
      points: [
        '<code>LEER variable</code> toma un dato de la caja de entradas (una línea por cada LEER).',
        '<code>ESCRIBIR "texto", variable</code> imprime resultados en la consola.',
        '<code>resultado &lt;- a + b</code> guarda el resultado de una operación en una variable.',
        '<code>INICIO</code> y <code>FIN</code> marcan el bloque principal del algoritmo.'
      ]
    },
    exercises: [
      {
        id: 'm2-e1',
        type: 'code',
        xp: 70,
        title: 'Saludo personalizado',
        prompt:
          'Lee el nombre de un estudiante con <code>LEER nombre</code> y muestra exactamente: <code>Hola, &lt;nombre&gt;!</code>',
        sampleInput: 'Ana',
        starterCode: `INICIO
  LEER nombre
  // Escribe aquí la línea para mostrar "Hola, " seguido del nombre y "!"
  
FIN`,
        hint: 'Usa ESCRIBIR "Hola, ", nombre, "!" (las comas unen texto y variables).',
        solution: `INICIO
  LEER nombre
  ESCRIBIR "Hola, ", nombre, "!"
FIN`,
        tests: [
          { name: 'Saludo a Ana', inputs: ['Ana'], expected: ['Hola, Ana!'] },
          { name: 'Saludo a Carlos', inputs: ['Carlos'], expected: ['Hola, Carlos!'] }
        ]
      },
      {
        id: 'm2-e2',
        type: 'code',
        xp: 80,
        title: 'Suma y promedio de dos números',
        prompt:
          'Lee dos números (<code>a</code> y <code>b</code>). Imprime en la primera línea su suma y en la segunda línea su promedio.',
        sampleInput: '10\n20',
        starterCode: `INICIO
  LEER a
  LEER b
  // Calcula suma y promedio, luego muéstralos en dos líneas con ESCRIBIR
  
FIN`,
        hint: 'Calcula suma <- a + b y promedio <- suma / 2. Luego usa dos instrucciones ESCRIBIR separadas.',
        solution: `INICIO
  LEER a
  LEER b
  suma <- a + b
  promedio <- suma / 2
  ESCRIBIR suma
  ESCRIBIR promedio
FIN`,
        tests: [
          { name: '10 y 20', inputs: ['10', '20'], expected: ['30', '15'] },
          { name: '7 y 9', inputs: ['7', '9'], expected: ['16', '8'] },
          { name: '5 y 6', inputs: ['5', '6'], expected: ['11', '5.5'] }
        ]
      },
      {
        id: 'm2-e3',
        type: 'code',
        xp: 90,
        title: 'Conversor de Celsius a Fahrenheit',
        prompt:
          'Lee una temperatura en grados Celsius (<code>c</code>) y muestra su equivalente en Fahrenheit usando la fórmula: <code>f = c * 9 / 5 + 32</code>.',
        sampleInput: '25',
        starterCode: `INICIO
  LEER c
  // Calcula f y muéstralo con ESCRIBIR
  
FIN`,
        hint: 'Escribe f <- c * 9 / 5 + 32 y luego ESCRIBIR f.',
        solution: `INICIO
  LEER c
  f <- c * 9 / 5 + 32
  ESCRIBIR f
FIN`,
        tests: [
          { name: '0 °C → 32 °F', inputs: ['0'], expected: ['32'] },
          { name: '25 °C → 77 °F', inputs: ['25'], expected: ['77'] },
          { name: '100 °C → 212 °F', inputs: ['100'], expected: ['212'] }
        ]
      }
    ]
  },

  {
    id: 'mod-3',
    number: '03',
    title: 'Variables, Tipos y Operadores',
    subtitle: 'Domina enteros, reales, texto, booleanos y operaciones matemáticas.',
    color: '#34d399',
    theory: {
      summary:
        'Las variables guardan datos en memoria. Elegir el tipo adecuado y dominar operadores aritméticos y lógicos evita errores sutiles.',
      points: [
        '<strong>Tipos básicos:</strong> Entero (<code>12</code>), Real (<code>3.14</code>), Texto (<code>"Hola"</code>), Booleano (<code>VERDADERO</code> / <code>FALSO</code>).',
        '<strong>Operador MOD:</strong> devuelve el residuo de una división entera (ej. <code>10 MOD 3 = 1</code>).',
        '<strong>Lógicos:</strong> <code>Y</code> exige que ambas condiciones sean verdaderas; <code>O</code> exige al menos una.'
      ]
    },
    exercises: [
      {
        id: 'm3-e1',
        type: 'quiz',
        xp: 70,
        title: 'Quiz: Tipos de datos y operadores',
        prompt: 'Pon a prueba tu comprensión sobre tipos de datos y operadores.',
        questions: [
          {
            q: '¿Cuál es el resultado de la expresión 17 MOD 5?',
            options: ['3', '2', '3.4', '0'],
            answer: 1,
            explanation: '5 cabe 3 veces en 17 (3 × 5 = 15) y sobran 2. Ese residuo es 17 MOD 5.'
          },
          {
            q: '¿Qué tipo de dato es el valor "42" (con comillas)?',
            options: ['Entero', 'Real', 'Texto (Cadena)', 'Booleano'],
            answer: 2,
            explanation: 'Todo lo que va entre comillas se interpreta como Texto, incluso si contiene dígitos.'
          },
          {
            q: '¿Qué devuelve la expresión (10 > 5) Y (3 == 4)?',
            options: ['VERDADERO', 'FALSO', '10', 'Error'],
            answer: 1,
            explanation: '10 > 5 es VERDADERO, pero 3 == 4 es FALSO. Con el operador Y, ambas partes deben ser verdaderas.'
          }
        ]
      },
      {
        id: 'm3-e2',
        type: 'code',
        xp: 85,
        title: 'Calculadora de cambio en tienda',
        prompt:
          'Lee el <code>precio</code> de un producto, la <code>cantidad</code> comprada y el <code>pago</code> del cliente. Muestra en la primera línea el total a pagar y en la segunda el cambio.',
        sampleInput: '45\n2\n100',
        starterCode: `INICIO
  LEER precio
  LEER cantidad
  LEER pago
  // Calcula total y cambio, luego imprime ambos (uno por línea)
  
FIN`,
        hint: 'total <- precio * cantidad, cambio <- pago - total. Usa ESCRIBIR total y luego ESCRIBIR cambio.',
        solution: `INICIO
  LEER precio
  LEER cantidad
  LEER pago
  total <- precio * cantidad
  cambio <- pago - total
  ESCRIBIR total
  ESCRIBIR cambio
FIN`,
        tests: [
          { name: '2 artículos de $45 con $100', inputs: ['45', '2', '100'], expected: ['90', '10'] },
          { name: '3 artículos de $12.5 con $50', inputs: ['12.5', '3', '50'], expected: ['37.5', '12.5'] }
        ]
      },
      {
        id: 'm3-e3',
        type: 'code',
        xp: 85,
        title: 'Área y perímetro de un rectángulo',
        prompt:
          'Lee el <code>ancho</code> y el <code>alto</code> de un rectángulo. Imprime primero el área y después el perímetro.',
        sampleInput: '8\n5',
        starterCode: `INICIO
  LEER ancho
  LEER alto
  // Imprime el área y luego el perímetro
  
FIN`,
        hint: 'area <- ancho * alto y perimetro <- 2 * (ancho + alto).',
        solution: `INICIO
  LEER ancho
  LEER alto
  area <- ancho * alto
  perimetro <- 2 * (ancho + alto)
  ESCRIBIR area
  ESCRIBIR perimetro
FIN`,
        tests: [
          { name: 'Rectángulo 8x5', inputs: ['8', '5'], expected: ['40', '26'] },
          { name: 'Cuadrado 4x4', inputs: ['4', '4'], expected: ['16', '16'] }
        ]
      }
    ]
  },

  {
    id: 'mod-4',
    number: '04',
    title: 'Condicionales (SI / SINO)',
    subtitle: 'Haz que tus algoritmos tomen decisiones inteligentes.',
    color: '#fbbf24',
    theory: {
      summary:
        'Las estructuras condicionales permiten ejecutar distintos bloques según se cumpla o no una condición booleana.',
      points: [
        'Estructura básica: <code>SI condicion ENTONCES ... SINO ... FINSI</code>.',
        'Múltiples casos: puedes agregar uno o más <code>SINO SI otra_condicion ENTONCES</code>.',
        'Operadores de comparación: <code>==</code>, <code>!=</code>, <code>&gt;</code>, <code>&lt;</code>, <code>&gt;=</code>, <code>&lt;=</code>.'
      ]
    },
    exercises: [
      {
        id: 'm4-e1',
        type: 'quiz',
        xp: 75,
        title: 'Prueba de escritorio: Condicionales',
        prompt: 'Analiza el flujo condicional sin ejecutarlo y predice el resultado.',
        questions: [
          {
            q: 'Si x = 15, ¿qué imprime: SI x >= 18 ENTONCES ESCRIBIR "A" SINO SI x >= 12 ENTONCES ESCRIBIR "B" SINO ESCRIBIR "C" FINSI?',
            options: ['A', 'B', 'C', 'A y B'],
            answer: 1,
            explanation: '15 >= 18 es falso, así que evalúa el SINO SI: 15 >= 12 es verdadero e imprime "B".'
          },
          {
            q: '¿Qué condición verifica si un número n está entre 1 y 10 inclusive?',
            options: [
              'n >= 1 O n <= 10',
              'n >= 1 Y n <= 10',
              'n > 1 Y n < 10',
              'n == 1 Y n == 10'
            ],
            answer: 1,
            explanation: 'Para estar dentro del rango cerrado [1, 10] deben cumplirse ambas condiciones a la vez (Y).'
          }
        ]
      },
      {
        id: 'm4-e2',
        type: 'code',
        xp: 90,
        title: 'Verificador de mayoría de edad',
        prompt:
          'Lee una <code>edad</code>. Si es mayor o igual a 18, imprime <code>Mayor de edad</code>; en caso contrario, imprime <code>Menor de edad</code>.',
        sampleInput: '20',
        starterCode: `INICIO
  LEER edad
  // Escribe tu estructura SI / SINO aquí
  
FIN`,
        hint: 'Usa SI edad >= 18 ENTONCES ... SINO ... FINSI.',
        solution: `INICIO
  LEER edad
  SI edad >= 18 ENTONCES
    ESCRIBIR "Mayor de edad"
  SINO
    ESCRIBIR "Menor de edad"
  FINSI
FIN`,
        tests: [
          { name: 'Edad 20', inputs: ['20'], expected: ['Mayor de edad'] },
          { name: 'Edad 18 (límite)', inputs: ['18'], expected: ['Mayor de edad'] },
          { name: 'Edad 15', inputs: ['15'], expected: ['Menor de edad'] }
        ]
      },
      {
        id: 'm4-e3',
        type: 'code',
        xp: 100,
        title: 'Positivo, negativo o cero',
        prompt:
          'Lee un número <code>n</code>. Imprime <code>Positivo</code> si es mayor que 0, <code>Negativo</code> si es menor que 0, o <code>Cero</code> si es igual a 0.',
        sampleInput: '-4',
        starterCode: `INICIO
  LEER n
  // Usa SI ... SINO SI ... SINO ... FINSI
  
FIN`,
        hint: 'Evalúa primero SI n > 0 ENTONCES, luego SINO SI n < 0 ENTONCES y finalmente SINO para Cero.',
        solution: `INICIO
  LEER n
  SI n > 0 ENTONCES
    ESCRIBIR "Positivo"
  SINO SI n < 0 ENTONCES
    ESCRIBIR "Negativo"
  SINO
    ESCRIBIR "Cero"
  FINSI
FIN`,
        tests: [
          { name: 'Número positivo', inputs: ['7'], expected: ['Positivo'] },
          { name: 'Número negativo', inputs: ['-4'], expected: ['Negativo'] },
          { name: 'Número cero', inputs: ['0'], expected: ['Cero'] }
        ]
      }
    ]
  },

  {
    id: 'mod-5',
    number: '05',
    title: 'Ciclos / Bucles',
    subtitle: 'Automatiza tareas repetitivas con PARA y MIENTRAS.',
    color: '#f472b6',
    theory: {
      summary:
        'Los ciclos repiten un bloque de instrucciones sin duplicar código. Usa PARA cuando conoces el número de vueltas y MIENTRAS cuando depende de una condición.',
      points: [
        '<code>PARA i &lt;- 1 HASTA 5 HACER ... FINPARA</code> recorre i = 1, 2, 3, 4, 5.',
        '<code>MIENTRAS condicion HACER ... FINMIENTRAS</code> repite mientras la condición sea verdadera.',
        'Recuerda actualizar la variable de control en MIENTRAS para evitar ciclos infinitos.'
      ]
    },
    exercises: [
      {
        id: 'm5-e1',
        type: 'quiz',
        xp: 80,
        title: 'Prueba de escritorio: Ciclos',
        prompt: 'Razona cuántas iteraciones y qué resultados producen estos bucles.',
        questions: [
          {
            q: '¿Cuántas veces se ejecuta ESCRIBIR en: PARA i <- 1 HASTA 4 HACER ESCRIBIR i FINPARA?',
            options: ['3 veces', '4 veces', '5 veces', 'Infinitas veces'],
            answer: 1,
            explanation: 'HASTA es inclusivo: i toma los valores 1, 2, 3 y 4 (4 veces en total).'
          },
          {
            q: 'Si suma = 0 y ejecutas PARA i <- 1 HASTA 3 HACER suma <- suma + i FINPARA, ¿cuánto vale suma al final?',
            options: ['3', '5', '6', '9'],
            answer: 2,
            explanation: 'suma acumula 0 + 1 + 2 + 3 = 6.'
          }
        ]
      },
      {
        id: 'm5-e2',
        type: 'code',
        xp: 100,
        title: 'Tabla de multiplicar (del 1 al 5)',
        prompt:
          'Lee un número <code>n</code> e imprime su tabla de multiplicar del 1 al 5 con el formato exacto: <code>n x i = resultado</code> (por ejemplo: <code>3 x 1 = 3</code>).',
        sampleInput: '3',
        starterCode: `INICIO
  LEER n
  // Usa un ciclo PARA i <- 1 HASTA 5 HACER
  
FIN`,
        hint: 'Dentro del PARA escribe: ESCRIBIR n, " x ", i, " = ", n * i',
        solution: `INICIO
  LEER n
  PARA i <- 1 HASTA 5 HACER
    ESCRIBIR n, " x ", i, " = ", n * i
  FINPARA
FIN`,
        tests: [
          {
            name: 'Tabla del 3',
            inputs: ['3'],
            expected: ['3 x 1 = 3', '3 x 2 = 6', '3 x 3 = 9', '3 x 4 = 12', '3 x 5 = 15']
          },
          {
            name: 'Tabla del 7',
            inputs: ['7'],
            expected: ['7 x 1 = 7', '7 x 2 = 14', '7 x 3 = 21', '7 x 4 = 28', '7 x 5 = 35']
          }
        ]
      },
      {
        id: 'm5-e3',
        type: 'code',
        xp: 110,
        title: 'Suma acumulada de 1 hasta N',
        prompt:
          'Lee un entero positivo <code>n</code> y calcula la suma de todos los números desde 1 hasta <code>n</code> (1 + 2 + ... + n). Imprime únicamente el resultado final.',
        sampleInput: '5',
        starterCode: `INICIO
  LEER n
  suma <- 0
  // Suma todos los valores de 1 hasta n usando un ciclo
  
  ESCRIBIR suma
FIN`,
        hint: 'Usa PARA i <- 1 HASTA n HACER y dentro pon suma <- suma + i.',
        solution: `INICIO
  LEER n
  suma <- 0
  PARA i <- 1 HASTA n HACER
    suma <- suma + i
  FINPARA
  ESCRIBIR suma
FIN`,
        tests: [
          { name: 'Suma hasta 5', inputs: ['5'], expected: ['15'] },
          { name: 'Suma hasta 10', inputs: ['10'], expected: ['55'] },
          { name: 'Suma hasta 1', inputs: ['1'], expected: ['1'] }
        ]
      }
    ]
  },

  {
    id: 'mod-6',
    number: '06',
    title: 'Funciones y Reto Final',
    subtitle: 'Divide problemas grandes en piezas reutilizables y supera el reto integrador.',
    color: '#fb7185',
    theory: {
      summary:
        'Las funciones encapsulan una tarea específica con parámetros de entrada y un valor de retorno para reutilizar lógica sin repetir código.',
      points: [
        'Declara con <code>FUNCION nombre(param1, param2) ... RETORNAR valor ... FINFUNCION</code>.',
        'Llamada: <code>resultado &lt;- nombre(10, 20)</code>.',
        'Combinar variables, condicionales, ciclos y funciones te deja listo para Python o JavaScript.'
      ]
    },
    exercises: [
      {
        id: 'm6-e1',
        type: 'quiz',
        xp: 80,
        title: 'Quiz: Funciones y Modularidad',
        prompt: 'Confirma que entiendes cómo entran y salen los datos de una función.',
        questions: [
          {
            q: '¿Qué instrucción se usa dentro de una función para devolver un resultado al programa principal?',
            options: ['ESCRIBIR', 'LEER', 'RETORNAR', 'DEFINIR'],
            answer: 2,
            explanation: 'RETORNAR envía el resultado de vuelta al lugar desde donde se llamó la función.'
          },
          {
            q: '¿Cuál es la principal ventaja de dividir un programa en funciones?',
            options: [
              'Hacer el archivo más largo',
              'Reutilizar código y facilitar el mantenimiento',
              'Evitar usar variables',
              'Eliminar los condicionales'
            ],
            answer: 1,
            explanation: 'Las funciones permiten reutilizar bloques de lógica, leer el programa con claridad y corregir errores en un solo lugar.'
          }
        ]
      },
      {
        id: 'm6-e2',
        type: 'code',
        xp: 110,
        title: 'Crea tu función: cuadrado(n)',
        prompt:
          'Define una función <code>cuadrado(x)</code> que retorne <code>x * x</code>. En el programa principal, lee dos números <code>a</code> y <code>b</code> e imprime <code>cuadrado(a) + cuadrado(b)</code>.',
        sampleInput: '3\n4',
        starterCode: `FUNCION cuadrado(x)
  // Retorna el cuadrado de x
  
FINFUNCION

INICIO
  LEER a
  LEER b
  resultado <- cuadrado(a) + cuadrado(b)
  ESCRIBIR resultado
FIN`,
        hint: 'Dentro de FUNCION cuadrado(x) escribe: RETORNAR x * x',
        solution: `FUNCION cuadrado(x)
  RETORNAR x * x
FINFUNCION

INICIO
  LEER a
  LEER b
  resultado <- cuadrado(a) + cuadrado(b)
  ESCRIBIR resultado
FIN`,
        tests: [
          { name: '3² + 4² = 25', inputs: ['3', '4'], expected: ['25'] },
          { name: '5² + 2² = 29', inputs: ['5', '2'], expected: ['29'] }
        ]
      },
      {
        id: 'm6-e3',
        type: 'code',
        xp: 150,
        title: 'Reto Final: Tienda con descuento automático',
        prompt:
          'Crea una función <code>calcularTotal(monto)</code>: si el monto es mayor o igual a 1000, aplica un 15% de descuento (<code>monto * 0.85</code>); si es menor a 1000, retorna el monto sin descuento. Lee <code>compra</code> e imprime el total final.',
        sampleInput: '1200',
        starterCode: `FUNCION calcularTotal(monto)
  // Si monto >= 1000 aplica 15% de descuento; si no, retorna monto
  
FINFUNCION

INICIO
  LEER compra
  ESCRIBIR calcularTotal(compra)
FIN`,
        hint: 'Usa SI monto >= 1000 ENTONCES RETORNAR monto * 0.85 SINO RETORNAR monto FINSI.',
        solution: `FUNCION calcularTotal(monto)
  SI monto >= 1000 ENTONCES
    RETORNAR monto * 0.85
  SINO
    RETORNAR monto
  FINSI
FINFUNCION

INICIO
  LEER compra
  ESCRIBIR calcularTotal(compra)
FIN`,
        tests: [
          { name: 'Compra de $1200 (con 15% desc.)', inputs: ['1200'], expected: ['1020'] },
          { name: 'Compra de $1000 (límite)', inputs: ['1000'], expected: ['850'] },
          { name: 'Compra de $600 (sin desc.)', inputs: ['600'], expected: ['600'] }
        ]
      }
    ]
  }
];

window.SANDBOX_TEMPLATES = [
  {
    name: 'Hola Mundo + Entrada',
    input: 'Jorge',
    code: `INICIO
  LEER nombre
  ESCRIBIR "¡Hola, ", nombre, "! Bienvenido al laboratorio."
FIN`
  },
  {
    name: 'Promedio y Aprobación',
    input: '9\n8\n7',
    code: `INICIO
  LEER n1
  LEER n2
  LEER n3
  prom <- (n1 + n2 + n3) / 3
  ESCRIBIR "Promedio: ", REDONDEAR(prom, 2)
  SI prom >= 6 ENTONCES
    ESCRIBIR "Estado: Aprobado"
  SINO
    ESCRIBIR "Estado: Reprobado"
  FINSI
FIN`
  },
  {
    name: 'Números Pares con PARA',
    input: '10',
    code: `INICIO
  LEER limite
  ESCRIBIR "Pares del 1 al ", limite, ":"
  PARA i <- 1 HASTA limite HACER
    SI i MOD 2 == 0 ENTONCES
      ESCRIBIR i
    FINSI
  FINPARA
FIN`
  },
  {
    name: 'Función de Descuento',
    input: '1500\n20',
    code: `FUNCION aplicarDescuento(precio, porcentaje)
  RETORNAR precio - (precio * porcentaje / 100)
FINFUNCION

INICIO
  LEER precio
  LEER porcentaje
  final <- aplicarDescuento(precio, porcentaje)
  ESCRIBIR "Precio final: $", final
FIN`
  }
];
