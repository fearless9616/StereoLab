import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PRIMARY_MODEL = 'gemini-4-hydrogen';
const FALLBACK_MODEL = 'gemini-3.5-flash-lite';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY is not configured. Please check your Settings > Secrets panel.',
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function isTransientGeminiError(error: unknown): boolean {
  const msg = error instanceof Error ? error.message : String(error ?? '');
  return /\b(503|502|504|429)\b|UNAVAILABLE|RESOURCE_EXHAUSTED|high demand|overloaded|ETIMEDOUT|ECONNRESET|fetch failed/i.test(
    msg,
  );
}

function extractReadableErrorMessage(error: unknown): { status: number; message: string } {
  const raw = error instanceof Error ? error.message : String(error ?? 'Unexpected error calling Gemini API.');
  let readable = raw;
  let code = 500;

  // Unwrap nested JSON error messages thrown by @google/genai
  const jsonStart = raw.indexOf('{');
  if (jsonStart !== -1) {
    try {
      const parsed = JSON.parse(raw.slice(jsonStart));
      const inner = parsed?.error ?? parsed;
      if (typeof inner?.message === 'string' && inner.message.trim()) {
        readable = inner.message.trim();
      }
      if (typeof inner?.code === 'number') {
        code = inner.code;
      }
    } catch {
      // keep raw string
    }
  }

  if (/GEMINI_API_KEY|API_KEY_INVALID|PERMISSION_DENIED/i.test(raw)) {
    return {
      status: 400,
      message: 'Gemini API key is missing or invalid. Please check your Settings > Secrets panel.',
    };
  }
  if (code === 429 || /RESOURCE_EXHAUSTED|quota/i.test(raw)) {
    return {
      status: 429,
      message: 'Gemini API rate limit reached. Please wait a few seconds and try again.',
    };
  }
  if (code === 503 || /UNAVAILABLE|high demand|overloaded/i.test(raw)) {
    return {
      status: 503,
      message: 'AI vision service is experiencing a brief demand spike. Please tap Retry in a moment.',
    };
  }
  return {
    status: code >= 400 && code < 600 ? code : 500,
    message: readable,
  };
}

function stripJsonFences(text: string): string {
  const trimmed = text.trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return fenced ? fenced[1].trim() : trimmed;
}

function parseModelJson<T>(rawText: string | undefined, expected: 'object' | 'array'): T {
  const cleaned = stripJsonFences(rawText ?? '');
  if (!cleaned) {
    throw new Error('The AI model returned an empty response. Please try again.');
  }
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    // Attempt to locate outermost JSON object/array if model added extra prose
    const openChar = expected === 'array' ? '[' : '{';
    const closeChar = expected === 'array' ? ']' : '}';
    const start = cleaned.indexOf(openChar);
    const end = cleaned.lastIndexOf(closeChar);
    if (start !== -1 && end > start) {
      return JSON.parse(cleaned.slice(start, end + 1)) as T;
    }
    throw new Error('The AI model returned malformed JSON. Please retry the scan.');
  }
}

async function generateContentWithRetry(
  ai: GoogleGenAI,
  params: {
    contents: any;
    config?: Record<string, any>;
    useLowThinking?: boolean;
  },
) {
  const primaryConfig = {
    ...(params.config ?? {}),
    ...(params.useLowThinking
      ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
      : {}),
  };

  let lastError: unknown = null;
  const primaryDelaysMs = [0, 450];

  for (let attempt = 0; attempt < primaryDelaysMs.length; attempt++) {
    if (primaryDelaysMs[attempt] > 0) {
      await new Promise((r) => setTimeout(r, primaryDelaysMs[attempt]));
    }
    try {
      return await ai.models.generateContent({
        model: PRIMARY_MODEL,
        contents: params.contents,
        config: primaryConfig,
      });
    } catch (err) {
      lastError = err;
      if (!isTransientGeminiError(err)) {
        throw err;
      }
    }
  }

  // Silently fall back to fast free-tier Gemini Flash Lite during upstream transient demand spikes
  const fallbackDelaysMs = [0, 600];
  for (let attempt = 0; attempt < fallbackDelaysMs.length; attempt++) {
    if (fallbackDelaysMs[attempt] > 0) {
      await new Promise((r) => setTimeout(r, fallbackDelaysMs[attempt]));
    }
    try {
      return await ai.models.generateContent({
        model: FALLBACK_MODEL,
        contents: params.contents,
        config: params.config ?? {},
      });
    } catch (fallbackErr) {
      lastError = fallbackErr;
      if (!isTransientGeminiError(fallbackErr)) {
        throw fallbackErr;
      }
    }
  }

  throw lastError;
}

