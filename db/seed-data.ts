/**
 * Seed content for InterPuente. All text is original, written for this app.
 * Nothing here is copied from NBCMI, CCHI, published glossaries or course books.
 * TODO(marvin): review all seed content for accuracy and tone before colleagues use it.
 */
import type { ScenarioLine, TermVariants } from "./schema";
import { extraExamItems, oralMockScenarios } from "./seed-exam";

export type SeedTerm = {
  english: string;
  spanish: string;
  definition: string;
  exampleEn: string;
  exampleEs: string;
  bodySystem: string;
  specialty: string;
  level: 1 | 2;
  isFalseCognate?: boolean;
  isAbbreviation?: boolean;
  variants?: TermVariants;
};

export const seedTerms: SeedTerm[] = [
  // ---------- Level 1: the body by system ----------
  { english: "heart", spanish: "corazón", definition: "The muscular organ that pumps blood through the body.", exampleEn: "Your heart is beating a little fast today.", exampleEs: "Su corazón está latiendo un poco rápido hoy.", bodySystem: "cardiovascular", specialty: "anatomy", level: 1 },
  { english: "artery", spanish: "arteria", definition: "A blood vessel that carries blood away from the heart.", exampleEn: "We will check the artery in your neck with an ultrasound.", exampleEs: "Vamos a revisar la arteria de su cuello con un ultrasonido.", bodySystem: "cardiovascular", specialty: "anatomy", level: 1 },
  { english: "vein", spanish: "vena", definition: "A blood vessel that carries blood back to the heart.", exampleEn: "The nurse will draw blood from a vein in your arm.", exampleEs: "La enfermera le sacará sangre de una vena del brazo.", bodySystem: "cardiovascular", specialty: "anatomy", level: 1 },
  { english: "lungs", spanish: "pulmones", definition: "The two organs in the chest that bring oxygen into the body.", exampleEn: "Take a deep breath so I can listen to your lungs.", exampleEs: "Respire hondo para que pueda escuchar sus pulmones.", bodySystem: "respiratory", specialty: "anatomy", level: 1 },
  { english: "throat", spanish: "garganta", definition: "The passage at the back of the mouth that leads to the airway and food pipe.", exampleEn: "Does your throat hurt when you swallow?", exampleEs: "¿Le duele la garganta cuando traga?", bodySystem: "respiratory", specialty: "anatomy", level: 1 },
  { english: "chest", spanish: "pecho", definition: "The front of the body between the neck and the belly.", exampleEn: "Point to where you feel the pressure in your chest.", exampleEs: "Señale dónde siente la presión en el pecho.", bodySystem: "general", specialty: "anatomy", level: 1 },
  { english: "stomach", spanish: "estómago", definition: "The organ where food goes after you swallow it.", exampleEn: "Did you eat anything that upset your stomach?", exampleEs: "¿Comió algo que le cayó mal al estómago?", bodySystem: "digestive", specialty: "anatomy", level: 1 },
  { english: "belly", spanish: "abdomen", definition: "The front of the body between the chest and the hips.", exampleEn: "I'm going to press gently on your belly.", exampleEs: "Voy a presionarle suavemente el abdomen.", bodySystem: "digestive", specialty: "anatomy", level: 1, variants: { regional: { mexican: "panza", caribbean: "barriga" }, es: ["vientre", "barriga"] } },
  { english: "liver", spanish: "hígado", definition: "A large organ on the right side of the belly that cleans the blood and helps digestion.", exampleEn: "This blood test shows how well your liver is working.", exampleEs: "Este análisis de sangre muestra qué tan bien funciona su hígado.", bodySystem: "digestive", specialty: "anatomy", level: 1 },
  { english: "intestines", spanish: "intestinos", definition: "The long tube that digests food after it leaves the stomach.", exampleEn: "The scan showed some swelling in your intestines.", exampleEs: "El estudio mostró algo de inflamación en sus intestinos.", bodySystem: "digestive", specialty: "anatomy", level: 1, variants: { es: ["tripas"] } },
  { english: "kidney", spanish: "riñón", definition: "One of two organs that filter the blood and make urine.", exampleEn: "Your kidneys are not filtering as well as before.", exampleEs: "Sus riñones no están filtrando tan bien como antes.", bodySystem: "urinary", specialty: "anatomy", level: 1 },
  { english: "bladder", spanish: "vejiga", definition: "The organ that stores urine until you go to the bathroom.", exampleEn: "Do you feel like your bladder is not fully empty?", exampleEs: "¿Siente que la vejiga no se le vacía por completo?", bodySystem: "urinary", specialty: "anatomy", level: 1 },
  { english: "kidney stone", spanish: "cálculo renal", definition: "A small hard mass that forms in the kidney and can cause sharp pain.", exampleEn: "The pain in your side may be from a kidney stone.", exampleEs: "El dolor en el costado puede ser por un cálculo renal.", bodySystem: "urinary", specialty: "urology", level: 1, variants: { es: ["piedra en el riñón"] } },
  { english: "brain", spanish: "cerebro", definition: "The organ inside the skull that controls thinking, movement and the senses.", exampleEn: "We need an image of your brain to rule out bleeding.", exampleEs: "Necesitamos una imagen de su cerebro para descartar un sangrado.", bodySystem: "nervous", specialty: "anatomy", level: 1 },
  { english: "spine", spanish: "columna vertebral", definition: "The column of small bones that runs down the middle of the back.", exampleEn: "The fall may have hurt your spine, so please don't move.", exampleEs: "La caída pudo haberle lastimado la columna vertebral, así que no se mueva, por favor.", bodySystem: "musculoskeletal", specialty: "anatomy", level: 1, variants: { en: ["backbone"], es: ["espina dorsal"] } },
  { english: "bone", spanish: "hueso", definition: "The hard tissue that forms the skeleton.", exampleEn: "The X-ray shows the bone is not broken.", exampleEs: "La radiografía muestra que el hueso no está roto.", bodySystem: "musculoskeletal", specialty: "anatomy", level: 1 },
  { english: "muscle", spanish: "músculo", definition: "Tissue that tightens and relaxes to move the body.", exampleEn: "You may have pulled a muscle in your back.", exampleEs: "Puede que se haya jalado un músculo de la espalda.", bodySystem: "musculoskeletal", specialty: "anatomy", level: 1, variants: { regional: { caribbean: "se haya halado un músculo" } } },
  { english: "joint", spanish: "articulación", definition: "A place where two bones meet, like the knee or elbow.", exampleEn: "Which joints are stiff in the morning?", exampleEs: "¿Qué articulaciones tiene rígidas por la mañana?", bodySystem: "musculoskeletal", specialty: "anatomy", level: 1, variants: { es: ["coyuntura"] } },
  { english: "skin", spanish: "piel", definition: "The outer covering of the body.", exampleEn: "Has the skin around the cut turned red or warm?", exampleEs: "¿La piel alrededor de la cortada se ha puesto roja o caliente?", bodySystem: "integumentary", specialty: "dermatology", level: 1 },
  { english: "pancreas", spanish: "páncreas", definition: "An organ behind the stomach that makes insulin and digestive juices.", exampleEn: "Your pancreas does not make enough insulin.", exampleEs: "Su páncreas no produce suficiente insulina.", bodySystem: "endocrine", specialty: "anatomy", level: 1 },
  { english: "thyroid", spanish: "tiroides", definition: "A gland in the front of the neck that controls how the body uses energy.", exampleEn: "Your tiredness could be related to your thyroid.", exampleEs: "Su cansancio podría estar relacionado con la tiroides.", bodySystem: "endocrine", specialty: "endocrinology", level: 1 },

  // ---------- Level 2: symptoms and conditions ----------
  { english: "high blood pressure", spanish: "presión arterial alta", definition: "When the force of blood against the artery walls stays too high.", exampleEn: "High blood pressure often has no symptoms.", exampleEs: "La presión arterial alta muchas veces no da síntomas.", bodySystem: "cardiovascular", specialty: "cardiology", level: 2, variants: { en: ["hypertension"], es: ["hipertensión", "presión alta"] } },
  { english: "shortness of breath", spanish: "falta de aire", definition: "Feeling that you cannot get enough air.", exampleEn: "Do you get short of breath when you climb stairs?", exampleEs: "¿Le falta el aire cuando sube escaleras?", bodySystem: "respiratory", specialty: "pulmonology", level: 2, variants: { es: ["dificultad para respirar"] } },
  { english: "cough", spanish: "tos", definition: "A sudden push of air out of the lungs to clear the airway.", exampleEn: "Is your cough dry, or are you bringing up mucus?", exampleEs: "¿Su tos es seca o le sale flema?", bodySystem: "respiratory", specialty: "general", level: 2 },
  { english: "fever", spanish: "fiebre", definition: "A body temperature higher than normal, often a sign of infection.", exampleEn: "Has your child had a fever in the last two days?", exampleEs: "¿Su hijo ha tenido fiebre en los últimos dos días?", bodySystem: "immune", specialty: "general", level: 2, variants: { es: ["calentura"] } },
  { english: "flu", spanish: "gripe", definition: "A contagious viral illness with fever, aches and cough.", exampleEn: "You should get the flu shot every fall.", exampleEs: "Debería ponerse la vacuna contra la gripe cada otoño.", bodySystem: "respiratory", specialty: "general", level: 2, variants: { en: ["influenza"], regional: { mexican: "gripa", caribbean: "monga" } } },
  { english: "dizziness", spanish: "mareo", definition: "Feeling lightheaded, unsteady or like the room is spinning.", exampleEn: "When did the dizziness start?", exampleEs: "¿Cuándo empezó el mareo?", bodySystem: "nervous", specialty: "general", level: 2 },
  { english: "nausea", spanish: "náuseas", definition: "Feeling that you are about to vomit.", exampleEn: "This medicine can cause nausea, so take it with food.", exampleEs: "Este medicamento puede causar náuseas, así que tómelo con comida.", bodySystem: "digestive", specialty: "general", level: 2, variants: { es: ["ganas de vomitar"] } },
  { english: "seizure", spanish: "convulsión", definition: "A burst of abnormal brain activity that can cause shaking or loss of awareness.", exampleEn: "How long did the seizure last?", exampleEs: "¿Cuánto tiempo duró la convulsión?", bodySystem: "nervous", specialty: "neurology", level: 2, variants: { es: ["ataque"] } },
  { english: "swelling", spanish: "hinchazón", definition: "An area of the body that becomes larger, often from fluid or inflammation.", exampleEn: "Keep your leg raised to bring the swelling down.", exampleEs: "Mantenga la pierna en alto para que baje la hinchazón.", bodySystem: "general", specialty: "general", level: 2, variants: { es: ["inflamación"] } },
  { english: "rash", spanish: "sarpullido", definition: "An area of irritated or bumpy skin, sometimes itchy.", exampleEn: "The rash started after you began the new antibiotic?", exampleEs: "¿El sarpullido empezó después de comenzar el antibiótico nuevo?", bodySystem: "integumentary", specialty: "dermatology", level: 2, variants: { es: ["erupción", "ronchas"], regional: { mexican: "salpullido" } } },
  { english: "bruise", spanish: "moretón", definition: "A dark mark on the skin caused by bleeding under it after an injury.", exampleEn: "Do you bruise easily?", exampleEs: "¿Le salen moretones con facilidad?", bodySystem: "integumentary", specialty: "general", level: 2, variants: { regional: { caribbean: "morado" } } },

  // ---------- Level 2: false cognates ----------
  { english: "constipated", spanish: "estreñido", definition: "Having trouble passing stool. Careful: “constipado” usually means having a cold or a stuffy nose.", exampleEn: "Have you been constipated since starting the pain pills?", exampleEs: "¿Ha estado estreñido desde que empezó las pastillas para el dolor?", bodySystem: "digestive", specialty: "general", level: 2, isFalseCognate: true },
  { english: "embarrassed", spanish: "avergonzado", definition: "Feeling ashamed or self-conscious. Careful: “embarazada” means pregnant.", exampleEn: "There is no need to feel embarrassed about these questions.", exampleEs: "No tiene por qué sentirse avergonzada por estas preguntas.", bodySystem: "general", specialty: "communication", level: 2, isFalseCognate: true, variants: { es: ["avergonzada", "apenado"] } },
  { english: "intoxicated", spanish: "ebrio", definition: "Drunk from alcohol. Careful: “intoxicado” usually means poisoned.", exampleEn: "Was the driver intoxicated at the time of the crash?", exampleEs: "¿El conductor estaba ebrio al momento del choque?", bodySystem: "general", specialty: "emergency", level: 2, isFalseCognate: true, variants: { es: ["borracho", "en estado de ebriedad"] } },
  { english: "injury", spanish: "lesión", definition: "Physical harm to the body. Careful: “injuria” means an insult.", exampleEn: "Tell me how the injury happened.", exampleEs: "Dígame cómo ocurrió la lesión.", bodySystem: "general", specialty: "emergency", level: 2, isFalseCognate: true, variants: { es: ["herida"] } },
  { english: "preservative", spanish: "conservante", definition: "A substance added to keep food or medicine from spoiling. Careful: “preservativo” means condom.", exampleEn: "This eye drop has no preservatives.", exampleEs: "Estas gotas para los ojos no tienen conservantes.", bodySystem: "general", specialty: "pharmacy", level: 2, isFalseCognate: true },
  { english: "sane", spanish: "cuerdo", definition: "Of sound mind. Careful: “sano” means healthy.", exampleEn: "The evaluation is not about whether you are sane.", exampleEs: "La evaluación no es para saber si usted está cuerdo.", bodySystem: "nervous", specialty: "psychiatry", level: 2, isFalseCognate: true },

  // ---------- Level 2: abbreviations ----------
  { english: "BP", spanish: "PA", definition: "Blood pressure: the force of blood against the artery walls.", exampleEn: "Her BP is 150 over 95.", exampleEs: "Su PA es de 150 sobre 95.", bodySystem: "cardiovascular", specialty: "vital signs", level: 2, isAbbreviation: true, variants: { expansion_en: "blood pressure", expansion_es: "presión arterial" } },
  { english: "HR", spanish: "FC", definition: "Heart rate: the number of heartbeats per minute.", exampleEn: "HR is 110 and regular.", exampleEs: "La FC es de 110 y regular.", bodySystem: "cardiovascular", specialty: "vital signs", level: 2, isAbbreviation: true, variants: { expansion_en: "heart rate", expansion_es: "frecuencia cardíaca" } },
  { english: "PRN", spanish: "según sea necesario", definition: "As needed: take only when you need it, not on a fixed schedule.", exampleEn: "Take one tablet PRN for pain, up to three a day.", exampleEs: "Tome una tableta según sea necesario para el dolor, hasta tres al día.", bodySystem: "general", specialty: "pharmacy", level: 2, isAbbreviation: true, variants: { expansion_en: "as needed (pro re nata)", expansion_es: "según sea necesario" } },
  { english: "NPO", spanish: "nada por la boca", definition: "Nothing by mouth: no food or drink, usually before a procedure.", exampleEn: "You will be NPO after midnight before surgery.", exampleEs: "No podrá comer ni beber nada después de la medianoche antes de la cirugía.", bodySystem: "general", specialty: "surgery", level: 2, isAbbreviation: true, variants: { expansion_en: "nothing by mouth (nil per os)", expansion_es: "nada por la boca; ayuno" } },
  { english: "BID", spanish: "dos veces al día", definition: "Twice a day.", exampleEn: "Take this antibiotic BID for ten days.", exampleEs: "Tome este antibiótico dos veces al día durante diez días.", bodySystem: "general", specialty: "pharmacy", level: 2, isAbbreviation: true, variants: { expansion_en: "twice a day (bis in die)", expansion_es: "dos veces al día" } },
  { english: "ER", spanish: "sala de emergencias", definition: "Emergency room: the hospital area for urgent care.", exampleEn: "If the pain gets worse, go to the ER.", exampleEs: "Si el dolor empeora, vaya a la sala de emergencias.", bodySystem: "general", specialty: "emergency", level: 2, isAbbreviation: true, variants: { expansion_en: "emergency room", expansion_es: "sala de emergencias; urgencias" } },

  // ---------- Level 2: drugs and procedures ----------
  { english: "ibuprofen", spanish: "ibuprofeno", definition: "An over-the-counter medicine for pain, fever and inflammation.", exampleEn: "Do not take ibuprofen on an empty stomach.", exampleEs: "No tome ibuprofeno con el estómago vacío.", bodySystem: "general", specialty: "pharmacy", level: 2 },
  { english: "acetaminophen", spanish: "acetaminofén", definition: "An over-the-counter medicine for pain and fever.", exampleEn: "Do not take more than the dose on the label of acetaminophen.", exampleEs: "No tome más acetaminofén que la dosis indicada en la etiqueta.", bodySystem: "general", specialty: "pharmacy", level: 2, variants: { es: ["paracetamol"] } },
  { english: "blood test", spanish: "análisis de sangre", definition: "A test done on a sample of blood taken from a vein.", exampleEn: "Don't eat anything before your blood test tomorrow.", exampleEs: "No coma nada antes de su análisis de sangre mañana.", bodySystem: "general", specialty: "laboratory", level: 2, variants: { es: ["examen de sangre"] } },
  { english: "X-ray", spanish: "radiografía", definition: "A picture of the inside of the body, often used to look at bones.", exampleEn: "We'll take an X-ray of your wrist.", exampleEs: "Le vamos a tomar una radiografía de la muñeca.", bodySystem: "general", specialty: "radiology", level: 2, variants: { es: ["rayos X", "placa"] } },
  { english: "stitches", spanish: "puntos", definition: "Thread used to close a cut in the skin.", exampleEn: "Come back in ten days to have the stitches removed.", exampleEs: "Regrese en diez días para que le quiten los puntos.", bodySystem: "integumentary", specialty: "emergency", level: 2, variants: { es: ["puntadas", "puntos de sutura"] } },
  { english: "IV fluids", spanish: "líquidos por vía intravenosa", definition: "Fluids given directly into a vein through a thin tube.", exampleEn: "You are dehydrated, so we will give you IV fluids.", exampleEs: "Está deshidratado, así que le vamos a poner líquidos por vía intravenosa.", bodySystem: "general", specialty: "emergency", level: 2, variants: { es: ["suero"] } },
];

