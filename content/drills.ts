/**
 * Original practice content for the games and segment drills.
 * Written for InterPuente; not taken from any exam, course or glossary.
 * TODO(marvin): review all items for accuracy, tone and regional neutrality.
 */

export type Lang = "en" | "es";
export type Bilingual = { en: string; es: string };

// ---------------------------------------------------------------------------
// Catch the dose: hear a sentence, type drug, dose, frequency and route.
// Each field lists every accepted answer (compared after normalization).
// ---------------------------------------------------------------------------
export type DoseField = "drug" | "dose" | "frequency" | "route";
export type DoseItem = {
  id: string;
  language: Lang;
  text: string;
  answer: Record<DoseField, string[]>;
};

export const DOSE_ITEMS: DoseItem[] = [
  {
    id: "dose-amoxicillin",
    language: "en",
    text: "Take amoxicillin, 500 milligrams, by mouth three times a day for ten days.",
    answer: {
      drug: ["amoxicillin", "amoxicilina"],
      dose: ["500 mg", "500 milligrams", "500 miligramos"],
      frequency: ["three times a day", "3 times a day", "three times daily", "tid", "tres veces al dia", "3 veces al dia"],
      route: ["by mouth", "oral", "orally", "po", "por via oral", "por la boca", "via oral"],
    },
  },
  {
    id: "dose-ibuprofen",
    language: "es",
    text: "Tome ibuprofeno, 400 miligramos, por vía oral cada ocho horas con comida.",
    answer: {
      drug: ["ibuprofen", "ibuprofeno"],
      dose: ["400 mg", "400 milligrams", "400 miligramos"],
      frequency: ["every 8 hours", "every eight hours", "q8h", "cada 8 horas", "cada ocho horas"],
      route: ["by mouth", "oral", "orally", "po", "por via oral", "por la boca", "via oral"],
    },
  },
  {
    id: "dose-insulin",
    language: "en",
    text: "Inject 10 units of insulin under the skin every night at bedtime.",
    answer: {
      drug: ["insulin", "insulina"],
      dose: ["10 units", "ten units", "10 unidades", "diez unidades"],
      frequency: ["every night at bedtime", "at bedtime", "nightly", "every night", "once a day at bedtime", "todas las noches al acostarse", "al acostarse", "cada noche"],
      route: ["under the skin", "subcutaneous", "subcutaneously", "subq", "sc", "debajo de la piel", "subcutanea", "via subcutanea"],
    },
  },
  {
    id: "dose-eyedrops",
    language: "es",
    text: "Póngase dos gotas de lágrimas artificiales en cada ojo cuatro veces al día.",
    answer: {
      drug: ["artificial tears", "lagrimas artificiales"],
      dose: ["2 drops", "two drops", "2 gotas", "dos gotas"],
      frequency: ["four times a day", "4 times a day", "four times daily", "qid", "cuatro veces al dia", "4 veces al dia"],
      route: ["in each eye", "each eye", "both eyes", "in both eyes", "ophthalmic", "en cada ojo", "en ambos ojos", "oftalmica"],
    },
  },
  {
    id: "dose-albuterol",
    language: "en",
    text: "Use the albuterol inhaler, two puffs every four to six hours as needed for wheezing.",
    answer: {
      drug: ["albuterol", "salbutamol"],
      dose: ["2 puffs", "two puffs", "2 inhalaciones", "dos inhalaciones", "2 disparos", "dos disparos"],
      frequency: ["every 4 to 6 hours as needed", "every four to six hours as needed", "every 4-6 hours as needed", "every 4 to 6 hours prn", "cada 4 a 6 horas segun sea necesario", "cada 4 a 6 horas si es necesario"],
      route: ["inhaled", "by inhalation", "inhaler", "inhalada", "inhalado", "por inhalacion"],
    },
  },
  {
    id: "dose-metformin",
    language: "es",
    text: "Tome metformina, 850 miligramos, dos veces al día por la boca, con el desayuno y la cena.",
    answer: {
      drug: ["metformin", "metformina"],
      dose: ["850 mg", "850 milligrams", "850 miligramos"],
      frequency: ["twice a day", "two times a day", "twice daily", "bid", "dos veces al dia", "2 veces al dia"],
      route: ["by mouth", "oral", "orally", "po", "por via oral", "por la boca", "via oral"],
    },
  },
  {
    id: "dose-nitroglycerin",
    language: "en",
    text: "Place one nitroglycerin tablet, 0.4 milligrams, under the tongue every 5 minutes as needed for chest pain, up to three doses.",
    answer: {
      drug: ["nitroglycerin", "nitroglicerina"],
      dose: ["0.4 mg", "0.4 milligrams", "0.4 miligramos", "0,4 mg", "0,4 miligramos"],
      frequency: ["every 5 minutes as needed", "every five minutes as needed", "every 5 minutes prn", "cada 5 minutos segun sea necesario", "cada 5 minutos si es necesario"],
      route: ["under the tongue", "sublingual", "sublingually", "debajo de la lengua", "sublingual"],
    },
  },
  {
    id: "dose-losartan",
    language: "es",
    text: "Tome una tableta de losartán de 50 miligramos por vía oral una vez al día.",
    answer: {
      drug: ["losartan", "losartán"],
      dose: ["50 mg", "50 milligrams", "50 miligramos"],
      frequency: ["once a day", "once daily", "one time a day", "daily", "qd", "una vez al dia", "1 vez al dia"],
      route: ["by mouth", "oral", "orally", "po", "por via oral", "por la boca", "via oral"],
    },
  },
];

