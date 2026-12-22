/** API SparksLyse (compatible OpenAI) : historique complet et appels d'outils. */
export const SPARKSLYSE_API_URL = "https://api.sparkslyse.tech/v1/chat/completions";

const configuredGradioUrl = (import.meta.env.PUBLIC_CHAT_API_URL ?? "").trim();

/**
 * Space Hugging Face (Gradio) de SparksLyse-336M.
 * En local, `/api` passe par le proxy Vite, qui ajoute le token HF côté serveur.
 * En production, `PUBLIC_CHAT_API_URL` pointe vers le Worker Cloudflare (`worker/`).
 */
export const GRADIO_API_URL: string = (
  configuredGradioUrl || (import.meta.env.DEV ? "/api" : "https://electrolynx-sparkslyse-320m.hf.space")
).replace(/\/+$/, "");

export const GRADIO_GENERATE_PATH = "/gradio_api/call/generate";

export type GenerationParams = {
  maxNewTokens: number;
  temperature: number;
  topP: number;
  repetitionPenalty: number;
};

export const GENERATION_BOUNDS = {
  maxNewTokens: { min: 16, max: 256 },
  temperature: { min: 0.0, max: 1.0 },
  topP: { min: 0.1, max: 1.0 },
  repetitionPenalty: { min: 1.0, max: 1.5 },
} as const;

export const DEFAULT_GENERATION_PARAMS: GenerationParams = {
  maxNewTokens: 128,
  temperature: 0.5,
  topP: 0.9,
  repetitionPenalty: 1.15,
};

export type Provider = "sparkslyse-api" | "gradio";

export type ModelInfo = {
  id: string;
  name: string;
  provider: Provider;
  params?: string;
  /** Taille de la fenêtre de contexte. Absente : tout l'historique est envoyé. */
  contextTokens?: number;
  vocab?: string;
  /** Le modèle peut appeler les outils du navigateur (calculatrice, heure, météo). */
  tools: boolean;
  description: { fr: string; en: string };
  url?: string;
  available: boolean;
};

export const MODELS: ModelInfo[] = [
  {
    id: "sparkslyse-320m-instruct",
    name: "SparksLyse-320M",
    provider: "sparkslyse-api",
    params: "320M",
    contextTokens: 8192,
    vocab: "49 280",
    tools: true,
    description: {
      fr: "",
      en: "",
    },
    url: "https://huggingface.co/SparksLyse-Community/SparksLyse-320M-Instruct",
    available: true,
  },
  {
    id: "sparkslyse-336m-instruct",
    name: "SparksLyse-336M",
    provider: "gradio",
    params: "336M",
    contextTokens: 512,
    vocab: "32 005",
    tools: false,
    description: {
      fr: "Modèle causal de 24 couches, entraîné sur Wikipédia FR/EN.",
      en: "24-layer causal model trained on French and English Wikipedia.",
    },
    url: "https://huggingface.co/SparksLyse-Community/SparksLyse-336M-Instruct",
    available: true,
  },
  {
    id: "lyse-67m",
    name: "Lyse-67M",
    provider: "gradio",
    params: "67M",
    contextTokens: 512,
    vocab: "32 000",
    tools: false,
    description: {
      fr: "Modèle ultra-léger, pré-entraînement et SFT.",
      en: "Ultra-light model, pre-training and SFT.",
    },
    url: "https://huggingface.co/Tonnyxu12312/Lyse-67M",
    available: false,
  },
];

export const DEFAULT_MODEL_ID = MODELS.find((m) => m.available)!.id;

export function getModel(id: string): ModelInfo {
  return MODELS.find((m) => m.id === id) ?? MODELS.find((m) => m.id === DEFAULT_MODEL_ID)!;
}

export function endpointOf(model: ModelInfo): string {
  return model.provider === "gradio" ? GRADIO_API_URL : SPARKSLYSE_API_URL;
}

/** Tokens réservés à la réponse du modèle dans la fenêtre de contexte. */
export const RESPONSE_TOKEN_RESERVE = 160;

/** Budget de contexte pour l'historique, ou `null` si le modèle reçoit tout l'historique. */
export function contextBudget(model: ModelInfo): number | null {
  return model.contextTokens ? model.contextTokens - RESPONSE_TOKEN_RESERVE : null;
}

export const MAX_TOOL_ROUNDS = 3;
export const MAX_RESULT_FOR_MODEL = 400;
export const MAX_RESULT_DISPLAY = 4000;

export const LINKS = {
  github: "https://github.com/SparksLyse-Community",
  huggingface: "https://huggingface.co/SparksLyse-Community",
  training: "https://github.com/SparksLyse-Community/sparkslyse-training-application",
  source: "https://github.com/SparksLyse-Community/SparksLyse-Community.github.io",
};