export type SeedScenario = {
  title: string;
  type: "dialogue" | "sight_translation" | "ethics";
  level: number;
  setting: string;
  regionalVariant: string | null;
  lines: ScenarioLine[];
};

type EthicsCase = {
  title: string;
  setting: string;
  situation: [string, string];
  best: [string, string];
  others: [string, string][];
  explanation: [string, string];
};

/**
 * Ethics scenarios are stored as scenario lines with fixed speakers:
 * "Situation", one "Best action", several "Other action", and "Explanation".
 * text is English; reference_translation is the Spanish version.
 */
function ethicsScenarios(): SeedScenario[] {
  const line = (speaker: string, [en, es]: [string, string]): ScenarioLine => ({
    speaker,
    language: "en",
    text: en,
    reference_translation: es,
  });
  return ETHICS_CASES.map((c) => ({
    title: c.title,
    type: "ethics",
    level: 1,
    setting: c.setting,
    regionalVariant: null,
    lines: [
      line("Situation", c.situation),
      line("Best action", c.best),
      ...c.others.map((o) => line("Other action", o)),
      line("Explanation", c.explanation),
    ],
  }));
}

const ETHICS_CASES: EthicsCase[] = [
  {
    title: "A relative asks for the results",
    setting: "Clinic waiting room, after an appointment",
    situation: [
      "After an appointment you interpreted, the patient's adult daughter stops you in the waiting room and asks what the doctor said about her mother's biopsy. The patient is not with her.",
      "Después de una cita que usted interpretó, la hija adulta de la paciente lo detiene en la sala de espera y le pregunta qué dijo el médico sobre la biopsia de su madre. La paciente no está con ella.",
    ],
    best: [
      "Politely explain that you cannot share anything from the session and suggest she speak with her mother or the care team.",
      "Explicarle con cortesía que no puede compartir nada de la consulta y sugerirle que hable con su madre o con el equipo médico.",
    ],
    others: [
      ["Give her a short, general summary so she can support her mother.", "Darle un resumen breve y general para que pueda apoyar a su madre."],
      ["Tell her the results are good news, since they were.", "Decirle que los resultados son buenas noticias, ya que lo fueron."],
      ["Take her to the doctor and interpret while the doctor decides what to share.", "Llevarla con el médico e interpretar mientras el médico decide qué compartir."],
    ],
    explanation: [
      "Everything said in an encounter is confidential. Only the patient or the care team, following their own rules, can decide what to share with family.",
      "Todo lo dicho en una consulta es confidencial. Solo la paciente o el equipo médico, según sus propias normas, pueden decidir qué compartir con la familia.",
    ],
  },
  {
    title: "The patient asks for your advice",
    setting: "Exam room, the doctor has stepped out",
    situation: [
      "The doctor leaves the room for a moment. The patient turns to you and asks: \"Between us, would you have this surgery if you were me?\"",
      "El médico sale un momento de la sala. El paciente se vuelve hacia usted y le pregunta: \"Entre nosotros, ¿usted se haría esta cirugía si fuera yo?\"",
    ],
    best: [
      "Say kindly that you cannot give advice, and offer to help the patient ask the doctor that question when they return.",
      "Decirle con amabilidad que no puede dar consejos y ofrecerle ayuda para hacerle esa pregunta al médico cuando regrese.",
    ],
    others: [
      ["Share your honest opinion, since the doctor is not in the room.", "Dar su opinión sincera, ya que el médico no está en la sala."],
      ["Tell the patient about a relative who had the same surgery.", "Contarle al paciente sobre un familiar que tuvo la misma cirugía."],
      ["Stay silent and look at your phone until the doctor returns.", "Quedarse en silencio y mirar el teléfono hasta que regrese el médico."],
    ],
    explanation: [
      "Interpreters do not give medical advice or personal opinions. Redirecting the question to the provider respects the patient and keeps your role clear.",
      "Los intérpretes no dan consejos médicos ni opiniones personales. Redirigir la pregunta al proveedor respeta al paciente y mantiene claro su papel.",
    ],
  },
  {
    title: "You know the patient",
    setting: "Hospital admission",
    situation: [
      "You arrive for an assignment and recognize the patient: she is your neighbor and a friend of your family.",
      "Llega a un servicio y reconoce a la paciente: es su vecina y amiga de su familia.",
    ],
    best: [
      "Tell the staff and the patient about the relationship and let them decide whether to use another interpreter.",
      "Informar al personal y a la paciente sobre la relación y dejar que decidan si usan a otro intérprete.",
    ],
    others: [
      ["Interpret without saying anything; you can stay neutral.", "Interpretar sin decir nada; usted puede mantenerse neutral."],
      ["Leave without explanation so nobody feels uncomfortable.", "Irse sin dar explicaciones para que nadie se sienta incómodo."],
      ["Interpret, then reassure her later that you will keep her secrets.", "Interpretar y después asegurarle que guardará sus secretos."],
    ],
    explanation: [
      "A personal relationship is a possible conflict of interest. Disclosing it lets the patient and the team choose freely.",
      "Una relación personal es un posible conflicto de intereses. Declararla permite que la paciente y el equipo decidan libremente.",
    ],
  },
  {
    title: "A term you don't know",
    setting: "Specialist consultation",
    situation: [
      "The cardiologist uses a term you have never heard and you are not sure how to render it.",
      "El cardiólogo usa un término que usted nunca ha oído y no está seguro de cómo interpretarlo.",
    ],
    best: [
      "Tell both parties you are asking for clarification, then ask the cardiologist to explain the term.",
      "Avisar a ambas partes que va a pedir una aclaración y luego pedirle al cardiólogo que explique el término.",
    ],
    others: [
      ["Guess the closest word and keep going so the visit isn't interrupted.", "Adivinar la palabra más parecida y seguir para no interrumpir la consulta."],
      ["Skip the term; the rest of the sentence is clear enough.", "Omitir el término; el resto de la oración se entiende bastante."],
      ["Look it up on your phone in silence while the doctor waits.", "Buscarlo en el teléfono en silencio mientras el médico espera."],
    ],
    explanation: [
      "Accuracy comes first. Interrupting transparently to clarify is better than guessing or omitting, and both parties should know why you intervened.",
      "La exactitud es lo primero. Interrumpir de forma transparente para aclarar es mejor que adivinar u omitir, y ambas partes deben saber por qué intervino.",
    ],
  },
  {
    title: "A cultural misunderstanding",
    setting: "Pediatric visit",
    situation: [
      "The mother says she treated her baby's \"empacho\" at home. The pediatrician clearly doesn't understand and starts to move on.",
      "La madre dice que le curó el \"empacho\" al bebé en casa. Es evidente que el pediatra no entiende y empieza a cambiar de tema.",
    ],
    best: [
      "Interpret what was said, then tell both parties that the term may need explaining and suggest the pediatrician ask the mother about it.",
      "Interpretar lo que se dijo y luego avisar a ambas partes que el término quizá necesite explicación, y sugerir que el pediatra le pregunte a la madre.",
    ],
    others: [
      ["Explain the home remedy to the doctor yourself in detail.", "Explicarle usted mismo al médico el remedio casero en detalle."],
      ["Leave it out; folk illnesses are not medically relevant.", "No mencionarlo; las enfermedades populares no son relevantes para la medicina."],
      ["Tell the mother privately that she should not use home remedies.", "Decirle a la madre en privado que no debe usar remedios caseros."],
    ],
    explanation: [
      "As a cultural mediator you flag a possible misunderstanding and help the parties talk to each other directly. You don't take over the explanation or judge the practice.",
      "Como mediador cultural, usted señala un posible malentendido y ayuda a que las partes hablen entre sí. No se apropia de la explicación ni juzga la práctica.",
    ],
  },
];

