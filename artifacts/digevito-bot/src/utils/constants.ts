export const SUPPORT_OFFICIAL_URL = "https://geforcenow.digevo.com/ayuda";

export const COLORS = {
  primary: 0x76b900,
  error: 0xff4444,
  warning: 0xffaa00,
  success: 0x00cc88,
  info: 0x0099ff,
  neutral: 0x2c2f33,
  escalation: 0xff6600,
} as const;

export const SIMILARITY_THRESHOLD = 0.30;

export const CONTEXT_TTL_MS = 5 * 60 * 1000;

export const MAX_CONTEXT_MESSAGES = 10;

export const ESCALATION_THRESHOLD = 2;

export const PAYMENT_KEYWORDS = [
  "pago", "pagar", "factura", "facturación", "cobro", "cobrar",
  "suscripción", "suscripcion", "membresía", "membresia", "renovación",
  "renovacion", "cargo", "tarjeta", "crédito", "debito", "débito",
  "cancelar", "cancelación", "reembolso", "dinero", "precio", "costo",
  "plan", "billing", "payment", "subscription", "invoice",
];

export const TOXIC_KEYWORDS = [
  "idiota", "imbécil", "imbecil", "estúpido", "estupido", "mierda",
  "puta", "puto", "culiao", "weón", "weon", "conchetumare", "ctm",
  "hdp", "hijo de puta", "concha", "anda a la chucha",
];

export const STOPWORDS_ES = new Set([
  "el", "la", "los", "las", "un", "una", "unos", "unas", "y", "o", "de",
  "del", "al", "en", "con", "por", "para", "que", "se", "no", "es", "me",
  "mi", "tu", "su", "nos", "les", "lo", "le", "ya", "si", "mas", "pero",
  "como", "cuando", "donde", "quien", "porque", "muy", "bien", "mal",
  "puede", "puedo", "tengo", "tengo", "hay", "this", "the", "is", "a",
]);

export const GEFORCE_KEYWORDS = [
  "geforce", "gfn", "nvidia", "digevo", "nube", "cloud", "streaming",
  "juego", "jugar", "latencia", "conexión", "conexion", "lag", "fps",
  "resolución", "resolucion", "error", "falla", "problema", "no funciona",
  "no carga", "no entra", "no conecta", "pantalla", "audio", "video",
];

export const BUTTON_IDS = {
  SOLVED: "digevito_solved",
  REOPEN: "digevito_reopen",
  ESCALATE: "digevito_escalate",
} as const;

export const COMMANDS = {
  STATS: "digevito-stats",
  TOP_PROBLEMAS: "top-problemas",
  MARCAR_FALSO: "marcar-falso",
  REVISAR_CASOS: "revisar-casos",
  BORRAR_CASO: "borrar-caso",
} as const;
