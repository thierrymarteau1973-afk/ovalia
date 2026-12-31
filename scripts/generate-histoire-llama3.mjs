import fs from 'node:fs/promises';
import path from 'node:path';

async function generateWithOllamaApi(prompt, label) {
  const res = await fetch('http://127.0.0.1:11434/api/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: 'llama3:latest',
      prompt,
      stream: true,
      options: {
        temperature: 0.45,
        num_predict: 520,
      },
    }),
  });
  if (!res.ok || !res.body) {
    throw new Error(`HTTP ${res.status}`);
  }
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let full = '';
  let buffer = '';
  let chunks = 0;

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() || '';
    for (const line of lines) {
      if (!line.trim()) continue;
      try {
        const parsed = JSON.parse(line);
        if (parsed.response) {
          full += parsed.response;
          chunks++;
          if (chunks % 80 === 0) {
            console.log(`[OVALIA Ollama ${label}] ${chunks} tokens générés...`);
          }
        }
      } catch {
        // ignore partial json
      }
    }
  }
  console.log(`[OVALIA Ollama ${label}] Terminé (${chunks} tokens).`);
  return full.trim();
}

function cleanText(raw) {
  return raw
    .replace(/\*\*/g, '')
    .replace(/^#+\s*/gm, '')
    .replace(/^Page\s*\d+\s*[:—-]\s*/i, '')
    .trim();
}

function splitTitleAndParagraphs(raw, fallbackTitle) {
  const blocks = cleanText(raw)
    .split(/\r?\n\s*\r?\n/)
    .map((b) => b.trim())
    .filter(Boolean);
  if (blocks.length > 1 && blocks[0].length < 115) {
    return { title: blocks[0], paragraphs: blocks.slice(1) };
  }
  return { title: fallbackTitle, paragraphs: blocks };
}

async function main() {
  console.log('[OVALIA] Démarrage génération streaming via Ollama llama3:latest...');
  const page1Raw = await generateWithOllamaApi(
    `Tu es un historien francophone rigoureux du rugby. Écris en français naturel, clair et agréable à écouter à voix haute la PAGE 1 (environ 340 mots, sans listes à puces ni Markdown, uniquement un titre court en première ligne suivi de 4 paragraphes) de l'Histoire du rugby : naissance à Rugby School en Angleterre au XIXe siècle (légende de William Webb Ellis en 1823), fondation de la Rugby Football Union en 1871, arrivée en France au Havre et à Paris puis enracinement passionné dans le Sud-Ouest, le Pays basque et les Landes, premier Bouclier de Brennus en 1892 et essor du Tournoi des Cinq Nations.`,
    'Page 1'
  );

  const page2Raw = await generateWithOllamaApi(
    `Tu es un historien francophone rigoureux du rugby. Écris en français naturel, clair et agréable à écouter à voix haute la PAGE 2 (environ 340 mots, sans listes à puces ni Markdown, uniquement un titre court en première ligne suivi de 4 paragraphes) de l'Histoire du rugby : première Coupe du Monde en 1987, passage au professionnalisme en 1995, création du Top 14 et des Coupes d'Europe (Champions Cup et Challenge Cup), Tournoi des Six Nations, essor remarquable du rugby féminin (Élite 1, Élite 2 et XV de France Féminin), et permanence des valeurs de solidarité, de combat loyal et de troisième mi-temps.`,
    'Page 2'
  );

  const p1 = splitTitleAndParagraphs(
    page1Raw,
    'Des origines anglaises à l’enracinement français et basque'
  );
  const p2 = splitTitleAndParagraphs(
    page2Raw,
    'De la Coupe du Monde 1987 au rugby moderne masculin et féminin'
  );

  const payload = {
    generatedAt: new Date().toISOString(),
    model: 'Ollama llama3:latest',
    pages: [
      { pageNumber: 1, title: p1.title, paragraphs: p1.paragraphs },
      { pageNumber: 2, title: p2.title, paragraphs: p2.paragraphs },
    ],
  };

  const outPath = path.resolve(process.cwd(), 'public/data/histoire-rugby.json');
  await fs.mkdir(path.dirname(outPath), { recursive: true });
  await fs.writeFile(outPath, JSON.stringify(payload, null, 2), 'utf8');
  console.log(
    `[OVALIA] histoire-rugby.json écrit (${p1.paragraphs.length} paragraphes P1, ${p2.paragraphs.length} paragraphes P2).`
  );
}

main().catch((err) => {
  console.error('[OVALIA] Erreur API Ollama:', err);
  process.exit(1);
});
