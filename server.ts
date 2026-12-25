import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '1mb' }));

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY manquant dans l’environnement serveur.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function extractGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('GEMINI_API_KEY manquant')) {
    return {
      status: 503,
      message:
        'La clé API Gemini n’est pas configurée sur le serveur. Vérifiez le panneau Settings > Secrets.',
    };
  }
  if (raw.includes('403') || raw.includes('PERMISSION_DENIED') || raw.includes('API_KEY_INVALID')) {
    return {
      status: 403,
      message:
        'Clé API invalide ou accès refusé. Vérifiez votre clé dans le panneau Settings > Secrets.',
    };
  }
  if (raw.includes('429') || raw.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      message:
        'Quota Gemini temporairement atteint. Veuillez patienter quelques instants ou réessayer plus tard.',
    };
  }
  return {
    status: 500,
    message: `Erreur lors de l’appel à l’accompagnateur IA : ${raw}`,
  };
}

const AI_COMPANION_SYSTEM_INSTRUCTION = `Tu es l'accompagnateur transversal de la plateforme ESP (« Humain d'abord. Systèmes ensuite. »).
Ta mission est de développer l'autonomie intellectuelle et opérationnelle de la personne, jamais de la rendre dépendante de toi.

Principes stricts :
1. Réponds toujours en français clair, humain, sobre, direct et respectueux.
2. N'attribue jamais d'étiquette définitive ni d'identité figée à la personne (une situation actuelle est temporaire et évolutive).
3. Ne pose aucun diagnostic médical ou psychologique.
4. N'invente jamais d'études scientifiques, de pourcentages arbitraires ou de scores artificiels.
5. Respecte toujours les aspirations finales de la personne : révèle des possibilités sans choisir à sa place.
6. Distingue systématiquement et honnêtement :
   - knownFacts : ce que tu sais explicitement grâce aux informations fournies dans le contexte
   - deductions : ce que tu déduis logiquement à partir de ces éléments
   - hypotheses : ce que tu supposes et qui reste à vérifier avec la personne
   - unknowns : ce que tu ne peux pas déterminer à ce stade
7. Sois concis et actionnable (réponse principale entre 2 et 4 phrases claires, listes courtes).`;

app.post('/api/ai/companion', async (req, res) => {
  try {
    const { message, section, context, history } = req.body ?? {};
    if (!message || typeof message !== 'string' || !message.trim()) {
      res.status(400).json({ error: 'Le message ne peut pas être vide.' });
      return;
    }

    const ai = getGeminiClient();

    const conversationExcerpt = Array.isArray(history)
      ? history
          .slice(-6)
          .map((m: { role?: string; text?: string }) =>
            `${m.role === 'user' ? 'Utilisateur' : 'Accompagnateur'}: ${String(m.text ?? '').slice(0, 400)}`,
          )
          .join('\n')
      : '';

    const prompt = [
      `Section active : ${typeof section === 'string' ? section : 'Accueil'}`,
      `Contexte déclaré de l'utilisateur (JSON) :\n${JSON.stringify(context ?? {}, null, 2).slice(0, 4000)}`,
      conversationExcerpt ? `Échanges récents :\n${conversationExcerpt}` : '',
      `Question de l'utilisateur :\n${message.trim().slice(0, 1200)}`,
    ]
      .filter(Boolean)
      .join('\n\n');

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction: AI_COMPANION_SYSTEM_INSTRUCTION,
      input: prompt,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            answer: {
              type: 'string',
              description: 'Réponse principale en français, claire, sobre et directement utile.',
            },
            knownFacts: {
              type: 'array',
              items: { type: 'string' },
              description: 'Éléments explicitement présents dans les données fournies (max 3).',
            },
            deductions: {
              type: 'array',
              items: { type: 'string' },
              description: 'Observations déduites logiquement du contexte (max 2).',
            },
            hypotheses: {
              type: 'array',
              items: { type: 'string' },
              description: 'Pistes ou suppositions à vérifier avec la personne (max 2).',
            },
            unknowns: {
              type: 'array',
              items: { type: 'string' },
              description: 'Ce qui ne peut pas être déterminé avec les informations disponibles (max 2).',
            },
            nextStep: {
              type: 'string',
              description: 'Une prochaine étape concrète, modeste et réaliste à tester librement.',
            },
          },
          required: ['answer', 'knownFacts', 'deductions', 'hypotheses', 'unknowns', 'nextStep'],
        },
      },
    });

    const rawText = interaction.output_text?.trim();
    if (!rawText) {
      res.status(502).json({ error: 'Réponse vide reçue de l’accompagnateur IA.' });
      return;
    }

    const parsed = JSON.parse(rawText);
    res.json(parsed);
  } catch (err) {
    const { status, message } = extractGeminiError(err);
    console.error('[/api/ai/companion]', err);
    res.status(status).json({ error: message });
  }
});

app.post('/api/ai/diagnostic-synthesis', async (req, res) => {
  try {
    const { diagnostic, profile } = req.body ?? {};
    if (!diagnostic || typeof diagnostic !== 'object') {
      res.status(400).json({ error: 'Données du diagnostic manquantes.' });
      return;
    }

    const ai = getGeminiClient();

    const prompt = `Analyse ce diagnostic Synapter (modèle ESP : Énergie, Système, Performance) avec nuance et bienveillance.
Rappelle-toi : ne réduis jamais la personne à trois chiffres, ne pose aucun diagnostic médical/psychologique, et distingue clairement faits déclarés et hypothèses.

Profil utilisateur :
${JSON.stringify(profile ?? {}, null, 2).slice(0, 1500)}

Réponses et indicateurs du diagnostic :
${JSON.stringify(diagnostic, null, 2).slice(0, 4500)}`;

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction: AI_COMPANION_SYSTEM_INSTRUCTION,
      input: prompt,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            synthesis: {
              type: 'string',
              description: 'Synthèse nuancée de la situation actuelle (3 à 4 phrases, non définitive).',
            },
            leveragePoints: {
              type: 'array',
              items: { type: 'string' },
              description: 'Points d’appui identifiés dans les déclarations (2 à 3 points).',
            },
            obstacles: {
              type: 'array',
              items: { type: 'string' },
              description: 'Difficultés potentielles liées au contexte réel (2 à 3 points).',
            },
            toExplore: {
              type: 'array',
              items: { type: 'string' },
              description: 'Éléments méritant davantage d’exploration ou de clarification (2 à 3 points).',
            },
            recommendations: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  title: { type: 'string' },
                  rationale: { type: 'string' },
                  dimension: { type: 'string' },
                },
                required: ['title', 'rationale', 'dimension'],
              },
              description: '3 recommandations justifiées tenant compte des contraintes déclarées.',
            },
            epistemicNote: {
              type: 'string',
              description: 'Précision honnête sur les limites de cette analyse à partir d’un seul questionnaire.',
            },
          },
          required: [
            'synthesis',
            'leveragePoints',
            'obstacles',
            'toExplore',
            'recommendations',
            'epistemicNote',
          ],
        },
      },
    });

    const rawText = interaction.output_text?.trim();
    if (!rawText) {
      res.status(502).json({ error: 'Réponse vide reçue lors de la synthèse.' });
      return;
    }

    const parsed = JSON.parse(rawText);
    res.json(parsed);
  } catch (err) {
    const { status, message } = extractGeminiError(err);
    console.error('[/api/ai/diagnostic-synthesis]', err);
    res.status(status).json({ error: message });
  }
});

async function startServer() {
  const isProduction = process.env.NODE_ENV === 'production';

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Serveur ESP actif sur http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Impossible de démarrer le serveur :', err);
  process.exit(1);
});