function handleGeminiRouteError(res: Response, error: unknown, context: string) {
  console.error(`[StereoLab API] ${context} failed:`, error);
  const { status, message } = extractReadableErrorMessage(error);
  res.status(status).json({ error: message });
}

const app = express();
app.use(express.json({ limit: '15mb' }));

// Health check
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok', service: 'StereoLab 3D' });
});

// 1. Deep Gemini Stereochemistry Analyzer
app.post('/api/gemini/analyze-stereo', async (req: Request, res: Response) => {
  try {
    const { atoms, bonds, formula, currentName } = req.body ?? {};
    if (!Array.isArray(atoms) || atoms.length === 0 || !Array.isArray(bonds)) {
      res.status(400).json({ error: 'Valid atoms[] and bonds[] arrays are required.' });
      return;
    }

    const ai = getGeminiClient();
    const compactGraph = {
      formula: typeof formula === 'string' ? formula : '',
      hintName: typeof currentName === 'string' ? currentName : '',
      atoms: atoms.slice(0, 120).map((a: Record<string, unknown>) => ({
        id: a.id,
        el: a.element,
        x: Number(Number(a.x ?? 0).toFixed(3)),
        y: Number(Number(a.y ?? 0).toFixed(3)),
        z: Number(Number(a.z ?? 0).toFixed(3)),
        hyb: a.hybridization,
      })),
      bonds: bonds.slice(0, 180).map((b: Record<string, unknown>) => ({
        from: b.fromId,
        to: b.toId,
        order: b.order,
        stereo: b.stereo,
      })),
    };

    const prompt = `You are a JEE Advanced Organic Chemistry & Stereochemistry Professor.
Analyze this 3D molecular graph carefully using Cahn-Ingold-Prelog (CIP) priority rules, 3D Cartesian coordinates, symmetry elements, and IUPAC nomenclature:
${JSON.stringify(compactGraph)}

Determine:
1. Authoritative IUPAC Name (with R/S and E/Z locants where applicable) and Common Name.
2. Optical Activity classification: strictly one of "Optically Active", "Optically Inactive (Meso)", or "Achiral".
3. Total possible stereoisomers count (integer >= 1).
4. Each chiral center with its atomIndex (matching atom.id), R or S configuration, and ordered CIP priority groups from 1 (highest) to 4 (lowest).
5. Geometric isomerism status (hasGeometricIsomerism, configuration such as "E", "Z", "Cis", "Trans", or "None", and a concise plane explanation).
6. Present symmetry elements (e.g., "Plane of symmetry (σ)", "Center of inversion (i)", "C2 axis of symmetry", or ["None (C1 asymmetric)"]).
7. A high-yield JEE Advanced insight on optical rotation, dipole moment, melting/boiling point, or stereoselective reactivity.`;

    const response = await generateContentWithRetry(ai, {
      contents: prompt,
      useLowThinking: true,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            iupacName: { type: Type.STRING },
            commonName: { type: Type.STRING },
            opticalActivity: { type: Type.STRING },
            totalStereoisomers: { type: Type.INTEGER },
            chiralCenters: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  atomIndex: { type: Type.INTEGER },
                  configuration: { type: Type.STRING },
                  priorities: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                },
                required: ['atomIndex', 'configuration', 'priorities'],
              },
            },
            geometricInfo: {
              type: Type.OBJECT,
              properties: {
                hasGeometricIsomerism: { type: Type.BOOLEAN },
                configuration: { type: Type.STRING },
                planeExplanation: { type: Type.STRING },
              },
              required: ['hasGeometricIsomerism', 'configuration', 'planeExplanation'],
            },
            symmetryElements: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            jeeInsight: { type: Type.STRING },
          },
          required: [
            'iupacName',
            'commonName',
            'opticalActivity',
            'totalStereoisomers',
            'chiralCenters',
            'geometricInfo',
            'symmetryElements',
            'jeeInsight',
          ],
        },
      },
    });

    const parsed = parseModelJson<Record<string, unknown>>(response.text, 'object');
    res.json(parsed);
  } catch (error) {
    handleGeminiRouteError(res, error, 'analyze-stereo');
  }
});

