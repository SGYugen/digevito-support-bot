import { readFileSync } from "fs";
import { resolve } from "path";
import { db } from "@workspace/db";
import { digevitoKnowledgeTable } from "@workspace/db/schema";
import { sql } from "drizzle-orm";

function extractKeywords(text: string): string[] {
  const stopwords = new Set([
    "el", "la", "los", "las", "un", "una", "unos", "unas", "y", "o", "de",
    "del", "al", "en", "con", "por", "para", "que", "se", "no", "es", "me",
    "mi", "tu", "su", "nos", "les", "lo", "le", "ya", "si", "mas", "pero",
    "como", "cuando", "donde", "quien", "porque", "muy", "bien", "mal",
    "puede", "puedo", "tengo", "hay", "this", "the", "is", "a", "si", "si",
    "desde", "hasta", "sobre", "entre", "sin", "tras", "durante", "mientras",
  ]);

  return [
    ...new Set(
      text
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9\s]/g, " ")
        .split(/\s+/)
        .filter((t) => t.length > 2 && !stopwords.has(t))
    ),
  ];
}

interface KnowledgeEntry {
  title: string;
  tipo: string;
  servicio: string;
  url: string;
  description: string;
  keywords: string[];
}

function parseKnowledgeFile(content: string): KnowledgeEntry[] {
  const entries: KnowledgeEntry[] = [];
  const blocks = content.split(/^---$/m).map((b) => b.trim()).filter(Boolean);

  for (const block of blocks) {
    const lines = block.split("\n").map((l) => l.trim()).filter(Boolean);

    let title = "";
    let tipo = "";
    let servicio = "";
    let url = "";
    let descriptionLines: string[] = [];
    let inDescription = false;

    for (const line of lines) {
      if (line.startsWith("PROBLEMA:") || line.startsWith("PREGUNTA:")) {
        const colonIdx = line.indexOf(":");
        title = line.slice(colonIdx + 1).trim();
        inDescription = false;
      } else if (line.startsWith("TIPO:")) {
        tipo = line.replace("TIPO:", "").trim();
        inDescription = false;
      } else if (line.startsWith("SERVICIO:")) {
        servicio = line.replace("SERVICIO:", "").trim();
        inDescription = false;
      } else if (line.startsWith("https://") || line.startsWith("http://")) {
        url = line.trim();
        inDescription = false;
      } else if (line === "DESCRIPCION:") {
        inDescription = true;
      } else if (inDescription && line && !line.startsWith("===")) {
        descriptionLines.push(line);
      }
    }

    if (!title || !url) continue;

    const description = descriptionLines.join(" ").trim();
    if (!description) continue;

    const keywords = extractKeywords(`${title} ${description}`);

    entries.push({ title, tipo: tipo || "FAQ", servicio: servicio || "Nvidia app", url, description, keywords });
  }

  return entries;
}

async function seed() {
  const filePath = resolve(process.cwd(), "../attached_assets/GFN_Soporte_Completo_1774641465855.txt");
  console.log("Leyendo archivo:", filePath);

  const content = readFileSync(filePath, "utf-8");
  const entries = parseKnowledgeFile(content);

  console.log(`Encontradas ${entries.length} entradas. Cargando en base de datos...`);

  // Limpiar tabla primero
  await db.execute(sql`TRUNCATE TABLE digevito_knowledge RESTART IDENTITY`);

  // Insertar en lotes de 20
  const batchSize = 20;
  let inserted = 0;

  for (let i = 0; i < entries.length; i += batchSize) {
    const batch = entries.slice(i, i + batchSize);
    await db.insert(digevitoKnowledgeTable).values(batch);
    inserted += batch.length;
    console.log(`  ✓ ${inserted}/${entries.length} entradas cargadas`);
  }

  console.log(`\n✅ Base de datos de conocimiento lista: ${inserted} artículos de soporte cargados.`);
  process.exit(0);
}

seed().catch((err) => {
  console.error("Error al cargar base de datos:", err);
  process.exit(1);
});
