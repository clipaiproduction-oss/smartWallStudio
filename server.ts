import "dotenv/config";
import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, Type } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const ALLOWED_MIME_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_BASE64_LENGTH = 10 * 1024 * 1024;

type ApiProvider = "gemini" | "openrouter";

interface ModelOption {
  id: string;
  label: string;
  tier: "free" | "paid";
  supportsVision: boolean;
  supportsPrompt: boolean;
}

const GEMINI_MODELS: ModelOption[] = [
  {
    id: "gemini-4-hydrogen",
    label: "Gemini 4 Hydrogen (تحليل الصور والبرومبت — الافتراضي)",
    tier: "free",
    supportsVision: true,
    supportsPrompt: true,
  },
  {
    id: "gemini-3.1-flash-lite",
    label: "Gemini 3.1 Flash Lite (خفيف وسريع — تحليل الصور والبرومبت)",
    tier: "free",
    supportsVision: true,
    supportsPrompt: true,
  },
  {
    id: "gemini-4-neon",
    label: "Gemini 4 Neon (دقة متقدمة — يتطلب مفتاح مدفوع)",
    tier: "paid",
    supportsVision: true,
    supportsPrompt: true,
  },
  {
    id: "gemini-4-carbon",
    label: "Gemini 4 Carbon (تحليل معماري عميق — يتطلب مفتاح مدفوع)",
    tier: "paid",
    supportsVision: true,
    supportsPrompt: true,
  },
  {
    id: "gemini-4-argon",
    label: "Gemini 4 Argon (يتطلب مفتاح مدفوع)",
    tier: "paid",
    supportsVision: true,
    supportsPrompt: true,
  },
];

const CURATED_OPENROUTER_FREE_MODELS: ModelOption[] = [
  {
    id: "openrouter/free",
    label: "OpenRouter Free Router (اختيار تلقائي لأفضل نموذج مجاني متاح)",
    tier: "free",
    supportsVision: true,
    supportsPrompt: true,
  },
  {
    id: "google/gemma-3-27b-it:free",
    label: "Google Gemma 3 27B Vision (:free)",
    tier: "free",
    supportsVision: true,
    supportsPrompt: true,
  },
  {
    id: "google/gemma-3-12b-it:free",
    label: "Google Gemma 3 12B Vision (:free)",
    tier: "free",
    supportsVision: true,
    supportsPrompt: true,
  },
  {
    id: "qwen/qwen2.5-vl-32b-instruct:free",
    label: "Qwen 2.5 VL 32B Instruct (:free)",
    tier: "free",
    supportsVision: true,
    supportsPrompt: true,
  },
  {
    id: "qwen/qwen2.5-vl-72b-instruct:free",
    label: "Qwen 2.5 VL 72B Instruct (:free)",
    tier: "free",
    supportsVision: true,
    supportsPrompt: true,
  },
  {
    id: "meta-llama/llama-3.2-11b-vision-instruct:free",
    label: "Meta Llama 3.2 11B Vision (:free)",
    tier: "free",
    supportsVision: true,
    supportsPrompt: true,
  },
  {
    id: "mistralai/mistral-small-3.1-24b-instruct:free",
    label: "Mistral Small 3.1 24B Vision (:free)",
    tier: "free",
    supportsVision: true,
    supportsPrompt: true,
  },
  {
    id: "nvidia/nemotron-nano-12b-v2-vl:free",
    label: "NVIDIA Nemotron Nano 12B VL (:free)",
    tier: "free",
    supportsVision: true,
    supportsPrompt: true,
  },
];

const VALID_GEMINI_MODEL_IDS = new Set(GEMINI_MODELS.map((m) => m.id));
const OPENROUTER_FREE_MODEL_REGEX = /^(openrouter\/free|[a-z0-9][a-z0-9._-]{0,50}\/[a-z0-9][a-z0-9._-]{0,70}:free)$/i;

let cachedOpenRouterModels: { fetchedAt: number; models: ModelOption[] } | null = null;

function isGeminiConfigured(): boolean {
  const k = process.env.GEMINI_API_KEY;
  return Boolean(k && k.trim() && k !== "MY_GEMINI_API_KEY");
}

function isOpenRouterConfigured(): boolean {
  const k = process.env.OPENROUTER_API_KEY;
  return Boolean(k && k.trim() && k !== "MY_OPENROUTER_API_KEY");
}