export const seedScenarios: SeedScenario[] = [
  {
    title: "Chest pain at triage",
    type: "dialogue",
    level: 4,
    setting: "Emergency department triage",
    regionalVariant: "mexican",
    lines: [
      { speaker: "Nurse", language: "en", text: "Hi, I'm the triage nurse. What brings you in tonight?", reference_translation: "Hola, soy la enfermera de triaje. ¿Qué lo trae por aquí esta noche?" },
      { speaker: "Patient", language: "es", text: "Me empezó un dolor en el pecho hace como una hora, mientras cenaba.", reference_translation: "I started having chest pain about an hour ago, while I was eating dinner." },
      { speaker: "Nurse", language: "en", text: "Does the pain spread to your arm, jaw or back?", reference_translation: "¿El dolor se le corre al brazo, a la mandíbula o a la espalda?" },
      { speaker: "Patient", language: "es", text: "Sí, al brazo izquierdo. Y me siento un poco mareado.", reference_translation: "Yes, to my left arm. And I feel a little dizzy." },
      { speaker: "Nurse", language: "en", text: "Do you take any medicines for blood pressure or for your heart?", reference_translation: "¿Toma algún medicamento para la presión o para el corazón?" },
      { speaker: "Patient", language: "es", text: "Tomo losartán, cincuenta miligramos, una vez al día.", reference_translation: "I take losartan, fifty milligrams, once a day." },
    ],
  },
  {
    title: "Discharge instructions after stitches",
    type: "sight_translation",
    level: 3,
    setting: "Urgent care discharge form",
    regionalVariant: null,
    lines: [
      { speaker: "Form", language: "en", text: "Keep the wound clean and dry for the first 24 hours.", reference_translation: "Mantenga la herida limpia y seca durante las primeras 24 horas." },
      { speaker: "Form", language: "en", text: "After 24 hours, you may shower. Gently pat the area dry. Do not soak it in a bath or pool.", reference_translation: "Después de 24 horas, puede bañarse en la regadera. Seque la zona con toquecitos suaves. No la sumerja en una tina ni en una piscina." },
      { speaker: "Form", language: "en", text: "Return in 10 days to have your stitches removed.", reference_translation: "Regrese en 10 días para que le quiten los puntos." },
      { speaker: "Form", language: "en", text: "Seek care right away if you notice redness that spreads, pus, or a fever over 100.4°F.", reference_translation: "Busque atención de inmediato si nota enrojecimiento que se extiende, pus o fiebre de más de 100.4 °F." },
    ],
  },
  ...ethicsScenarios(),
  {
    title: "Prescription label: blood thinner",
    type: "sight_translation",
    level: 3,
    setting: "Pharmacy label and leaflet",
    regionalVariant: null,
    lines: [
      { speaker: "Form", language: "en", text: "Warfarin 5 mg tablets. Take one tablet by mouth once a day in the evening.", reference_translation: "Warfarina, tabletas de 5 mg. Tome una tableta por vía oral una vez al día, en la noche." },
      { speaker: "Form", language: "en", text: "Do not take aspirin or ibuprofen unless your doctor tells you to.", reference_translation: "No tome aspirina ni ibuprofeno a menos que su médico se lo indique." },
      { speaker: "Form", language: "en", text: "Keep your diet steady. Large changes in leafy green vegetables can change how this medicine works.", reference_translation: "Mantenga una alimentación constante. Los cambios grandes en la cantidad de verduras de hoja verde pueden cambiar el efecto de este medicamento." },
      { speaker: "Form", language: "en", text: "Call your doctor right away if you have unusual bleeding, black stools, or a severe headache.", reference_translation: "Llame a su médico de inmediato si tiene un sangrado fuera de lo normal, heces negras o un dolor de cabeza fuerte." },
    ],
  },
  {
    title: "Follow-up for high blood pressure",
    type: "dialogue",
    level: 4,
    setting: "Primary care clinic",
    regionalVariant: "caribbean",
    lines: [
      { speaker: "Doctor", language: "en", text: "Your blood pressure today is 150 over 95, which is still high.", reference_translation: "Su presión hoy está en 150 sobre 95, que todavía está alta." },
      { speaker: "Patient", language: "es", text: "Es que a veces se me olvida tomarme la pastilla por la mañana.", reference_translation: "The thing is, sometimes I forget to take my pill in the morning." },
      { speaker: "Doctor", language: "en", text: "Try keeping the pill bottle next to your toothbrush, so you see it every morning.", reference_translation: "Trate de dejar el frasco de pastillas al lado del cepillo de dientes, para que lo vea todas las mañanas." },
      { speaker: "Patient", language: "es", text: "Está bien. ¿Y puedo seguir comiendo con sal?", reference_translation: "Okay. And can I keep eating salty food?" },
      { speaker: "Doctor", language: "en", text: "Cut down on salt as much as you can, and come back in four weeks so we can check it again.", reference_translation: "Reduzca la sal todo lo que pueda y regrese en cuatro semanas para volver a revisarla." },
    ],
  },
  ...oralMockScenarios,
];

