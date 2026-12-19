export type ToolStatus = "running" | "done" | "error";

/** Un appel d'outil fait par le modèle pendant une réponse. */
export type ToolRun = {
  id: string;
  name: string;
  /** Arguments bruts (JSON) envoyés par le modèle. */
  args: string;
  status: ToolStatus;
  /** Résultat lisible, affiché dans la carte de l'outil. */
  display?: string;
  /** Résultat court renvoyé au modèle. */
  output?: string;
};

/** Un tour intermédiaire de la réponse : texte éventuel puis appels d'outils. */
export type ToolStep = {
  content: string;
  tools: ToolRun[];
};

export type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: number;
  error?: string;
  /** Tours avec appels d'outils, avant la réponse finale (`content`). */
  steps?: ToolStep[];
};

export type Conversation = {
  id: string;
  title: string;
  modelId: string;
  messages: ChatMessage[];
  createdAt: number;
  updatedAt: number;
};