function getGeminiClient(): GoogleGenAI | null {
  if (!isGeminiConfigured()) return null;
  return new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

function getOpenRouterApiKey(): string | null {
  if (!isOpenRouterConfigured()) return null;
  return process.env.OPENROUTER_API_KEY!.trim();
}

const serverSettings: {
  activeProvider: ApiProvider;
  geminiModel: string;
  openrouterModel: string;
  customPrompt: string;
} = {
  activeProvider: !isGeminiConfigured() && isOpenRouterConfigured() ? "openrouter" : "gemini",
  geminiModel: "gemini-4-hydrogen",
  openrouterModel: "openrouter/free",
  customPrompt: "",
};

async function getOpenRouterFreeVisionModels(forceRefresh = false): Promise<ModelOption[]> {
  const now = Date.now();
  if (!forceRefresh && cachedOpenRouterModels && now - cachedOpenRouterModels.fetchedAt < 10 * 60 * 1000) {
    return cachedOpenRouterModels.models;
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const resp = await fetch("https://openrouter.ai/api/v1/models", {
      signal: controller.signal,
      headers: {
        Accept: "application/json",
      },
    });
    clearTimeout(timer);

    if (!resp.ok) {
      return CURATED_OPENROUTER_FREE_MODELS;
    }

    const payload = (await resp.json()) as {
      data?: Array<{
        id?: string;
        name?: string;
        pricing?: { prompt?: string; completion?: string };
        architecture?: { input_modalities?: string[] };
      }>;
    };

    const byId = new Map<string, ModelOption>();
    for (const item of CURATED_OPENROUTER_FREE_MODELS) {
      byId.set(item.id, item);
    }

    if (Array.isArray(payload.data)) {
      for (const m of payload.data) {
        if (!m.id) continue;
        const isFree =
          m.id === "openrouter/free" ||
          (m.id.endsWith(":free") &&
            (m.pricing?.prompt === "0" || m.pricing?.prompt === "0.0" || !m.pricing?.prompt));
        const inputMods = m.architecture?.input_modalities || [];
        const supportsVision =
          inputMods.includes("image") ||
          m.id === "openrouter/free" ||
          /vision|vl|gemma-3|mistral-small-3/i.test(m.id);

        if (isFree && supportsVision && OPENROUTER_FREE_MODEL_REGEX.test(m.id)) {
          if (!byId.has(m.id)) {
            byId.set(m.id, {
              id: m.id,
              label: `${m.name || m.id} (:free)`,
              tier: "free",
              supportsVision: true,
              supportsPrompt: true,
            });
          }
        }
      }
    }

    const models = Array.from(byId.values());
    cachedOpenRouterModels = { fetchedAt: now, models };
    return models;
  } catch {
    return CURATED_OPENROUTER_FREE_MODELS;
  }
}

const ROOM_BLUEPRINT_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    roomTypeAr: {
      type: Type.STRING,
      description: "Arabic name of the room type, e.g., غرفة نوم رئيسية or غرفة معيشة",
    },
    summaryAr: {
      type: Type.STRING,
      description: "Concise 1-2 sentence architectural summary of the room style, palette, and layout in Arabic",
    },
    widthMeters: {
      type: Type.NUMBER,
      description: "Estimated room width (X axis) in meters between 3.2 and 12.0",
    },
    depthMeters: {
      type: Type.NUMBER,
      description: "Estimated room depth (Z axis) in meters between 3.2 and 12.0",
    },
    heightMeters: {
      type: Type.NUMBER,
      description: "Estimated ceiling height (Y axis) in meters between 2.6 and 4.5",
    },
    wallColorHex: {
      type: Type.STRING,
      description: "Dominant wall paint HEX color like #eae4dc",
    },
    accentWallColorHex: {
      type: Type.STRING,
      description: "Secondary or headboard accent wall HEX color like #45352e",
    },
    floorStyle: {
      type: Type.STRING,
      description: "One of: walnut, oak, marble_light, marble_dark, concrete, whitewash",
    },
    lightingMood: {
      type: Type.STRING,
      description: "One of: daylight, golden, night",
    },
    hasWindow: {
      type: Type.BOOLEAN,
      description: "Whether a window or natural light opening is visible",
    },
    windowWall: {
      type: Type.STRING,
      description: "Which wall has the primary window: back, left, or right",
    },
    items: {
      type: Type.ARRAY,
      description: "Every visible furniture and decor item detected in the room photo",
      items: {
        type: Type.OBJECT,
        properties: {
          type: {
            type: Type.STRING,
            description:
              "Must be one of: bed_king, bed_single, sofa_3seat, accent_chair, coffee_table, side_table, wardrobe, bookshelf, tv_console, area_rug, art_frame, floor_lamp, olive_plant, ottoman, vanity, bathtub, dining_set",
          },
          nameAr: {
            type: Type.STRING,
            description: "Descriptive Arabic item name, e.g., سرير مزدوج، كومودينو يمين، خزانة ملابس",
          },
          x: {
            type: Type.NUMBER,
            description: "X position in meters relative to room center (negative=left, positive=right)",
          },
          z: {
            type: Type.NUMBER,
            description: "Z position in meters relative to room center (negative=back wall, positive=front)",
          },
          rotationDeg: {
            type: Type.NUMBER,
            description: "Y-axis orientation in degrees (0 faces +Z front, 90 faces +X, -90 faces -X, 180 faces -Z)",
          },
          widthScale: {
            type: Type.NUMBER,
            description: "Relative width scale factor between 0.65 and 1.6",
          },
          depthScale: {
            type: Type.NUMBER,
            description: "Relative depth scale factor between 0.65 and 1.6",
          },
          heightScale: {
            type: Type.NUMBER,
            description: "Relative height scale factor between 0.75 and 1.4",
          },
          colorHex: {
            type: Type.STRING,
            description: "Primary item HEX color like #f4efe8",
          },
          finish: {
            type: Type.STRING,
            description: "One of: fabric, velvet, leather, marble, wood, metal",
          },
        },
        required: [
          "type",
          "nameAr",
          "x",
          "z",
          "rotationDeg",
          "widthScale",
          "depthScale",
          "heightScale",
          "colorHex",
          "finish",
        ],
      },
    },
  },
  required: [
    "roomTypeAr",
    "summaryAr",
    "widthMeters",
    "depthMeters",
    "heightMeters",
    "wallColorHex",
    "accentWallColorHex",
    "floorStyle",
    "lightingMood",
    "hasWindow",
    "windowWall",
    "items",
  ],
};