export type SeedExamItem = {
  domain: "medical_knowledge" | "ethics" | "roles_culture_legislation";
  question: string;
  options: string[];
  answerIndex: number;
  explanation: string;
};

/**
 * The written mock bank: 33 medical knowledge, 9 ethics, 13 roles/culture/legislation,
 * enough to draw a full 51-question mock by domain weight.
 */
export const seedExamItems: SeedExamItem[] = [
  {
    domain: "medical_knowledge",
    question: "A patient tells you she has “acidez” after meals. Which English term is the best match?",
    options: ["Heartburn", "Acid reflux test", "Stomach ulcer", "Vomiting"],
    answerIndex: 0,
    explanation: "“Acidez” describes a burning feeling behind the breastbone, which English speakers call heartburn.",
  },
  {
    domain: "medical_knowledge",
    question: "Which organ filters the blood and produces urine?",
    options: ["Liver", "Kidney", "Spleen", "Pancreas"],
    answerIndex: 1,
    explanation: "The kidneys filter waste from the blood and produce urine.",
  },
  {
    domain: "medical_knowledge",
    question: "A prescription label says to take a medicine “PRN.” What does this mean?",
    options: ["Every night at bedtime", "By mouth", "Only as needed", "Twice a day"],
    answerIndex: 2,
    explanation: "PRN (pro re nata) means the medicine is taken only when needed, not on a fixed schedule.",
  },
  {
    domain: "medical_knowledge",
    question: "Hypertension refers to which condition?",
    options: ["Low blood sugar", "A fast heart rate", "A high fever", "High blood pressure"],
    answerIndex: 3,
    explanation: "Hypertension is persistently high blood pressure.",
  },
  {
    domain: "medical_knowledge",
    question: "Which English word is the accurate equivalent of “estreñimiento”?",
    options: ["Constipation", "Congestion", "Common cold", "Diarrhea"],
    answerIndex: 0,
    explanation: "“Estreñimiento” is constipation. The look-alike “constipado” usually refers to a cold or stuffy nose, so interpreters must not rely on the resemblance.",
  },
  {
    domain: "medical_knowledge",
    question: "Which of the following is a bone?",
    options: ["Aorta", "Trachea", "Femur", "Duodenum"],
    answerIndex: 2,
    explanation: "The femur is the thigh bone. The aorta is an artery, the trachea is the windpipe, and the duodenum is part of the small intestine.",
  },
  {
    domain: "ethics",
    question:
      "After a session, the patient's adult son approaches you in the hallway and asks what the doctor said about his father's test results. The father is not present. What should you do?",
    options: [
      "Summarize the results briefly, since he is family",
      "Politely decline and suggest he ask his father or the care team",
      "Tell him to come back when you have checked your notes",
      "Share only the good news",
    ],
    answerIndex: 1,
    explanation: "Everything said in the encounter is confidential. Family members do not get information from the interpreter.",
  },
  {
    domain: "ethics",
    question:
      "While the doctor steps out, the patient asks you whether she should agree to the surgery. What is the most appropriate response?",
    options: [
      "Share what you would do in her place",
      "Tell her most patients agree",
      "Explain that you cannot give advice and encourage her to ask the doctor when they return",
      "Say nothing and look away",
    ],
    answerIndex: 2,
    explanation: "Interpreters do not give medical advice or personal opinions. Encouraging the patient to raise the question with the provider keeps the decision where it belongs.",
  },
  {
    domain: "roles_culture_legislation",
    question:
      "Which US federal law is most often cited as the basis for language access for patients with limited English proficiency in programs that receive federal funds?",
    options: ["HIPAA", "Title VI of the Civil Rights Act of 1964", "EMTALA", "The Americans with Disabilities Act"],
    answerIndex: 1,
    explanation: "Title VI prohibits national-origin discrimination in federally funded programs, which has been interpreted to require meaningful language access.",
  },
  {
    domain: "roles_culture_legislation",
    question: "What does interpreting “in the first person” mean?",
    options: [
      "Saying “I have pain in my chest” rather than “She says she has pain in her chest”",
      "Introducing yourself before each session",
      "Speaking only to the patient, never to the provider",
      "Summarizing long answers in your own words",
    ],
    answerIndex: 0,
    explanation: "First-person interpreting lets the provider and patient speak directly to each other, with the interpreter voicing each party as “I.”",
  },
  ...extraExamItems,
];