// 2. AI Dynamic Isomer Generator
app.post('/api/gemini/generate-isomers', async (req: Request, res: Response) => {
  try {
    const { formula, iupacName, commonName } = req.body ?? {};
    if (typeof formula !== 'string' || !formula.trim()) {
      res.status(400).json({ error: 'A valid molecular formula is required.' });
      return;
    }

    const ai = getGeminiClient();
    const prompt = `You are a JEE Advanced Organic Chemistry expert.
Generate up to 6 distinct, chemically valid isomers covering ALL major applicable stereoisomers (Enantiomer, Diastereomer, E/Z Geometric, Meso Compound, Conformer) and structural isomers (Chain Isomer, Position Isomer, Functional Isomer, Tautomer, Metamer) for:
- IUPAC Name: ${iupacName || 'Unknown'}
- Common Name: ${commonName || 'Unknown'}
- Molecular Formula: ${formula}

For EVERY isomer, provide realistic 3D Cartesian coordinates in Angstroms (C-C ~1.54 Å, C=C ~1.34 Å, C-H ~1.09 Å, C-O ~1.43 Å, tetrahedral 109.5° or trigonal planar 120°), with integer atom IDs starting at 0, valid valence bonds, exact formula matching "${formula}", category from ["Enantiomer", "Diastereomer", "E/Z Geometric", "Meso Compound", "Chain Isomer", "Position Isomer", "Functional Isomer", "Metamer", "Tautomer", "Conformer"], and a concise keyDifference note explaining the structural/stereochemical difference and physical property impact (dipole, BP/MP, optical rotation).`;

    const response = await generateContentWithRetry(ai, {
      contents: prompt,
      useLowThinking: true,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              iupacName: { type: Type.STRING },
              commonName: { type: Type.STRING },
              category: { type: Type.STRING },
              keyDifference: { type: Type.STRING },
              opticalActivityHint: { type: Type.STRING },
              atoms: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.INTEGER },
                    element: { type: Type.STRING },
                    x: { type: Type.NUMBER },
                    y: { type: Type.NUMBER },
                    z: { type: Type.NUMBER },
                  },
                  required: ['id', 'element', 'x', 'y', 'z'],
                },
              },
              bonds: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    fromId: { type: Type.INTEGER },
                    toId: { type: Type.INTEGER },
                    order: { type: Type.INTEGER },
                  },
                  required: ['fromId', 'toId', 'order'],
                },
              },
            },
            required: [
              'iupacName',
              'commonName',
              'category',
              'keyDifference',
              'atoms',
              'bonds',
            ],
          },
        },
      },
    });

    const parsed = parseModelJson<unknown[]>(response.text, 'array');
    res.json({ isomers: parsed });
  } catch (error) {
    handleGeminiRouteError(res, error, 'generate-isomers');
  }
});

