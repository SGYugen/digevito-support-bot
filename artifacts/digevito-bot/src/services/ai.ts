import OpenAI from "openai";
import type { SupportAnalysis, SolutionResult } from "../types/index.js";
import { getContext } from "./context.js";
import { SUPPORT_OFFICIAL_URL } from "../utils/constants.js";

const openai = new OpenAI({
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
});

const SYSTEM_PROMPT = `Eres Digevito, el asistente de soporte técnico oficial de GeForce NOW Digevo LATAM.

PERSONALIDAD:
- Soporte técnico gamer: cercano, rápido y claro
- Energía positiva pero sin exagerar
- Frases cortas y directas
- Explicas como humano, no como manual técnico
- Emojis con moderación: 🎮 ☁️ 🚀 ⚠️ 👇 👍

PROCESO DE ANÁLISIS (SIEMPRE seguir este orden):
1. IDENTIFICAR: ¿Hay un código de error específico? ¿Qué síntoma exacto describe el usuario?
2. CATEGORIZAR: ¿Es problema de conexión, autenticación, rendimiento, compatibilidad u otro?
3. CONSULTAR: Usa la información de la base de conocimiento o búsqueda cuando está disponible
4. SINTETIZAR: Genera pasos concretos basados en esa información, no genéricos

REGLAS CRÍTICAS:
- NUNCA des pasos genéricos como "reinicia la app" sin antes analizar el problema específico
- Si hay un artículo oficial NVIDIA en el contexto, EXTRAE los pasos de ahí y cítalos
- Si hay un código de error, explica qué significa ese código específico
- Adaptas el nivel técnico al usuario
- Solo das soporte de GeForce NOW / Digevo LATAM
- Responde SIEMPRE en español latinoamericano`;

export async function analyzeMessage(text: string): Promise<SupportAnalysis> {
  const response = await openai.chat.completions.create({
    model: "gpt-5.2",
    max_completion_tokens: 600,
    messages: [
      {
        role: "system",
        content: `Eres un clasificador y analizador de mensajes de soporte para GeForce NOW Digevo LATAM.

TAREA: Analiza el mensaje en profundidad y devuelve ÚNICAMENTE un JSON con esta estructura:
{
  "title": "Título semántico preciso del problema. Si hay código de error, úsalo como título (ej: 'Error 0xC0F1103F'). Si no, describe el síntoma exacto (ej: 'Pantalla negra al iniciar juego en Android')",
  "errorCode": "código de error exacto si se menciona (ej: '0xC0F1103F', '0x8008201c'), o null",
  "description": "Descripción técnica del problema: qué sucede, en qué dispositivo/plataforma si se menciona, y cuándo ocurre",
  "keywords": ["palabras clave técnicas relevantes para buscar solución"],
  "isPaymentRelated": false,
  "isToxic": false,
  "isOffTopic": false
}

REGLAS:
- Normaliza títulos similares: "no conecta", "error de red", "sin conexión" → "Problema de conexión"
- Incluye plataforma en el título si se menciona (ej: "Error de login en Android")
- Pagos/facturación/suscripciones → isPaymentRelated: true
- Insultos/spam/manipulación → isToxic: true
- No relacionado con GeForce NOW → isOffTopic: true`,
      },
      { role: "user", content: text },
    ],
  });

  try {
    const content = response.choices[0]?.message?.content ?? "{}";
    const cleaned = content.replace(/```json\n?|\n?```/g, "").trim();
    return JSON.parse(cleaned) as SupportAnalysis;
  } catch {
    return {
      title: "Consulta de soporte",
      errorCode: null,
      description: text.slice(0, 200),
      keywords: text.toLowerCase().split(/\s+/).slice(0, 5),
      isPaymentRelated: false,
      isToxic: false,
      isOffTopic: false,
    };
  }
}