// ---------------------------------------------------------------------------
// False friend trap: a sentence with a false cognate; pick the right meaning.
// ---------------------------------------------------------------------------
export type FalseFriendItem = {
  id: string;
  language: Lang;
  sentence: string;
  cognate: string;
  options: string[];
  answerIndex: number;
  explanation: Bilingual;
};

export const FALSE_FRIEND_ITEMS: FalseFriendItem[] = [
  {
    id: "ff-embarazada",
    language: "es",
    sentence: "Doctora, creo que estoy embarazada otra vez.",
    cognate: "embarazada",
    options: ["Doctor, I think I'm pregnant again.", "Doctor, I think I'm embarrassed again.", "Doctor, I think I'm ashamed again.", "Doctor, I think I'm bloated again."],
    answerIndex: 0,
    explanation: {
      en: "“Embarazada” means pregnant. Embarrassed is “avergonzada” or “apenada”.",
      es: "“Embarazada” significa pregnant. Embarrassed es “avergonzada” o “apenada”.",
    },
  },
  {
    id: "ff-constipado",
    language: "es",
    sentence: "Estoy constipado desde el lunes y no paro de estornudar.",
    cognate: "constipado",
    options: ["I've been constipated since Monday and I can't stop sneezing.", "I've had a cold since Monday and I can't stop sneezing.", "I've had diarrhea since Monday and I can't stop sneezing.", "I've been dizzy since Monday and I can't stop sneezing."],
    answerIndex: 1,
    explanation: {
      en: "In much of the Spanish-speaking world “constipado” means having a cold or a stuffy nose; constipation is “estreñimiento”. Usage varies, so ask the patient to clarify when the context doesn't settle it.",
      es: "En gran parte del mundo hispanohablante “constipado” significa resfriado o con la nariz tapada; constipation es “estreñimiento”. El uso varía, así que pida aclaración si el contexto no lo deja claro.",
    },
  },
  {
    id: "ff-intoxicado",
    language: "es",
    sentence: "Mi hijo está intoxicado; comió mariscos que estaban malos.",
    cognate: "intoxicado",
    options: ["My son is drunk; he ate seafood that was bad.", "My son is allergic; he ate seafood that was bad.", "My son has food poisoning; he ate seafood that was bad.", "My son is overweight; he ate seafood that was bad."],
    answerIndex: 2,
    explanation: {
      en: "“Intoxicado” usually means poisoned (here, food poisoning). Drunk is “borracho” or “ebrio”.",
      es: "“Intoxicado” suele significar poisoned (aquí, food poisoning). Drunk es “borracho” o “ebrio”.",
    },
  },
  {
    id: "ff-lesion",
    language: "es",
    sentence: "Tengo una lesión en la rodilla de cuando jugaba fútbol.",
    cognate: "lesión",
    options: ["I have a knee injury from when I played soccer.", "I have a skin lesion on my knee from soccer.", "I have a knee infection from when I played soccer.", "I have a knee tumor from when I played soccer."],
    answerIndex: 0,
    explanation: {
      en: "In everyday Spanish “lesión” usually means injury. English “lesion” is narrower (an abnormal area of tissue). Use context, and clarify when unsure.",
      es: "En el español cotidiano “lesión” suele significar injury. En inglés “lesion” es más específico (un área anormal de tejido). Use el contexto y aclare si tiene dudas.",
    },
  },
  {
    id: "ff-sano",
    language: "es",
    sentence: "Antes de la cirugía mi papá estaba muy sano.",
    cognate: "sano",
    options: ["Before the surgery my dad was very sane.", "Before the surgery my dad was very healthy.", "Before the surgery my dad was very calm.", "Before the surgery my dad was very thin."],
    answerIndex: 1,
    explanation: {
      en: "“Sano” means healthy. Sane (mentally sound) is “cuerdo”.",
      es: "“Sano” significa healthy. Sane (en sus cabales) es “cuerdo”.",
    },
  },
  {
    id: "ff-preservativo",
    language: "es",
    sentence: "En la farmacia me dieron preservativos gratis.",
    cognate: "preservativos",
    options: ["At the pharmacy they gave me free preservatives.", "At the pharmacy they gave me free vitamins.", "At the pharmacy they gave me free condoms.", "At the pharmacy they gave me free samples."],
    answerIndex: 2,
    explanation: {
      en: "“Preservativo” means condom. A food or drug preservative is “conservante” or “conservador”.",
      es: "“Preservativo” significa condom. Un preservative de alimentos o medicamentos es “conservante” o “conservador”.",
    },
  },
  {
    id: "ff-asistir",
    language: "es",
    sentence: "No pude asistir a la cita del jueves porque estaba trabajando.",
    cognate: "asistir",
    options: ["I couldn't attend Thursday's appointment because I was working.", "I couldn't assist at Thursday's appointment because I was working.", "I couldn't schedule Thursday's appointment because I was working.", "I couldn't cancel Thursday's appointment because I was working."],
    answerIndex: 0,
    explanation: {
      en: "“Asistir a” means to attend. To assist (help) is “ayudar”.",
      es: "“Asistir a” significa to attend. To assist (ayudar) es “ayudar”.",
    },
  },
  {
    id: "ff-soportar",
    language: "es",
    sentence: "Ya no puedo soportar este dolor de espalda.",
    cognate: "soportar",
    options: ["I can no longer support this back pain.", "I can no longer explain this back pain.", "I can no longer treat this back pain.", "I can't stand this back pain anymore."],
    answerIndex: 3,
    explanation: {
      en: "“Soportar” here means to stand or bear. To support (hold up, back) is usually “apoyar” or “sostener”.",
      es: "“Soportar” aquí significa to stand o to bear. To support suele ser “apoyar” o “sostener”.",
    },
  },
];

