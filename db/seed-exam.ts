/**
 * Original NBCMI-style practice content for the Phase 4 prep track.
 * Written for InterPuente; not taken from NBCMI, CCHI or any course.
 *
 * TODO(marvin): review every question, answer and explanation, and the oral
 * mock scenarios, before colleagues use them.
 */
import type { ScenarioLine } from "./schema";

type Item = {
  domain: "medical_knowledge" | "ethics" | "roles_culture_legislation";
  question: string;
  options: string[];
  answerIndex: number;
  explanation: string;
};

const mk = (question: string, options: string[], answerIndex: number, explanation: string): Item => ({
  domain: "medical_knowledge",
  question,
  options,
  answerIndex,
  explanation,
});
const eth = (question: string, options: string[], answerIndex: number, explanation: string): Item => ({
  domain: "ethics",
  question,
  options,
  answerIndex,
  explanation,
});
const rcl = (question: string, options: string[], answerIndex: number, explanation: string): Item => ({
  domain: "roles_culture_legislation",
  question,
  options,
  answerIndex,
  explanation,
});

/** 27 medical knowledge, 7 ethics, 11 roles/culture/legislation. */
export const extraExamItems: Item[] = [
  // ---------- Medical knowledge ----------
  mk("Which blood vessels carry blood away from the heart?", ["Veins", "Capillaries", "Arteries", "Lymph vessels"], 2,
    "Arteries carry blood away from the heart; veins bring it back."),
  mk("A patient says “me falta el aire cuando subo las escaleras.” Which symptom is this?", ["Chest pain", "Shortness of breath", "Dizziness", "Palpitations"], 1,
    "“Falta de aire” is shortness of breath, also called dyspnea."),
  mk("Which organ produces insulin?", ["Pancreas", "Liver", "Thyroid", "Kidney"], 0,
    "Specialized cells in the pancreas produce insulin, which lowers blood sugar."),
  mk("The thyroid gland is located in the:", ["Abdomen", "Lower back", "Chest", "Front of the neck"], 3,
    "The thyroid sits in the front of the neck, below the voice box."),
  mk("A medicine label says “take by mouth.” Which abbreviation matches this route?", ["IV", "PO", "IM", "SL"], 1,
    "PO (per os) means by mouth. IV is intravenous, IM intramuscular, SL under the tongue."),
  mk("What does “BID” mean on a prescription?", ["Twice a day", "At bedtime", "Every other day", "Before meals"], 0,
    "BID means twice a day."),
  mk("A seizure is caused by abnormal activity in which organ?", ["Heart", "Lungs", "Brain", "Liver"], 2,
    "A seizure is a burst of abnormal electrical activity in the brain."),
  mk("Which Spanish word is the best equivalent of “bruise”?", ["Herida", "Ampolla", "Cicatriz", "Moretón"], 3,
    "A bruise is a “moretón” (also “morado” in some regions). “Herida” is a wound, “ampolla” a blister, “cicatriz” a scar."),
  mk("The femur, tibia and fibula are bones of the:", ["Arm", "Leg", "Skull", "Spine"], 1,
    "The femur is the thigh bone; the tibia and fibula are in the lower leg."),
  mk("Which organ stores urine until it is released?", ["Bladder", "Kidney", "Gallbladder", "Colon"], 0,
    "The bladder stores urine made by the kidneys."),
  mk("A patient has a body temperature of 102°F. Which term describes this?", ["Hypothermia", "Dehydration", "Fever", "Hypertension"], 2,
    "A temperature above about 100.4°F is a fever."),
  mk("Which of these is a common symptom of a kidney stone?", ["Sharp pain in the side or back", "Hair loss", "Blurred vision", "Itchy skin"], 0,
    "A kidney stone often causes sudden, sharp pain in the side or lower back, which can spread toward the groin."),
  mk("“Hinchazón en los tobillos” should be interpreted as:", ["Ankle sprain", "Swelling in the ankles", "Ankle fracture", "Stiff ankles"], 1,
    "“Hinchazón” is swelling. A sprain is “esguince” or “torcedura”, a fracture is “fractura”."),
  mk("Which specialist treats diseases of the heart?", ["Nephrologist", "Neurologist", "Dermatologist", "Cardiologist"], 3,
    "A cardiologist treats the heart and blood vessels. A nephrologist treats the kidneys."),
  mk("The liver is located in which part of the abdomen?", ["Upper right", "Lower left", "Upper left", "Lower right"], 0,
    "The liver sits mostly in the upper right part of the abdomen, under the ribs."),
  mk("An antibiotic is used to treat infections caused by:", ["Viruses", "Bacteria", "Allergies", "Vitamin deficiencies"], 1,
    "Antibiotics work against bacteria. They do not treat viral illnesses such as the common cold or the flu."),
  mk("What does “NPO” mean before surgery?", ["Take your pills as usual", "No pain medicine", "Nothing by mouth", "Normal physical activity"], 2,
    "NPO means nothing by mouth: no food or drink, usually from midnight before a procedure."),
  mk("Which term describes inflammation of a joint?", ["Arthritis", "Hepatitis", "Bronchitis", "Dermatitis"], 0,
    "Arthritis is joint inflammation. Hepatitis affects the liver, bronchitis the airways, dermatitis the skin."),
  mk("A patient on warfarin (a blood thinner) should report which symptom right away?", ["Mild thirst", "Unusual bleeding or black stools", "A dry mouth", "Feeling sleepy after lunch"], 1,
    "Blood thinners raise the risk of bleeding. Unusual bleeding or black stools can be signs of internal bleeding."),
  mk("Which organ is part of the respiratory system?", ["Spleen", "Esophagus", "Bladder", "Lungs"], 3,
    "The lungs, airways and diaphragm make up the respiratory system. The esophagus is part of the digestive system."),
  mk("“Mareo” is best interpreted as:", ["Nausea", "Fainting", "Dizziness", "Headache"], 2,
    "“Mareo” is dizziness. Nausea is “náuseas”, fainting is “desmayo”, a headache is “dolor de cabeza”."),
  mk("What is measured with a blood pressure cuff?", ["Blood sugar", "The force of blood against the artery walls", "Oxygen in the blood", "Heart rhythm"], 1,
    "A blood pressure reading measures the force of blood against artery walls, given as systolic over diastolic."),
  mk("A blood pressure reading of 150 over 95 is generally considered:", ["Low", "Normal", "High", "Impossible to interpret"], 2,
    "A reading of 150/95 is above the usual targets and is considered high blood pressure."),
  mk("Which term means “below the skin,” as in an insulin injection?", ["Subcutaneous", "Intravenous", "Intramuscular", "Topical"], 0,
    "Subcutaneous means under the skin. Insulin is usually injected subcutaneously."),
  mk("Which condition is a long-term problem with blood sugar levels?", ["Asthma", "Anemia", "Gout", "Diabetes"], 3,
    "Diabetes is a chronic condition in which the body does not make or use insulin properly, so blood sugar stays high."),
  mk("A “cast” is used to:", ["Measure heart rhythm", "Keep a broken bone still while it heals", "Clean a wound", "Give fluids into a vein"], 1,
    "A cast holds a broken bone in place while it heals. In Spanish it is usually “yeso”."),
  mk("Which English word correctly interprets “la vacuna contra la gripe”?", ["The flu shot", "The flu test", "The cold medicine", "The allergy shot"], 0,
    "“Vacuna contra la gripe” is the flu shot (influenza vaccine)."),

  // ---------- Ethics ----------
  eth("A patient asks you not to interpret something she says to her husband in the room. What should you do?",
    ["Leave that part out, since the patient asked", "Tell her before you continue that you must interpret everything said in the session", "Summarize it in general terms", "Pretend not to hear it"], 1,
    "Interpreters render everything said in the encounter. Letting the parties know this up front avoids surprises and keeps the interpreter transparent."),
  eth("You realize you made an error in a dose you interpreted a few minutes ago. What is the best action?",
    ["Ignore it, since the conversation has moved on", "Correct it with the patient only", "Tell both parties right away and give the correct dose", "Mention it to the nurse after the visit"], 2,
    "Accuracy includes correcting your own errors as soon as you notice them, transparently and to both parties."),
  eth("A provider offers you a gift card to thank you for interpreting. According to common interpreter codes of ethics, you should:",
    ["Politely decline gifts beyond token value", "Accept it, since it was offered freely", "Accept it and share it with colleagues", "Ask for cash instead"], 0,
    "Codes of ethics ask interpreters to avoid gifts or favors that could affect, or appear to affect, their impartiality."),
  eth("The patient makes a racist comment about the doctor. What should the interpreter do?",
    ["Soften it so the visit stays friendly", "Leave it out to protect the doctor", "Stop interpreting and leave the room", "Interpret it accurately, keeping the tone"], 3,
    "Interpreters render the message faithfully, including offensive content. Filtering it would mean deciding for the parties what they should hear."),
  eth("Where should you dispose of notes taken during a session?",
    ["Keep them in your car for later study", "Shred them or leave them in the facility's confidential disposal bin", "Give them to the patient", "Throw them in a regular trash can at home"], 1,
    "Notes contain protected health information. They are destroyed on site after the session, following the facility's procedures."),
  eth("The patient's son offers to interpret so the family can save time. The patient has limited English. What is the best response from the provider's interpreter?",
    ["Let the son interpret since he is family", "Interpret only what the son misses", "Support the provider in using a qualified interpreter, as family members may lack accuracy or impartiality", "Leave the decision to the son"], 2,
    "Family members, especially minors, may omit, change or soften information. Qualified interpreters protect accuracy and confidentiality."),
  eth("You are asked to interpret for a procedure in a specialty you have no training in, and you feel unprepared. What should you do?",
    ["Accept and do your best without saying anything", "Tell the requester about your limits so they can decide or find another interpreter", "Bring a family member to help you", "Ask the provider to use simpler words throughout"], 1,
    "Interpreters accept only assignments they are qualified for and are honest about their limits."),

  // ---------- Roles, culture and legislation ----------
  rcl("Which federal law sets national standards for protecting the privacy of patients' health information?",
    ["Title VI of the Civil Rights Act", "HIPAA", "EMTALA", "The Affordable Care Act's Section 1557"], 1,
    "HIPAA (Health Insurance Portability and Accountability Act) protects the privacy and security of health information."),
  rcl("Section 1557 of the Affordable Care Act is relevant to interpreters because it:",
    ["Prohibits discrimination in health programs and activities that receive federal funding", "Sets interpreter pay rates", "Created the national interpreter certification", "Requires all patients to speak English"], 0,
    "Section 1557 is the nondiscrimination provision of the ACA; it reinforces language access obligations in covered health programs."),
  rcl("The National CLAS Standards are best described as:",
    ["A licensing exam for interpreters", "A list of approved medical glossaries", "Standards for Culturally and Linguistically Appropriate Services in health care", "A federal law on medical malpractice"], 2,
    "The National CLAS Standards, published by the HHS Office of Minority Health, guide organizations in providing culturally and linguistically appropriate services."),
  rcl("In which mode does the interpreter speak after the speaker pauses, usually one or two sentences at a time?",
    ["Simultaneous", "Sight translation", "Summary", "Consecutive"], 3,
    "Consecutive interpreting is the usual mode in medical encounters: the interpreter waits for a pause, then renders the message."),
  rcl("Sight translation means:",
    ["Reading a written document aloud in another language", "Interpreting while watching a video", "Translating a document in writing", "Interpreting for a patient with low vision"], 0,
    "Sight translation is rendering a written text orally in another language, such as reading an English consent form aloud in Spanish."),
  rcl("Before a session starts, a pre-session with the provider is useful mainly to:",
    ["Discuss the patient's diagnosis in detail", "Explain how you will interpret, for example in the first person and everything that is said", "Give your opinion on the treatment plan", "Agree on what to leave out"], 1,
    "A short pre-session explains the interpreter's role and process so the encounter runs smoothly."),
  rcl("A patient describes “susto” after a frightening event. The interpreter's best approach is to:",
    ["Translate it as “a scare” and move on, even if the provider looks confused", "Diagnose it as anxiety", "Interpret it, then let both parties know it may be a culturally specific concept the provider could ask about", "Tell the patient it is not a real illness"], 2,
    "Culture-bound terms may need clarification. The interpreter flags the possible misunderstanding and lets the parties explore it directly."),
  rcl("Which position should the interpreter usually take in a face-to-face encounter, when the setting allows it?",
    ["Beside or slightly behind the patient, so provider and patient face each other", "Between provider and patient, facing both", "Behind the provider, out of sight", "Outside the room"], 0,
    "Positioning that lets the provider and patient look at each other supports direct communication. Some settings call for other positions."),
  rcl("The interpreter's role as a “clarifier” means the interpreter:",
    ["Explains medical concepts in their own words", "Speaks for the patient when the patient is shy", "Changes the register so the patient understands", "Intervenes to resolve a misunderstanding or ask for repetition, transparently"], 3,
    "As a clarifier, the interpreter intervenes when meaning is unclear, telling both parties what they are doing and why."),
  rcl("Register refers to:",
    ["The level of formality and complexity of language", "The list of patients for the day", "The speed of speech", "A patient's preferred language"], 0,
    "Register is the formality and complexity of language. Interpreters keep the speaker's register rather than simplifying or elevating it."),
  rcl("The Americans with Disabilities Act (ADA) is most relevant to interpreting for:",
    ["Patients who speak Spanish", "Patients who are deaf or hard of hearing", "Hospital billing disputes", "International travelers"], 1,
    "The ADA requires effective communication for people with disabilities, including sign language interpreters for deaf patients."),
];