// 3. Gemini Vision Camera & Photo Structure Scanner
app.post('/api/gemini/scan-structure', async (req: Request, res: Response) => {
  try {
    const { imageData, mimeType } = req.body ?? {};
    if (typeof imageData !== 'string' || imageData.length < 32) {
      res.status(400).json({ error: 'A valid base64 image payload is required.' });
      return;
    }
    const cleanBase64 = imageData.includes(',')
      ? imageData.split(',')[1]
      : imageData;
    const safeMime =
      typeof mimeType === 'string' && /^image\/(jpeg|png|webp)$/.test(mimeType)
        ? mimeType
        : 'image/jpeg';

    const ai = getGeminiClient();
    const prompt = `You are StereoLab 3D's multimodal organic chemistry structure scanner for JEE Advanced students.
Inspect the provided image (which may be a textbook chemical diagram, handwritten bond-line structure, Fischer/wedge-dash projection, or ball-and-stick photo).

Identify the chemical compound and reconstruct a clean, chemically accurate 3D molecular graph (atoms with integer ids starting from 0 and realistic 3D VSEPR coordinates in Angstroms centered around origin, plus explicit hydrogens and bonds with orders 1, 2, or 3).
Also provide:
- iupacName, commonName, formula
- hybridizationSummary (breakdown of sp3/sp2/sp atoms, bond angles, and molecular planes)
- stereochemistrySummary (chiral centers, CIP R/S, E/Z cis-trans, symmetry planes, optical activity)
- propertiesSummary (polarity, dipole, H-bonding, acidity/basicity, stability)
- possibleIsomers (3 to 5 key possible structural isomers and stereoisomers with name, type, and brief note)
- reactionPathways (4 to 6 key Class 11 & 12 JEE Organic Chemistry reactions with name, reagents, product, and mechanismNote explaining WHY the mechanism proceeds that way).`;

    const response = await generateContentWithRetry(ai, {
      useLowThinking: true,
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: safeMime,
              data: cleanBase64,
            },
          },
          { text: prompt },
        ],
      },
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            iupacName: { type: Type.STRING },
            commonName: { type: Type.STRING },
            formula: { type: Type.STRING },
            hybridizationSummary: { type: Type.STRING },
            stereochemistrySummary: { type: Type.STRING },
            propertiesSummary: { type: Type.STRING },
            possibleIsomers: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  type: { type: Type.STRING },
                  note: { type: Type.STRING },
                },
                required: ['name', 'type', 'note'],
              },
            },
            reactionPathways: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  reagents: { type: Type.STRING },
                  product: { type: Type.STRING },
                  mechanismNote: { type: Type.STRING },
                },
                required: ['name', 'reagents', 'product', 'mechanismNote'],
              },
            },
            atoms: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.INTEGER },
                  element: { type: Type.STRING },
                  x: { type: Type.NUMBER },
                  y: { type: Type.NUMBER },
                  z: { type: Type.NUMBER },
                },
                required: ['id', 'element', 'x', 'y', 'z'],
              },
            },
            bonds: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  fromId: { type: Type.INTEGER },
                  toId: { type: Type.INTEGER },
                  order: { type: Type.INTEGER },
                },
                required: ['fromId', 'toId', 'order'],
              },
            },
          },
          required: [
            'iupacName',
            'commonName',
            'formula',
            'hybridizationSummary',
            'stereochemistrySummary',
            'propertiesSummary',
            'possibleIsomers',
            'reactionPathways',
            'atoms',
            'bonds',
          ],
        },
      },
    });

    const parsed = parseModelJson<Record<string, unknown>>(response.text, 'object');
    res.json(parsed);
  } catch (error) {
    handleGeminiRouteError(res, error, 'scan-structure');
  }
});

// 4. JEE Stereochemistry AI Study Tutor (Contextual Q&A on active molecule)
app.post('/api/gemini/tutor', async (req: Request, res: Response) => {
  try {
    const { question, moleculeContext, topicTitle } = req.body ?? {};
    if (typeof question !== 'string' || !question.trim()) {
      res.status(400).json({ error: 'Please enter a chemistry question.' });
      return;
    }

    const ai = getGeminiClient();
    const contextHeader =
      typeof topicTitle === 'string' && topicTitle.trim()
        ? `Topic: ${topicTitle.trim()}\nActive Context: ${JSON.stringify(moleculeContext ?? {})}`
        : `Active Molecule Context: ${JSON.stringify(moleculeContext ?? {})}`;
    const response = await generateContentWithRetry(ai, {
      useLowThinking: true,
      contents: `${contextHeader}\n\nStudent Question: ${question.trim()}`,
      config: {
        systemInstruction:
          'You are an expert JEE Advanced Organic & Inorganic Chemistry tutor inside StereoLab 3D. Answer concisely in clear, structured plain text with exact IUPAC/CIP/VSEPR/CFT terminology, periodic/stereochemical rules, exceptions, and exam takeaways. Keep responses focused and under 180 words.',
      },
    });

    res.json({ answer: (response.text ?? '').trim() });
  } catch (error) {
    handleGeminiRouteError(res, error, 'tutor');
  }
});

// Return JSON (never HTML or empty body) for unknown /api routes or JSON body-parser errors
app.all('/api/{*splat}', (_req: Request, res: Response) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

app.use((err: any, _req: Request, res: Response, next: express.NextFunction) => {
  if (!err) {
    next();
    return;
  }
  if (err.type === 'entity.too.large' || err.status === 413) {
    res.status(413).json({
      error: 'Uploaded image is too large. Please try a closer or smaller photo.',
    });
    return;
  }
  if (err instanceof SyntaxError && 'body' in err) {
    res.status(400).json({ error: 'Invalid JSON request payload.' });
    return;
  }
  res.status(err.status || 500).json({
    error: err.message || 'Internal server error.',
  });
});

async function startServer() {
  const PORT = Number(process.env.PORT || 3000);
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`StereoLab 3D server running on http://localhost:${PORT}`);
  });
}

startServer();
