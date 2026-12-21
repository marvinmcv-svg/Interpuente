/**
 * Note-taking course for consecutive medical interpreting.
 *
 * Written from scratch for InterPuente, organised around the seven classic
 * principles of consecutive note-taking (idea not word, abbreviation, links,
 * negation, emphasis, verticality, shift) plus three medical add-ons. No text is
 * copied from Rozan, Gillies or any other book or course.
 * TODO(marvin): review all lesson content before colleagues use it.
 */
import type { Bilingual } from "./drills";

export type Lesson = {
  slug: string;
  number: number;
  title: Bilingual;
  summary: Bilingual;
  body: { en: string[]; es: string[] };
  /** A short source passage and one way to note it (monospace, one idea per line). */
  example: { source: string; notes: string };
  tip: Bilingual;
};

export const LESSONS: Lesson[] = [
  {
    slug: "idea-not-word",
    number: 1,
    title: { en: "Note the idea, not the word", es: "Anote la idea, no la palabra" },
    summary: {
      en: "Your notes are a map of meaning, not a transcript.",
      es: "Sus notas son un mapa del sentido, no una transcripción.",
    },
    body: {
      en: [
        "When a doctor speaks, you cannot write every word, and you do not need to. Listen for the message: who does what, to whom, when and why. Write the smallest mark that will remind you of that message thirty seconds later.",
        "If you catch yourself writing a full sentence, stop. Ask: what is the point of what I just heard? Write that point in two or three marks and keep listening.",
        "Words you note should be the ones that are hard to rebuild from memory: names of drugs, numbers, body parts, unusual terms.",
      ],
      es: [
        "Cuando el médico habla, usted no puede escribir cada palabra, ni lo necesita. Escuche el mensaje: quién hace qué, a quién, cuándo y por qué. Escriba la marca más pequeña que le recuerde ese mensaje treinta segundos después.",
        "Si se sorprende escribiendo una oración completa, pare. Pregúntese: ¿cuál es la idea de lo que acabo de oír? Anote esa idea en dos o tres marcas y siga escuchando.",
        "Las palabras que anote deben ser las difíciles de reconstruir de memoria: nombres de medicamentos, números, partes del cuerpo, términos poco comunes.",
      ],
    },
    example: {
      source: "I'm a little worried because the pain you're describing could be coming from your gallbladder rather than your stomach.",
      notes: "Dr worried\n  ∵ pain\n     = gallbl.\n     ≠ stom.",
    },
    tip: {
      en: "Practise with any short news clip: note only the main idea of each sentence, then retell it.",
      es: "Practique con cualquier noticia corta: anote solo la idea principal de cada oración y luego vuelva a contarla.",
    },
  },
  {
    slug: "abbreviate",
    number: 2,
    title: { en: "Abbreviate", es: "Abrevie" },
    summary: {
      en: "Short forms you can read instantly, always the same way.",
      es: "Formas cortas que pueda leer al instante, siempre de la misma manera.",
    },
    body: {
      en: [
        "Long words slow you down. Keep the first letters and the last letter (\"medication\" → \"medn\", \"appointment\" → \"appt\") or use the medical abbreviations you already know (BP, HR, IV, PRN).",
        "Consistency matters more than cleverness. An abbreviation you invent today must mean the same thing next week, or you will hesitate when reading back.",
        "Note in whichever language comes faster to you; many interpreters mix both. What matters is that you can read it without thinking.",
      ],
      es: [
        "Las palabras largas lo retrasan. Conserve las primeras letras y la última (\"medicamento\" → \"medto\", \"consulta\" → \"cons\") o use abreviaturas médicas que ya conoce (PA, FC, IV, PRN).",
        "La constancia importa más que el ingenio. Una abreviatura que invente hoy debe significar lo mismo la semana que viene, o dudará al leer.",
        "Anote en el idioma que le salga más rápido; muchos intérpretes mezclan los dos. Lo importante es poder leerlo sin pensar.",
      ],
    },
    example: {
      source: "Please bring all your medications and your insurance card to the next appointment.",
      notes: "bring:\n  all medns\n  ins. card\n→ next appt",
    },
    tip: {
      en: "Make a list of the twenty medical words you hear most and fix one short form for each.",
      es: "Haga una lista de las veinte palabras médicas que más oye y fije una forma corta para cada una.",
    },
  },
  {
    slug: "links",
    number: 3,
    title: { en: "Links", es: "Conectores" },
    summary: {
      en: "Because, but, so, if: the words that hold the reasoning together.",
      es: "Porque, pero, entonces, si: las palabras que sostienen el razonamiento.",
    },
    body: {
      en: [
        "A message is not a list of facts; it is facts joined by logic. If you lose \"because\" or \"but\", you may say the opposite of what the doctor meant.",
        "Give each link a fixed sign and put it at the left margin, where your eye will find it: ∵ because, ∴ so / therefore, but as a vertical bar or \"but\", if as \"if\" or a question mark.",
        "When reading back, start each line by saying its link aloud. The sentence will rebuild itself around it.",
      ],
      es: [
        "Un mensaje no es una lista de datos; son datos unidos por una lógica. Si pierde un \"porque\" o un \"pero\", puede decir lo contrario de lo que quiso decir el médico.",
        "Dé a cada conector un signo fijo y póngalo en el margen izquierdo, donde su vista lo encuentre: ∵ porque, ∴ entonces / por lo tanto, pero como una barra vertical o \"pero\", si como \"si\" o un signo de interrogación.",
        "Al leer, empiece cada línea diciendo su conector en voz alta. La oración se reconstruye a su alrededor.",
      ],
    },
    example: {
      source: "We can't operate today because you ate breakfast, so we'll schedule you for tomorrow morning.",
      notes: "X oper. today\n∵ ate bkfst\n∴ sched. tmrw a.m.",
    },
    tip: {
      en: "Circle every link in a printed patient leaflet, then try noting the leaflet using only links and key nouns.",
      es: "Encierre en un círculo todos los conectores de un folleto para pacientes y luego anótelo usando solo conectores y sustantivos clave.",
    },
  },
  {
    slug: "negation",
    number: 4,
    title: { en: "Negation", es: "Negación" },
    summary: {
      en: "Never lose a \"no\". Mark it so it cannot be missed.",
      es: "Nunca pierda un \"no\". Márquelo para que no se pueda pasar por alto.",
    },
    body: {
      en: [
        "\"Take it with food\" and \"don't take it with food\" differ by one small word. In medicine that word can cause harm, so negation gets the strongest mark on your page.",
        "Strike through the idea you are negating, or put a large X before it. Some interpreters write \"no\" in a box. Choose one and use it every time.",
        "Watch for hidden negatives: \"without\", \"never\", \"none\", \"neither\", \"unless\", and Spanish \"sin\", \"nunca\", \"ni\", \"tampoco\".",
      ],
      es: [
        "\"Tómelo con comida\" y \"no lo tome con comida\" se diferencian en una palabra pequeña. En medicina esa palabra puede causar daño, así que la negación lleva la marca más fuerte de la página.",
        "Tache la idea que se niega o ponga una X grande delante. Algunos intérpretes escriben \"no\" dentro de un recuadro. Elija una forma y úsela siempre.",
        "Atención a las negaciones escondidas: \"sin\", \"nunca\", \"ninguno\", \"ni\", \"tampoco\", \"a menos que\", y en inglés \"without\", \"never\", \"unless\".",
      ],
    },
    example: {
      source: "Don't take this with grapefruit juice, and never take more than two tablets in a day.",
      notes: "X w/ grapefruit\nnever > 2 tab /d",
    },
    tip: {
      en: "In the drills, the notes check flags every negation you may have missed. Aim for zero.",
      es: "En los ejercicios, la revisión de notas marca cada negación que pudo haber perdido. Busque llegar a cero.",
    },
  },
  {
    slug: "emphasis",
    number: 5,
    title: { en: "Emphasis", es: "Énfasis" },
    summary: {
      en: "Show how strongly something was said, not only what was said.",
      es: "Muestre con qué fuerza se dijo algo, no solo qué se dijo.",
    },
    body: {
      en: [
        "\"It hurts\" and \"it hurts a lot\" lead to different treatment. Speakers signal degree with words like very, a little, really, extremely, and with tone.",
        "Underline once for \"very\", twice for \"extremely\". A wavy line can mean \"a little\" or \"somewhat\". Keep the scale small and consistent.",
        "Emphasis also marks what the doctor wants the patient to remember. Underline instructions the doctor repeats or stresses.",
      ],
      es: [
        "\"Me duele\" y \"me duele mucho\" llevan a tratamientos distintos. Quien habla señala el grado con palabras como muy, un poco, de verdad, muchísimo, y con el tono.",
        "Subraye una vez para \"muy\" y dos veces para \"muchísimo\". Una línea ondulada puede significar \"un poco\". Mantenga la escala pequeña y constante.",
        "El énfasis también marca lo que el médico quiere que el paciente recuerde. Subraye las indicaciones que el médico repite o recalca.",
      ],
    },
    example: {
      source: "The pain is really bad at night, but during the day it's just a little uncomfortable.",
      notes: "pain ══ nite\n| day  ~uncomf~",
    },
    tip: {
      en: "Rate pain words on a 0–3 scale as you note them: 0 none, 1 a little, 2 a lot, 3 unbearable.",
      es: "Califique las palabras de dolor de 0 a 3 al anotarlas: 0 nada, 1 un poco, 2 mucho, 3 insoportable.",
    },
  },
  {
    slug: "verticality",
    number: 6,
    title: { en: "Verticality", es: "Verticalidad" },
    summary: {
      en: "One idea per line, stepped down the page.",
      es: "Una idea por línea, en escalera hacia abajo.",
    },
    body: {
      en: [
        "Writing across the page like normal text hides the structure. Write down the page instead: subject at the left, verb a little to the right, object further right, each on its own line.",
        "Lists go one under the other, aligned. When the speaker adds something to an earlier idea, write it directly under that idea.",
        "Draw a horizontal line across the page when the speaker finishes a thought. When you read back, each block between lines is one sentence.",
      ],
      es: [
        "Escribir de lado a lado, como un texto normal, oculta la estructura. Escriba hacia abajo: el sujeto a la izquierda, el verbo un poco a la derecha, el complemento más a la derecha, cada uno en su línea.",
        "Las listas van una debajo de la otra, alineadas. Cuando quien habla agrega algo a una idea anterior, escríbalo justo debajo de esa idea.",
        "Trace una línea horizontal cuando termine una idea. Al leer, cada bloque entre líneas es una oración.",
      ],
    },
    example: {
      source: "The nurse will take your blood pressure, check your weight and ask about your allergies.",
      notes: "nurse\n   BP\n   wt\n   ? allergies\n————",
    },
    tip: {
      en: "Use the two-column page style on the pad: it forces short lines and leaves room on the right for numbers.",
      es: "Use el estilo de página de dos columnas en el bloc: obliga a escribir líneas cortas y deja espacio a la derecha para los números.",
    },
  },
  {
    slug: "shift",
    number: 7,
    title: { en: "Shift", es: "Desplazamiento" },
    summary: {
      en: "Show who is speaking and when the topic or time changes.",
      es: "Muestre quién habla y cuándo cambia el tema o el tiempo.",
    },
    body: {
      en: [
        "In a medical encounter the speaker changes often, and within one turn the time frame moves: what happened, what is happening, what will happen. Mark these shifts so you use the right person and tense.",
        "Start each turn with a speaker mark (D for doctor, P for patient, N for nurse). Mark time with a small sign before the verb: a backward arrow for past, an arrow forward for future.",
        "Remember you interpret in the first person. Your speaker mark tells you whose \"I\" you are voicing.",
      ],
      es: [
        "En una consulta médica cambia con frecuencia quién habla, y dentro de un mismo turno cambia el tiempo: lo que pasó, lo que pasa, lo que pasará. Marque esos cambios para usar la persona y el tiempo verbal correctos.",
        "Empiece cada turno con una marca del hablante (D médico, P paciente, E enfermera). Marque el tiempo con un signo antes del verbo: flecha hacia atrás para el pasado, flecha hacia adelante para el futuro.",
        "Recuerde que interpreta en primera persona. La marca del hablante le dice de quién es el \"yo\" que usted está diciendo.",
      ],
    },
    example: {
      source: "Patient: I had the same pain last year, and they told me I'll need surgery eventually.",
      notes: "P:\n  ← same pain  last yr\n  ← told me\n      → need surg.",
    },
    tip: {
      en: "Before reading back, glance at the left margin: the speaker and time marks tell you how to start.",
      es: "Antes de leer, mire el margen izquierdo: las marcas de hablante y de tiempo le dicen cómo empezar.",
    },
  },
  {
    slug: "medical-symbols",
    number: 8,
    title: { en: "Symbols for symptoms, body parts, time and frequency", es: "Símbolos para síntomas, partes del cuerpo, tiempo y frecuencia" },
    summary: {
      en: "A small, stable set of pictures for what comes up in every visit.",
      es: "Un conjunto pequeño y estable de dibujos para lo que aparece en cada consulta.",
    },
    body: {
      en: [
        "Some ideas come up in almost every encounter: pain, fever, swelling, heart, lungs, stomach, morning, night, every day, twice a day. A simple drawing is faster than any word.",
        "Good symbols are quick (one or two strokes), clear (you cannot confuse two of them) and meaningful to you. A heart shape for heart, a lightning bolt for pain, a thermometer line for fever, a sun and a moon for morning and night.",
        "Start with about fifteen symbols. Add new ones slowly and only when you have used the old ones until they are automatic. Save them in your symbol bank and drill them.",
      ],
      es: [
        "Algunas ideas aparecen en casi todas las consultas: dolor, fiebre, hinchazón, corazón, pulmones, estómago, mañana, noche, todos los días, dos veces al día. Un dibujo simple es más rápido que cualquier palabra.",
        "Un buen símbolo es rápido (uno o dos trazos), claro (no se confunde con otro) y significativo para usted. Un corazón para el corazón, un rayo para el dolor, una línea de termómetro para la fiebre, un sol y una luna para la mañana y la noche.",
        "Empiece con unos quince símbolos. Agregue nuevos poco a poco, y solo cuando use los anteriores sin pensar. Guárdelos en su banco de símbolos y practíquelos.",
      ],
    },
    example: {
      source: "The chest pain gets worse at night and you've had a fever for three days.",
      notes: "⚡ chest ↑ ☾\nfever 3d",
    },
    tip: {
      en: "Draw each new symbol ten times on the pad, then save it to your bank with the select tool.",
      es: "Dibuje cada símbolo nuevo diez veces en el bloc y luego guárdelo en su banco con la herramienta de selección.",
    },
  },
  {
    slug: "numbers-spot",
    number: 9,
    title: { en: "A fixed spot for numbers, doses and dates", es: "Un lugar fijo para números, dosis y fechas" },
    summary: {
      en: "Numbers always go in the same place, so you never hunt for them.",
      es: "Los números van siempre en el mismo lugar, para no tener que buscarlos.",
    },
    body: {
      en: [
        "Numbers are where interpreters make the most dangerous errors. Doses, frequencies, dates, blood pressure readings and lab values must come out exactly as they went in.",
        "Reserve the right-hand edge of the page (or the right column of a two-column page) for numbers. Write the number and its unit together: 500 mg, 3×/d, 10 d, 140/90.",
        "When you read back, check the number column before you speak the sentence it belongs to. If a number is unclear, ask for repetition: it is professional, not a failure.",
      ],
      es: [
        "Los números son donde los intérpretes cometen los errores más peligrosos. Dosis, frecuencias, fechas, presión arterial y valores de laboratorio deben salir exactamente como entraron.",
        "Reserve el borde derecho de la página (o la columna derecha de una página de dos columnas) para los números. Escriba el número con su unidad: 500 mg, 3×/d, 10 d, 140/90.",
        "Al leer, revise la columna de números antes de decir la oración a la que pertenecen. Si un número no está claro, pida que lo repitan: es profesional, no un fracaso.",
      ],
    },
    example: {
      source: "Take 500 milligrams three times a day for ten days, starting tonight.",
      notes: "take            | 500 mg\n                | 3×/d\n  for           | 10 d\n  start ☾ today |",
    },
    tip: {
      en: "Play Catch the dose daily. Your goal is every field right on the first listen.",
      es: "Juegue Atrape la dosis a diario. La meta es acertar todos los campos a la primera.",
    },
  },
  {
    slug: "symbol-bank",
    number: 10,
    title: { en: "Building your personal symbol bank", es: "Cómo crear su banco personal de símbolos" },
    summary: {
      en: "Your symbols, saved, reviewed and improved over time.",
      es: "Sus símbolos, guardados, repasados y mejorados con el tiempo.",
    },
    body: {
      en: [
        "A symbol only helps if it comes to your hand without thinking. That takes repetition, so InterPuente keeps a bank of your own symbols and schedules them for review like flashcards.",
        "To add one, draw it on the pad, choose the select tool, drag a box around it and save it with its meaning. You can also add symbols directly in the symbol bank.",
        "Review regularly. If you keep failing a symbol, it is probably too complex or too similar to another one: redraw it simpler.",
      ],
      es: [
        "Un símbolo solo ayuda si le sale a la mano sin pensar. Eso requiere repetición, por eso InterPuente guarda un banco con sus propios símbolos y los programa para repasarlos como tarjetas.",
        "Para agregar uno, dibújelo en el bloc, elija la herramienta de selección, enmárquelo con un recuadro y guárdelo con su significado. También puede agregar símbolos directamente en el banco de símbolos.",
        "Repase con regularidad. Si falla una y otra vez con un símbolo, probablemente es demasiado complejo o se parece mucho a otro: vuelva a dibujarlo más simple.",
      ],
    },
    example: {
      source: "(Your bank) heart · pain · fever · night · every day · because · not",
      notes: "♡  ⚡  🌡  ☾  /d  ∵  X",
    },
    tip: {
      en: "Run the symbol drill for five minutes before every note-taking session.",
      es: "Haga el ejercicio de símbolos cinco minutos antes de cada sesión de toma de notas.",
    },
  },
];

export function lessonBySlug(slug: string): Lesson | undefined {
  return LESSONS.find((l) => l.slug === slug);
}