// ---------- Oral mock: mini-scenarios (level 5) ----------

type Seed = {
  title: string;
  type: "dialogue" | "sight_translation";
  level: number;
  setting: string;
  regionalVariant: string | null;
  lines: ScenarioLine[];
};

const L = (speaker: string, language: "en" | "es", text: string, reference_translation: string): ScenarioLine => ({
  speaker,
  language,
  text,
  reference_translation,
});

export const oralMockScenarios: Seed[] = [
  {
    title: "Oral mock · Child with a fever",
    type: "dialogue", level: 5, setting: "Pediatric clinic", regionalVariant: "mexican",
    lines: [
      L("Doctor", "en", "How long has your son had a fever, and how high has it been?", "¿Cuánto tiempo lleva su hijo con fiebre y qué tan alta ha sido?"),
      L("Mother", "es", "Desde el sábado. Anoche llegó a ciento dos grados.", "Since Saturday. Last night it reached one hundred and two degrees."),
      L("Doctor", "en", "Give him children's ibuprofen every six hours, and make sure he drinks plenty of fluids.", "Dele ibuprofeno para niños cada seis horas y asegúrese de que tome muchos líquidos."),
      L("Mother", "es", "¿Y si mañana sigue con calentura, lo traigo otra vez?", "And if he still has a fever tomorrow, should I bring him back?"),
    ],
  },
  {
    title: "Oral mock · Starting insulin",
    type: "dialogue", level: 5, setting: "Endocrinology follow-up", regionalVariant: "caribbean",
    lines: [
      L("Doctor", "en", "Your blood sugar has stayed high, so we need to start insulin at bedtime.", "Su azúcar en la sangre ha seguido alta, así que tenemos que empezar con insulina a la hora de dormir."),
      L("Patient", "es", "Me dan miedo las agujas. ¿No hay otra pastilla que pueda tomar?", "I'm scared of needles. Isn't there another pill I can take?"),
      L("Doctor", "en", "The needle is very small. The nurse will show you how to inject ten units under the skin.", "La aguja es muy pequeña. La enfermera le enseñará cómo inyectarse diez unidades debajo de la piel."),
      L("Patient", "es", "Está bien. ¿Tengo que revisarme el azúcar todos los días?", "Okay. Do I have to check my sugar every day?"),
    ],
  },
  {
    title: "Oral mock · Prenatal visit",
    type: "dialogue", level: 5, setting: "Obstetrics clinic", regionalVariant: "central_american",
    lines: [
      L("Midwife", "en", "You are twenty-eight weeks along. Have you felt the baby moving every day?", "Tiene veintiocho semanas de embarazo. ¿Ha sentido al bebé moverse todos los días?"),
      L("Patient", "es", "Sí, se mueve mucho, pero se me hinchan los pies en la tarde.", "Yes, the baby moves a lot, but my feet swell in the afternoon."),
      L("Midwife", "en", "Some swelling is normal. Call us if your face or hands swell or you get a bad headache.", "Algo de hinchazón es normal. Llámenos si se le hinchan la cara o las manos o si le da un dolor de cabeza fuerte."),
      L("Patient", "es", "Entendido. ¿Cuándo me toca el análisis del azúcar?", "Understood. When is my sugar test due?"),
    ],
  },
  {
    title: "Oral mock · Asthma inhaler",
    type: "dialogue", level: 5, setting: "Urgent care", regionalVariant: "andean",
    lines: [
      L("Nurse", "en", "How many times did you use your rescue inhaler yesterday?", "¿Cuántas veces usó ayer su inhalador de rescate?"),
      L("Patient", "es", "Unas cinco veces. Me silbaba el pecho toda la noche.", "About five times. My chest was wheezing all night."),
      L("Nurse", "en", "Take two puffs, wait one minute between them, and use the spacer every time.", "Inhale dos disparos, espere un minuto entre uno y otro, y use el espaciador siempre."),
      L("Patient", "es", "No sabía que tenía que esperar. Lo hacía muy rápido.", "I didn't know I had to wait. I was doing it very fast."),
    ],
  },
  {
    title: "Oral mock · Broken wrist",
    type: "dialogue", level: 5, setting: "Orthopedics clinic", regionalVariant: null,
    lines: [
      L("Doctor", "en", "The X-ray shows a small break in the wrist bone. You will need a cast for six weeks.", "La radiografía muestra una pequeña fractura en el hueso de la muñeca. Va a necesitar un yeso por seis semanas."),
      L("Patient", "es", "¿Seis semanas? Trabajo en construcción y necesito las dos manos.", "Six weeks? I work in construction and I need both hands."),
      L("Doctor", "en", "I can give you a note for light duty. Keep the cast dry and don't put anything inside it.", "Le puedo dar una nota para trabajo liviano. Mantenga el yeso seco y no meta nada adentro."),
      L("Patient", "es", "¿Y si me pica mucho por dentro, qué hago?", "And if it itches a lot inside, what do I do?"),
    ],
  },
  {
    title: "Oral mock · At the pharmacy",
    type: "dialogue", level: 5, setting: "Community pharmacy", regionalVariant: "mexican",
    lines: [
      L("Pharmacist", "en", "This antibiotic is amoxicillin, five hundred milligrams, three times a day for ten days.", "Este antibiótico es amoxicilina, de quinientos miligramos, tres veces al día por diez días."),
      L("Patient", "es", "¿Lo puedo dejar de tomar cuando me sienta mejor?", "Can I stop taking it when I feel better?"),
      L("Pharmacist", "en", "No, finish all of it, even if you feel better after two or three days.", "No, termínelo todo, aunque se sienta mejor después de dos o tres días."),
      L("Patient", "es", "Ah, y soy alérgica a la penicilina. ¿Hay algún problema?", "Oh, and I'm allergic to penicillin. Is that a problem?"),
    ],
  },
  {
    title: "Oral mock · Abdominal pain in the ER",
    type: "dialogue", level: 5, setting: "Emergency department", regionalVariant: "caribbean",
    lines: [
      L("Doctor", "en", "Show me where the pain started, and tell me if it has moved since this morning.", "Muéstreme dónde empezó el dolor y dígame si se ha movido desde esta mañana."),
      L("Patient", "es", "Empezó alrededor del ombligo y ahora me duele aquí abajo, a la derecha.", "It started around my belly button and now it hurts down here, on the right."),
      L("Doctor", "en", "That could be your appendix. We will do a blood test and a scan of your belly.", "Podría ser el apéndice. Le vamos a hacer un análisis de sangre y un estudio del abdomen."),
      L("Patient", "es", "¿Me van a tener que operar hoy mismo?", "Are you going to have to operate on me today?"),
    ],
  },
  {
    title: "Oral mock · Cholesterol results",
    type: "dialogue", level: 5, setting: "Primary care clinic", regionalVariant: null,
    lines: [
      L("Doctor", "en", "Your cholesterol is two hundred and forty, which is higher than we would like.", "Su colesterol está en doscientos cuarenta, que es más alto de lo que quisiéramos."),
      L("Patient", "es", "Mi papá tuvo un infarto a los cincuenta años. ¿Eso tiene que ver?", "My father had a heart attack at fifty. Does that have anything to do with it?"),
      L("Doctor", "en", "Yes, family history matters. I recommend a daily pill and walking thirty minutes a day.", "Sí, los antecedentes familiares importan. Le recomiendo una pastilla diaria y caminar treinta minutos al día."),
      L("Patient", "es", "Prefiero intentar primero con la dieta, si se puede.", "I'd rather try with diet first, if that's possible."),
    ],
  },
  {
    title: "Oral mock · Eye exam",
    type: "dialogue", level: 5, setting: "Ophthalmology clinic", regionalVariant: "andean",
    lines: [
      L("Doctor", "en", "I'm going to put drops in your eyes. Your vision will be blurry for about four hours.", "Le voy a poner gotas en los ojos. Va a ver borroso durante unas cuatro horas."),
      L("Patient", "es", "Vine manejando. ¿Puedo regresar a mi casa solo?", "I drove here. Can I go home by myself?"),
      L("Doctor", "en", "It's safer to have someone drive you, or wait here until your vision clears.", "Es más seguro que alguien la lleve o que espere aquí hasta que se le aclare la vista."),
      L("Patient", "es", "Voy a llamar a mi hija para que me recoja.", "I'll call my daughter to pick me up."),
    ],
  },
  {
    title: "Oral mock · After gallbladder surgery",
    type: "dialogue", level: 5, setting: "Post-operative phone call", regionalVariant: "central_american",
    lines: [
      L("Nurse", "en", "How is your pain today, on a scale from zero to ten?", "¿Cómo está su dolor hoy, en una escala del cero al diez?"),
      L("Patient", "es", "Como un cuatro, pero me sale un poco de líquido de una de las heridas.", "About a four, but a little fluid is coming out of one of the incisions."),
      L("Nurse", "en", "Is the fluid clear, or is it yellow or green, and does it smell bad?", "¿El líquido es transparente o es amarillo o verde, y tiene mal olor?"),
      L("Patient", "es", "Es clarito y no huele. Solo mancha un poco la gasa.", "It's clear and doesn't smell. It just stains the gauze a little."),
    ],
  },
  {
    title: "Oral mock · Headaches and blood pressure",
    type: "dialogue", level: 5, setting: "Family medicine clinic", regionalVariant: "mexican",
    lines: [
      L("Doctor", "en", "How often do you get these headaches, and what time of day do they start?", "¿Con qué frecuencia le dan estos dolores de cabeza y a qué hora del día empiezan?"),
      L("Patient", "es", "Casi todos los días, en la mañana, y se me nubla la vista.", "Almost every day, in the morning, and my vision gets cloudy."),
      L("Doctor", "en", "Your pressure is one hundred sixty over one hundred. I'm increasing your losartan to one hundred milligrams.", "Su presión está en ciento sesenta sobre cien. Le voy a subir el losartán a cien miligramos."),
      L("Patient", "es", "¿Me lo sigo tomando en la mañana o mejor en la noche?", "Do I keep taking it in the morning, or is the evening better?"),
    ],
  },
  {
    title: "Oral mock · Skin rash",
    type: "dialogue", level: 5, setting: "Dermatology clinic", regionalVariant: "caribbean",
    lines: [
      L("Doctor", "en", "When did the rash appear, and did you start any new soap or medicine before that?", "¿Cuándo le salió el sarpullido y empezó a usar algún jabón o medicamento nuevo antes de eso?"),
      L("Patient", "es", "Hace tres días. Empecé un antibiótico el lunes para una infección de orina.", "Three days ago. I started an antibiotic on Monday for a urinary infection."),
      L("Doctor", "en", "Stop the antibiotic. I will prescribe a different one and a cream for the itching.", "Deje el antibiótico. Le voy a recetar otro diferente y una crema para la picazón."),
      L("Patient", "es", "Gracias. La comezón no me deja dormir.", "Thank you. The itching won't let me sleep."),
    ],
  },
  // Sight translations for the oral mock (English into Spanish).
  {
    title: "Oral mock · Consent for a colonoscopy",
    type: "sight_translation", level: 5, setting: "Procedure consent form", regionalVariant: null,
    lines: [
      L("Form", "en", "I agree to have a colonoscopy, a test that uses a thin, flexible tube with a camera to look inside the colon.", "Doy mi consentimiento para que me hagan una colonoscopia, un estudio que usa un tubo delgado y flexible con una cámara para examinar el interior del colon."),
      L("Form", "en", "The risks include bleeding, a tear in the wall of the colon, and reactions to the sedation medicine.", "Los riesgos incluyen sangrado, una perforación en la pared del colon y reacciones al medicamento para la sedación."),
      L("Form", "en", "I understand that I must not drive for 24 hours after the procedure.", "Entiendo que no debo manejar durante 24 horas después del procedimiento."),
    ],
  },
  {
    title: "Oral mock · Asthma action plan",
    type: "sight_translation", level: 5, setting: "Patient education handout", regionalVariant: null,
    lines: [
      L("Form", "en", "Green zone: you breathe easily and can do your usual activities. Take your controller medicine every day.", "Zona verde: respira con facilidad y puede hacer sus actividades de siempre. Tome su medicamento de control todos los días."),
      L("Form", "en", "Yellow zone: you cough, wheeze or feel tight in the chest. Use your rescue inhaler, 2 puffs every 4 hours.", "Zona amarilla: tiene tos, le silba el pecho o siente el pecho apretado. Use su inhalador de rescate, 2 disparos cada 4 horas."),
      L("Form", "en", "Red zone: your lips are blue or you cannot talk. Call 911 right away.", "Zona roja: tiene los labios morados o no puede hablar. Llame al 911 de inmediato."),
    ],
  },
];