function extractJsonObject(raw: string): Record<string, unknown> {
  const cleaned = raw
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/```\s*$/i, "")
    .trim();

  try {
    return JSON.parse(cleaned) as Record<string, unknown>;
  } catch {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start !== -1 && end > start) {
      return JSON.parse(cleaned.slice(start, end + 1)) as Record<string, unknown>;
    }
    throw new Error("تعذر قراءة بيانات التصميم JSON من استجابة النموذج.");
  }
}

function normalizeBlueprint(raw: Record<string, unknown>, customW: number | null, customD: number | null) {
  const ALLOWED_FLOORS = new Set(["walnut", "oak", "marble_light", "marble_dark", "concrete", "whitewash"]);
  const ALLOWED_MOODS = new Set(["daylight", "golden", "night"]);
  const ALLOWED_WALLS = new Set(["back", "left", "right"]);
  const ALLOWED_TYPES = new Set([
    "bed_king",
    "bed_single",
    "sofa_3seat",
    "accent_chair",
    "coffee_table",
    "side_table",
    "wardrobe",
    "bookshelf",
    "tv_console",
    "area_rug",
    "art_frame",
    "floor_lamp",
    "olive_plant",
    "ottoman",
    "vanity",
    "bathtub",
    "dining_set",
  ]);
  const ALLOWED_FINISHES = new Set(["fabric", "velvet", "leather", "marble", "wood", "metal"]);

  const clampNum = (v: unknown, min: number, max: number, fallback: number) => {
    const n = typeof v === "number" ? v : Number(v);
    return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : fallback;
  };
  const safeHex = (v: unknown, fallback: string) =>
    typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v.trim()) ? v.trim() : fallback;

  const widthMeters = customW ?? clampNum(raw.widthMeters, 3.2, 12.0, 5.0);
  const depthMeters = customD ?? clampNum(raw.depthMeters, 3.2, 12.0, 4.4);
  const heightMeters = clampNum(raw.heightMeters, 2.6, 4.5, 3.0);

  const rawItems = Array.isArray(raw.items) ? raw.items : [];
  const items = rawItems
    .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === "object"))
    .slice(0, 28)
    .map((it, idx) => {
      const type = typeof it.type === "string" && ALLOWED_TYPES.has(it.type) ? it.type : "accent_chair";
      const finish = typeof it.finish === "string" && ALLOWED_FINISHES.has(it.finish) ? it.finish : "fabric";
      return {
        type,
        nameAr: typeof it.nameAr === "string" && it.nameAr.trim() ? it.nameAr.trim() : `قطعة أثاث ${idx + 1}`,
        x: clampNum(it.x, -widthMeters / 2 + 0.35, widthMeters / 2 - 0.35, 0),
        z: clampNum(it.z, -depthMeters / 2 + 0.35, depthMeters / 2 - 0.35, 0),
        rotationDeg: clampNum(it.rotationDeg, -180, 360, 0),
        widthScale: clampNum(it.widthScale, 0.65, 1.6, 1),
        depthScale: clampNum(it.depthScale, 0.65, 1.6, 1),
        heightScale: clampNum(it.heightScale, 0.75, 1.4, 1),
        colorHex: safeHex(it.colorHex, "#d8cfc2"),
        finish,
      };
    });

  return {
    roomTypeAr:
      typeof raw.roomTypeAr === "string" && raw.roomTypeAr.trim() ? raw.roomTypeAr.trim() : "غرفة مخصصة 3D",
    summaryAr:
      typeof raw.summaryAr === "string" && raw.summaryAr.trim()
        ? raw.summaryAr.trim()
        : "تم تحليل الغرفة وإعادة بناء توزيع الأثاث والخامات والألوان ثلاثياً.",
    widthMeters,
    depthMeters,
    heightMeters,
    wallColorHex: safeHex(raw.wallColorHex, "#eae4dc"),
    accentWallColorHex: safeHex(raw.accentWallColorHex, "#45352e"),
    floorStyle: typeof raw.floorStyle === "string" && ALLOWED_FLOORS.has(raw.floorStyle) ? raw.floorStyle : "oak",
    lightingMood: typeof raw.lightingMood === "string" && ALLOWED_MOODS.has(raw.lightingMood) ? raw.lightingMood : "golden",
    hasWindow: typeof raw.hasWindow === "boolean" ? raw.hasWindow : true,
    windowWall: typeof raw.windowWall === "string" && ALLOWED_WALLS.has(raw.windowWall) ? raw.windowWall : "back",
    items,
  };
}

function mapGeminiError(msg: string): { status: number; message: string } {
  if (/free tier is not available|billing/i.test(msg)) {
    return {
      status: 403,
      message:
        "الطبقة المجانية غير متاحة لمفتاح Gemini الحالي. يمكنك اختيار مفتاح مدفوع في Settings > Secrets أو التبديل إلى مزود OpenRouter المجاني.",
    };
  }
  if (/PERMISSION_DENIED|API_KEY_INVALID|403|401/i.test(msg)) {
    return {
      status: 403,
      message: "مفتاح GEMINI_API_KEY غير صالح أو يفتقر للصلاحية. يرجى مراجعة Settings > Secrets.",
    };
  }
  if (/NOT_FOUND|404/i.test(msg)) {
    return {
      status: 404,
      message: "نموذج Gemini المحدد غير متاح حالياً. جرب نموذجاً آخر من القائمة.",
    };
  }
  if (/RESOURCE_EXHAUSTED|429/i.test(msg)) {
    return {
      status: 429,
      message: "تم تجاوز حد الطلبات المؤقت لـ Gemini. حاول بعد قليل أو اختر نموذجاً آخر.",
    };
  }
  return { status: 500, message: `حدث خطأ في Gemini: ${msg}` };
}

function mapOpenRouterError(statusCode: number, rawBody: string): { status: number; message: string } {
  if (statusCode === 401 || statusCode === 403) {
    return {
      status: 403,
      message: "مفتاح OPENROUTER_API_KEY غير صالح أو غير مفعّل. يرجى التحقق منه في Settings > Secrets.",
    };
  }
  if (statusCode === 402) {
    return {
      status: 402,
      message: "النموذج المختار في OpenRouter يتطلب رصيداً. اختر نموذجاً مجانياً ينتهي بـ (:free).",
    };
  }
  if (statusCode === 404) {
    return {
      status: 404,
      message: "نموذج OpenRouter المحدد غير متاح حالياً. اختر نموذجاً آخر من القائمة.",
    };
  }
  if (statusCode === 429) {
    return {
      status: 429,
      message: "تم الوصول للحد المؤقت لهذا النموذج المجاني على OpenRouter. جرّب نموذجاً مجانياً آخر أو OpenRouter Free Router.",
    };
  }
  return { status: statusCode >= 400 ? statusCode : 500, message: `خطأ من OpenRouter (${statusCode}): ${rawBody.slice(0, 220)}` };
}

async function callOpenRouterChat(params: {
  apiKey: string;
  model: string;
  messages: Array<{ role: "system" | "user"; content: unknown }>;
  maxTokens?: number;
}) {
  const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${params.apiKey}`,
      "Content-Type": "application/json",
      "HTTP-Referer": process.env.APP_URL || "http://localhost:3000",
      "X-Title": "3D Interior Design Studio",
    },
    body: JSON.stringify({
      model: params.model,
      messages: params.messages,
      max_tokens: params.maxTokens ?? 2200,
    }),
  });

  const textBody = await response.text();
  if (!response.ok) {
    const mapped = mapOpenRouterError(response.status, textBody);
    const err = new Error(mapped.message) as Error & { statusCode?: number };
    err.statusCode = mapped.status;
    throw err;
  }

  const parsed = JSON.parse(textBody) as {
    model?: string;
    choices?: Array<{ message?: { content?: string | Array<{ text?: string }> } }>;
  };

  const content = parsed.choices?.[0]?.message?.content;
  const outputText =
    typeof content === "string"
      ? content
      : Array.isArray(content)
      ? content.map((p) => p.text || "").join("\n")
      : "";

  return {
    text: outputText.trim(),
    actualModel: parsed.model || params.model,
  };
}