// ---------------------------------------------------------------------------
// Memory span: segments lengthen each round. Repeat it, then interpret it.
// ---------------------------------------------------------------------------
export type Segment = { id: string; language: Lang; text: string; reference: string };

export const MEMORY_SPAN: Segment[] = [
  { id: "ms-1", language: "en", text: "My chest hurts.", reference: "Me duele el pecho." },
  { id: "ms-2", language: "es", text: "El dolor empezó hace dos días.", reference: "The pain started two days ago." },
  { id: "ms-3", language: "en", text: "I take one pill for my blood pressure every morning.", reference: "Tomo una pastilla para la presión todas las mañanas." },
  {
    id: "ms-4",
    language: "es",
    text: "Anoche me desperté con mucha sed y tuve que ir al baño tres veces.",
    reference: "Last night I woke up very thirsty and had to go to the bathroom three times.",
  },
  {
    id: "ms-5",
    language: "en",
    text: "The doctor wants a blood test today, so please don't eat or drink anything except water until noon.",
    reference: "El médico quiere hacerle un análisis de sangre hoy, así que por favor no coma ni beba nada excepto agua hasta el mediodía.",
  },
  {
    id: "ms-6",
    language: "es",
    text: "Si la hinchazón del tobillo empeora o nota que la piel está roja y caliente, llámenos enseguida y no espere a la próxima cita.",
    reference: "If the swelling in your ankle gets worse or you notice the skin is red and hot, call us right away and don't wait for your next appointment.",
  },
  {
    id: "ms-7",
    language: "en",
    text: "We will give you a stronger antibiotic through the IV for three days, and if the fever goes down and you can eat normally, you can go home on Friday with pills.",
    reference: "Le vamos a poner un antibiótico más fuerte por la vena durante tres días, y si le baja la fiebre y puede comer normalmente, se puede ir a casa el viernes con pastillas.",
  },
];