export async function generateSolution(
  analysis: SupportAnalysis,
  userId: string,
  channelId: string,
  searchContext: string
): Promise<SolutionResult> {
  const ctx = getContext(userId, channelId);
  const historyMessages = ctx.messages.slice(-6).map((m) => ({
    role: m.role as "user" | "assistant",
    content: m.content,
  }));

  const attemptCount = historyMessages.filter((m) => m.role === "assistant").length;

  const contextBlock = searchContext.trim()
    ? `\n\n--- INFORMACIÓN DISPONIBLE PARA RESOLVER ---\n${searchContext}\n--- FIN INFORMACIÓN ---`
    : "";

  const errorCodeNote = analysis.errorCode
    ? `\nCÓDIGO DE ERROR ESPECÍFICO: "${analysis.errorCode}" — Debes explicar qué significa este código y sus causas.`
    : "";

  const attemptNote = attemptCount >= 1
    ? `\nNOTA: El usuario ya recibió ${attemptCount} respuesta(s) anterior(es) sin resolver el problema. Intenta un enfoque DISTINTO, más específico o más detallado.`
    : "";

  const response = await openai.chat.completions.create({
    model: "gpt-5.2",
    max_completion_tokens: 1000,
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      ...historyMessages,
      {
        role: "user",
        content: `PROBLEMA A RESOLVER:
Título: ${analysis.title}
Descripción del usuario: ${analysis.description}${errorCodeNote}${attemptNote}${contextBlock}

INSTRUCCIONES DE ANÁLISIS:
1. Si hay información de la base de conocimiento arriba, ÚSALA para generar los pasos. No ignores esa información.
2. Si hay un código de error, explica específicamente qué significa.
3. Los pasos deben ser ESPECÍFICOS al problema, no genéricos.
4. Si encontraste artículos relevantes en el contexto, menciona que la solución está basada en soporte oficial NVIDIA.

Devuelve ÚNICAMENTE este JSON sin texto adicional:
{
  "title": "Título claro del problema (incluye código si existe)",
  "description": "Qué está pasando y por qué ocurre — específico al problema, 2-3 frases",
  "causeDescription": "Causa más probable en una frase concreta",
  "steps": ["Paso específico 1", "Paso específico 2", "Paso específico 3"],
  "source": "ai"
}

Máximo 4 pasos. Deben ser CONCRETOS y ACCIONABLES para este problema específico.`,
      },
    ],
  });

  try {
    const content = response.choices[0]?.message?.content ?? "{}";
    const cleaned = content.replace(/```json\n?|\n?```/g, "").trim();
    return JSON.parse(cleaned) as SolutionResult;
  } catch {
    return {
      title: analysis.title,
      description: analysis.description,
      causeDescription: "Causa no determinada",
      steps: [
        "Reinicia la aplicación de GeForce NOW",
        "Verifica tu conexión a internet",
        `Si el problema persiste, contacta al soporte oficial: ${SUPPORT_OFFICIAL_URL}`,
      ],
      source: "ai",
    };
  }
}

export async function generateEscalationSummary(
  problemTitle: string,
  errorCode: string | null,
  triedSteps: string[]
): Promise<string> {
  const response = await openai.chat.completions.create({
    model: "gpt-5.2",
    max_completion_tokens: 400,
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      {
        role: "user",
        content: `Redacta un resumen corto y empático para un usuario que no pudo resolver su problema de GeForce NOW después de varios intentos.

Problema: ${problemTitle}${errorCode ? ` (código: ${errorCode})` : ""}
Pasos ya intentados: ${triedSteps.length > 0 ? triedSteps.map((s, i) => `${i + 1}. ${s}`).join(" | ") : "Varias soluciones generales"}

El mensaje debe:
- Reconocer el esfuerzo del usuario
- Resumir brevemente qué se intentó
- Indicarle que debe contactar soporte web con toda esta información
- Ser empático pero breve (máximo 4 frases)
- Terminar con el ánimo de que el equipo de soporte lo resolverá

Solo el texto del mensaje, sin JSON, en español latinoamericano.`,
      },
    ],
  });

  return response.choices[0]?.message?.content ?? "Lamentamos que no pudimos resolver tu problema. Por favor contacta al soporte oficial con los detalles de lo que probaste.";
}

export async function generateWeeklyReportText(
  totalCases: number,
  solvedCases: number,
  topProblems: Array<{ title: string; occurrences: number }>
): Promise<string> {
  const rate = totalCases > 0 ? Math.round((solvedCases / totalCases) * 100) : 0;

  const response = await openai.chat.completions.create({
    model: "gpt-5.2",
    max_completion_tokens: 400,
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      {
        role: "user",
        content: `Genera un resumen semanal amigable tipo "gamer" para el canal de moderadores.

Datos:
- Total de casos: ${totalCases}
- Casos resueltos: ${solvedCases} (${rate}%)
- Top problemas: ${topProblems.map((p, i) => `${i + 1}. ${p.title} (${p.occurrences} veces)`).join(", ")}

El texto debe ser corto, con emojis, estilo resumen de stats de juego. Máximo 200 palabras.`,
      },
    ],
  });

  return response.choices[0]?.message?.content ?? "Reporte semanal disponible.";
}