function resolveRequestedProvider(reqProvider: unknown): ApiProvider {
  if (reqProvider === "gemini" || reqProvider === "openrouter") {
    return reqProvider;
  }
  return serverSettings.activeProvider;
}

function resolveRequestedModel(provider: ApiProvider, reqModel: unknown): string {
  if (provider === "gemini") {
    if (typeof reqModel === "string" && VALID_GEMINI_MODEL_IDS.has(reqModel)) {
      return reqModel;
    }
    return serverSettings.geminiModel;
  }
  if (typeof reqModel === "string" && OPENROUTER_FREE_MODEL_REGEX.test(reqModel.trim())) {
    return reqModel.trim();
  }
  return serverSettings.openrouterModel;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "14mb" }));

  // Public provider/model metadata + configuration booleans (never exposes secrets)
  app.get("/api/settings/providers", async (req, res) => {
    const forceRefresh = req.query.refresh === "1";
    const openrouterModels = await getOpenRouterFreeVisionModels(forceRefresh);

    res.json({
      activeProvider: serverSettings.activeProvider,
      customPrompt: serverSettings.customPrompt,
      providers: {
        gemini: {
          configured: isGeminiConfigured(),
          selectedModel: serverSettings.geminiModel,
          models: GEMINI_MODELS,
        },
        openrouter: {
          configured: isOpenRouterConfigured(),
          selectedModel: serverSettings.openrouterModel,
          models: openrouterModels,
        },
      },
    });
  });

  // Independent per-provider key & model connectivity test
  app.post("/api/settings/test-provider", async (req, res) => {
    const body = req.body as { provider?: unknown; model?: unknown };
    if (body.provider !== "gemini" && body.provider !== "openrouter") {
      res.status(400).json({ ok: false, error: "مزود الخدمة غير معروف." });
      return;
    }

    const provider: ApiProvider = body.provider;
    const model = resolveRequestedModel(provider, body.model);

    if (provider === "gemini") {
      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          ok: false,
          error: "مفتاح GEMINI_API_KEY غير مضاف في Settings > Secrets. هذا المزود مفصول تماماً عن OpenRouter.",
        });
        return;
      }
      try {
        const result = await ai.models.generateContent({
          model,
          contents: "Reply with the single word: OK",
        });
        const reply = (result.text ?? "").trim();
        res.json({
          ok: true,
          provider: "gemini",
          model,
          message: `تم اختبار مفتاح Gemini بنجاح على النموذج (${model})${reply ? " — متصل وجاهز!" : "."}`,
        });
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        const mapped = mapGeminiError(msg);
        res.status(mapped.status).json({ ok: false, provider: "gemini", model, error: mapped.message });
      }
      return;
    }

    // OpenRouter isolated test — never checks or touches GEMINI_API_KEY
    const orKey = getOpenRouterApiKey();
    if (!orKey) {
      res.status(503).json({
        ok: false,
        error: "مفتاح OPENROUTER_API_KEY غير مضاف في Settings > Secrets. هذا المزود مفصول تماماً عن Gemini.",
      });
      return;
    }

    try {
      const result = await callOpenRouterChat({
        apiKey: orKey,
        model,
        messages: [{ role: "user", content: "Reply with the single word: OK" }],
        maxTokens: 16,
      });
      res.json({
        ok: true,
        provider: "openrouter",
        model: result.actualModel,
        message: `تم اختبار مفتاح OpenRouter بنجاح (${result.actualModel}) — يعمل بشكل مستقل وجاهز بالكامل!`,
      });
    } catch (err: unknown) {
      const status =
        err && typeof err === "object" && "statusCode" in err && typeof err.statusCode === "number"
          ? err.statusCode
          : 500;
      const msg = err instanceof Error ? err.message : "فشل اختبار OpenRouter";
      res.status(status).json({ ok: false, provider: "openrouter", model, error: msg });
    }
  });

  // Independent save & activate single provider
  app.post("/api/settings/save-provider", (req, res) => {
    const body = req.body as {
      provider?: unknown;
      model?: unknown;
      customPrompt?: unknown;
    };

    if (body.provider !== "gemini" && body.provider !== "openrouter") {
      res.status(400).json({ ok: false, error: "مزود الخدمة غير صالح." });
      return;
    }

    const provider: ApiProvider = body.provider;
    const model = resolveRequestedModel(provider, body.model);
    if (provider === "gemini") {
      serverSettings.geminiModel = model;
    } else {
      serverSettings.openrouterModel = model;
    }
    serverSettings.activeProvider = provider;

    if (typeof body.customPrompt === "string") {
      serverSettings.customPrompt = body.customPrompt.trim().slice(0, 800);
    }

    const configured = provider === "gemini" ? isGeminiConfigured() : isOpenRouterConfigured();
    res.json({
      ok: true,
      activeProvider: provider,
      model,
      configured,
      message: configured
        ? `تم حفظ وتفعيل ${provider === "gemini" ? "Gemini" : "OpenRouter"} (${model}) كمزود أساسي لجميع وظائف الموقع.`
        : `تم حفظ تفضيل ${provider === "gemini" ? "Gemini" : "OpenRouter"} (${model}). تأكد من إضافة مفتاحه في Settings > Secrets.`,
    });
  });

  // Analyze room image -> 3D Blueprint (routes strictly to chosen single provider)
  app.post("/api/analyze-room", async (req, res) => {
    try {
      const body = req.body as {
        imageBase64?: unknown;
        mimeType?: unknown;
        roomHint?: unknown;
        customWidth?: unknown;
        customDepth?: unknown;
        provider?: unknown;
        model?: unknown;
        customPrompt?: unknown;
      };

      if (typeof body.imageBase64 !== "string" || body.imageBase64.length < 32) {
        res.status(400).json({ error: "الصورة المرفوعة غير صالحة." });
        return;
      }
      if (body.imageBase64.length > MAX_BASE64_LENGTH) {
        res.status(413).json({ error: "حجم الصورة كبير جداً. يرجى اختيار صورة أصغر." });
        return;
      }
      const mimeType = typeof body.mimeType === "string" ? body.mimeType.toLowerCase() : "";
      if (!ALLOWED_MIME_TYPES.has(mimeType)) {
        res.status(400).json({ error: "صيغة الصورة غير مدعومة. استخدم JPG أو PNG أو WebP." });
        return;
      }

      const provider = resolveRequestedProvider(body.provider);
      const model = resolveRequestedModel(provider, body.model);
      const extraPrompt =
        typeof body.customPrompt === "string" && body.customPrompt.trim()
          ? body.customPrompt.trim().slice(0, 800)
          : serverSettings.customPrompt;

      const roomHint =
        typeof body.roomHint === "string" && body.roomHint.trim()
          ? body.roomHint.trim().slice(0, 60)
          : "تلقائي";
      const customW =
        typeof body.customWidth === "number" &&
        Number.isFinite(body.customWidth) &&
        body.customWidth >= 2.5 &&
        body.customWidth <= 16
          ? body.customWidth
          : null;
      const customD =
        typeof body.customDepth === "number" &&
        Number.isFinite(body.customDepth) &&
        body.customDepth >= 2.5 &&
        body.customDepth <= 16
          ? body.customDepth
          : null;

      const dimensionInstruction =
        customW && customD
          ? `Use exact room dimensions: widthMeters=${customW}, depthMeters=${customD}.`
          : `Estimate realistic room widthMeters (3.5..9.5) and depthMeters (3.5..9.5) from visual perspective and furniture proportions.`;

      const basePrompt = [
        "Analyze this interior room photograph and reconstruct an accurate 3D floor-plan blueprint.",
        `User room hint: ${roomHint}.`,
        dimensionInstruction,
        "Coordinate system: Room center is (0, 0). Back wall is at z = -depthMeters/2, front opening is at z = +depthMeters/2, left wall at x = -widthMeters/2, right wall at x = +widthMeters/2.",
        "Place furniture realistically inside [-widthMeters/2 + 0.4, widthMeters/2 - 0.4] and [-depthMeters/2 + 0.4, depthMeters/2 - 0.4] so nothing clips outside walls or overlaps badly.",
        "For beds against the back wall, set rotationDeg=0 so the headboard sits near the back wall; place nightstands beside the bed head; place area_rug beneath the bed or sofa.",
        "For wall art (art_frame), place it close to the wall it hangs on (e.g. z near -depthMeters/2 + 0.12 if on back wall).",
        "Detect accurate HEX colors and PBR finishes (fabric, velvet, leather, marble, wood, metal) matching the photo.",
        extraPrompt ? `Additional designer instruction: ${extraPrompt}` : "",
      ]
        .filter(Boolean)
        .join(" ");

      if (provider === "gemini") {
        const ai = getGeminiClient();
        if (!ai) {
          res.status(503).json({
            error: "مفتاح GEMINI_API_KEY غير مضاف. يمكنك إعداده في Settings > Secrets أو التبديل إلى OpenRouter من الإعدادات.",
          });
          return;
        }

        let response;
        let lastErr: unknown;
        for (let attempt = 0; attempt < 2; attempt += 1) {
          try {
            response = await ai.models.generateContent({
              model,
              contents: {
                parts: [
                  { inlineData: { mimeType, data: body.imageBase64 } },
                  { text: basePrompt },
                ],
              },
              config: {
                systemInstruction:
                  "You are a senior architectural 3D spatial reconstruction specialist. Convert any interior room photo (any aspect ratio or resolution) into a clean, accurate, collision-free 3D room JSON blueprint.",
                responseMimeType: "application/json",
                responseSchema: ROOM_BLUEPRINT_SCHEMA,
              },
            });
            break;
          } catch (err) {
            lastErr = err;
            const errMsg = err instanceof Error ? err.message : String(err);
            if (!/503|UNAVAILABLE|ECONNRESET|ETIMEDOUT/i.test(errMsg) || attempt === 1) {
              throw err;
            }
            await new Promise((r) => setTimeout(r, 800));
          }
        }

        const rawText = (response?.text ?? "").trim();
        if (!rawText) {
          res.status(502).json({ error: "لم يُرجع Gemini بيانات صالحة. حاول بصورة أوضح." });
          return;
        }

        const blueprint = normalizeBlueprint(extractJsonObject(rawText), customW, customD);
        res.json({ blueprint, providerUsed: "gemini", modelUsed: model });
        return;
      }

      // OpenRouter isolated execution path
      const orKey = getOpenRouterApiKey();
      if (!orKey) {
        res.status(503).json({
          error: "مفتاح OPENROUTER_API_KEY غير مضاف في Settings > Secrets. يمكنك إضافته أو اختيار Gemini من الإعدادات.",
        });
        return;
      }

      const jsonContract = [
        "Return ONLY valid raw JSON (no markdown fences, no commentary) matching this exact structure:",
        "{",
        '  "roomTypeAr": string (Arabic room name),',
        '  "summaryAr": string (Arabic 1-2 sentence architectural summary),',
        '  "widthMeters": number (3.2..12.0),',
        '  "depthMeters": number (3.2..12.0),',
        '  "heightMeters": number (2.6..4.5),',
        '  "wallColorHex": "#RRGGBB",',
        '  "accentWallColorHex": "#RRGGBB",',
        '  "floorStyle": "walnut" | "oak" | "marble_light" | "marble_dark" | "concrete" | "whitewash",',
        '  "lightingMood": "daylight" | "golden" | "night",',
        '  "hasWindow": boolean,',
        '  "windowWall": "back" | "left" | "right",',
        '  "items": [',
        '    { "type": "bed_king|bed_single|sofa_3seat|accent_chair|coffee_table|side_table|wardrobe|bookshelf|tv_console|area_rug|art_frame|floor_lamp|olive_plant|ottoman|vanity|bathtub|dining_set",',
        '      "nameAr": string, "x": number, "z": number, "rotationDeg": number,',
        '      "widthScale": number (0.65..1.6), "depthScale": number (0.65..1.6), "heightScale": number (0.75..1.4),',
        '      "colorHex": "#RRGGBB", "finish": "fabric|velvet|leather|marble|wood|metal" }',
        "  ]",
        "}",
      ].join("\n");

      const orResult = await callOpenRouterChat({
        apiKey: orKey,
        model,
        messages: [
          {
            role: "system",
            content:
              "You are a senior architectural 3D spatial reconstruction specialist. Always respond strictly with valid JSON matching the requested schema.",
          },
          {
            role: "user",
            content: [
              { type: "text", text: `${basePrompt}\n\n${jsonContract}` },
              {
                type: "image_url",
                image_url: { url: `data:${mimeType};base64,${body.imageBase64}` },
              },
            ],
          },
        ],
      });

      if (!orResult.text) {
        res.status(502).json({ error: "لم يُرجع OpenRouter بيانات صالحة. جرّب نموذجاً آخر من الإعدادات." });
        return;
      }

      const blueprint = normalizeBlueprint(extractJsonObject(orResult.text), customW, customD);
      res.json({ blueprint, providerUsed: "openrouter", modelUsed: orResult.actualModel });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error("[analyze-room] error:", msg);

      const status =
        err && typeof err === "object" && "statusCode" in err && typeof err.statusCode === "number"
          ? err.statusCode
          : null;
      if (status) {
        res.status(status).json({ error: msg });
        return;
      }
      const mapped = mapGeminiError(msg);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  // Generate architectural & visual prompt from room photo using active single provider
  app.post("/api/generate-prompt", async (req, res) => {
    try {
      const body = req.body as {
        imageBase64?: unknown;
        mimeType?: unknown;
        roomHint?: unknown;
        provider?: unknown;
        model?: unknown;
        customPrompt?: unknown;
      };

      if (typeof body.imageBase64 !== "string" || body.imageBase64.length < 32) {
        res.status(400).json({ error: "يرجى رفع صورة صالحة لكتابة البرومبت." });
        return;
      }
      if (body.imageBase64.length > MAX_BASE64_LENGTH) {
        res.status(413).json({ error: "حجم الصورة كبير جداً." });
        return;
      }
      const mimeType = typeof body.mimeType === "string" ? body.mimeType.toLowerCase() : "";
      if (!ALLOWED_MIME_TYPES.has(mimeType)) {
        res.status(400).json({ error: "صيغة الصورة غير مدعومة." });
        return;
      }

      const provider = resolveRequestedProvider(body.provider);
      const model = resolveRequestedModel(provider, body.model);
      const roomHint = typeof body.roomHint === "string" && body.roomHint.trim() ? body.roomHint.trim() : "تلقائي";
      const extra = typeof body.customPrompt === "string" ? body.customPrompt.trim().slice(0, 600) : "";

      const promptInstruction = [
        `Analyze this interior room image (hint: ${roomHint}) and write a comprehensive, professional architectural design prompt in Arabic AND English (clearly separated).`,
        "Include spatial layout, furniture arrangement, exact materials/textures, color palette, lighting mood, and architectural style.",
        extra ? `Additional direction: ${extra}` : "",
      ]
        .filter(Boolean)
        .join(" ");

      if (provider === "gemini") {
        const ai = getGeminiClient();
        if (!ai) {
          res.status(503).json({ error: "مفتاح GEMINI_API_KEY غير مضاف في Settings > Secrets." });
          return;
        }
        const result = await ai.models.generateContent({
          model,
          contents: {
            parts: [
              { inlineData: { mimeType, data: body.imageBase64 } },
              { text: promptInstruction },
            ],
          },
        });
        const text = (result.text ?? "").trim();
        res.json({ promptText: text, providerUsed: "gemini", modelUsed: model });
        return;
      }

      const orKey = getOpenRouterApiKey();
      if (!orKey) {
        res.status(503).json({ error: "مفتاح OPENROUTER_API_KEY غير مضاف في Settings > Secrets." });
        return;
      }

      const result = await callOpenRouterChat({
        apiKey: orKey,
        model,
        messages: [
          {
            role: "user",
            content: [
              { type: "text", text: promptInstruction },
              { type: "image_url", image_url: { url: `data:${mimeType};base64,${body.imageBase64}` } },
            ],
          },
        ],
        maxTokens: 1200,
      });

      res.json({ promptText: result.text, providerUsed: "openrouter", modelUsed: result.actualModel });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      const status =
        err && typeof err === "object" && "statusCode" in err && typeof err.statusCode === "number"
          ? err.statusCode
          : null;
      if (status) {
        res.status(status).json({ error: msg });
        return;
      }
      const mapped = mapGeminiError(msg);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  const isProd = process.env.NODE_ENV === "production";
  if (!isProd) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("/{*path}", (_req, res) => {
      const indexHtml = path.join(distDir, "index.html");
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send("Build output not found.");
      }
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`3D Interior Studio server listening on http://localhost:${PORT}`);
  });
}

startServer();