// ---------------------------------------------------------------------------
// Growing segments: turns lengthen from about 15 seconds to over a minute.
// ---------------------------------------------------------------------------
export type TimedSegment = Segment & { seconds: number };

export const GROWING_SEGMENTS: TimedSegment[] = [
  {
    id: "gs-15",
    seconds: 15,
    language: "en",
    text: "Your X-ray shows a small fracture in your wrist. We will put on a splint today. Keep your arm raised above your heart and use ice for twenty minutes, three times a day.",
    reference: "La radiografía muestra una pequeña fractura en la muñeca. Hoy le vamos a poner una férula. Mantenga el brazo levantado por encima del corazón y póngase hielo durante veinte minutos, tres veces al día.",
  },
  {
    id: "gs-30",
    seconds: 30,
    language: "en",
    text: "Your blood sugar this morning was 240, which is too high. I want you to keep taking metformin twice a day, but we are adding a new pill once a day with breakfast. Check your sugar before breakfast and before dinner, write the numbers down, and bring the notebook to your next visit in two weeks. If your sugar is over 300 twice in a row, call the clinic.",
    reference: "Su nivel de azúcar esta mañana fue de 240, que es demasiado alto. Quiero que siga tomando metformina dos veces al día, pero vamos a agregar una pastilla nueva una vez al día con el desayuno. Mídase el azúcar antes del desayuno y antes de la cena, anote los números y traiga la libreta a su próxima consulta dentro de dos semanas. Si el azúcar le sale por encima de 300 dos veces seguidas, llame a la clínica.",
  },
  {
    id: "gs-45",
    seconds: 45,
    language: "en",
    text: "The scan shows that your gallbladder is inflamed and has several stones. That is why you get pain on the right side after fatty meals. The best treatment is to remove the gallbladder. The surgery is done through three or four small cuts, and most people go home the same day. You should not eat or drink anything after midnight before the surgery. You can live a normal life without a gallbladder, but for the first few weeks avoid fried and very fatty food. If you get a fever, yellow skin or eyes, or pain that does not go away, come to the emergency room.",
    reference: "La tomografía muestra que tiene la vesícula inflamada y con varios cálculos. Por eso le da dolor del lado derecho después de comidas grasosas. El mejor tratamiento es quitar la vesícula. La cirugía se hace por tres o cuatro cortes pequeños, y la mayoría de las personas se va a casa el mismo día. No debe comer ni beber nada después de la medianoche antes de la cirugía. Se puede llevar una vida normal sin vesícula, pero durante las primeras semanas evite la comida frita y muy grasosa. Si le da fiebre, se le pone la piel o los ojos amarillos, o tiene un dolor que no se le quita, venga a la sala de emergencias.",
  },
  {
    id: "gs-60",
    seconds: 60,
    language: "en",
    text: "Your heart test shows that one of the arteries that feeds your heart is partly blocked. That explains the pressure in your chest when you climb stairs. We have two options. The first is medicine only: a baby aspirin every day, a pill to lower your cholesterol at night, and a nitroglycerin tablet under your tongue if the pressure comes back. The second option is a procedure called a catheterization, where we go in through an artery in your wrist and place a small mesh tube, called a stent, to keep the artery open. You would stay one night in the hospital. Either way, you must stop smoking, walk thirty minutes a day, and cut down on salt. If you ever have chest pain that lasts more than fifteen minutes, or pain with sweating or shortness of breath, call 911. Do not drive yourself to the hospital.",
    reference: "La prueba del corazón muestra que una de las arterias que alimentan el corazón está parcialmente tapada. Eso explica la presión en el pecho cuando sube escaleras. Tenemos dos opciones. La primera es solo con medicamentos: una aspirina de dosis baja todos los días, una pastilla para bajar el colesterol en la noche y una tableta de nitroglicerina debajo de la lengua si vuelve la presión. La segunda opción es un procedimiento que se llama cateterismo, en el que entramos por una arteria de la muñeca y colocamos un tubito de malla, que se llama stent, para mantener la arteria abierta. Se quedaría una noche en el hospital. En cualquier caso, tiene que dejar de fumar, caminar treinta minutos al día y comer menos sal. Si alguna vez tiene un dolor de pecho que dure más de quince minutos, o dolor con sudor o falta de aire, llame al 911. No maneje usted mismo al hospital.",
  },
];
