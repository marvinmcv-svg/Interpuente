/**
 * Scripted visit used by the MOCK live-captions adapters (tests and demos).
 * Original text written for InterPuente. Each line is "heard" in one audio chunk.
 * TODO(marvin): review wording.
 */
export type ScriptLine = { language: "en" | "es"; text: string; translation: string };

export const CAPTIONS_SCRIPT: ScriptLine[] = [
  {
    language: "en",
    text: "Good morning, I'm Doctor Rivera. What brings you in today?",
    translation: "Buenos días, soy la doctora Rivera. ¿Qué lo trae por aquí hoy?",
  },
  {
    language: "es",
    text: "Desde el martes tengo dolor en el pecho, sobre todo a las 3 de la tarde.",
    translation: "Since Tuesday I have had chest pain, especially at 3 in the afternoon.",
  },
  {
    language: "en",
    text: "Are you taking anything for the pain?",
    translation: "¿Está tomando algo para el dolor?",
  },
  {
    language: "es",
    text: "Tomo ibuprofeno, 400 mg cada 8 horas.",
    translation: "I take ibuprofen, 400 mg every 8 hours.",
  },
  {
    language: "en",
    text: "Please stop the ibuprofen and take acetaminophen 500 mg twice a day instead.",
    translation: "Por favor, deje el ibuprofeno y tome acetaminofén 500 mg dos veces al día en su lugar.",
  },
  {
    language: "en",
    text: "Your blood pressure is 150 over 90. I want to see you again on March 12 at 10:30 a.m.",
    translation: "Su presión arterial es de 150 sobre 90. Quiero verlo de nuevo el 12 de marzo a las 10:30 a. m.",
  },
  {
    language: "es",
    text: "Muy bien, doctora. Muchas gracias.",
    translation: "Very well, doctor. Thank you very much.",
  },
];
