// Outils exécutés dans le navigateur quand le modèle les demande.
// ⚠ Les noms et paramètres doivent correspondre à ceux vus pendant le SFT (tool_data.py).

export type UiLang = 'fr' | 'en';

export interface ToolDef {
  /** Schéma OpenAI envoyé au modèle (descriptions COURTES : fenêtre de 512 tokens). */
  schema: {
    type: 'function';
    function: { name: string; description: string; parameters: Record<string, unknown> };
  };
  label: Record<UiLang, string>;
  run: (args: Record<string, unknown>) => unknown | Promise<unknown>;
}

export function evaluateExpression(expression: string): number {
  const src = expression.replace(/×/g, '*').replace(/÷/g, '/').replace(/,/g, '.').replace(/\s+/g, '');
  let pos = 0;

  const parseExpr = (): number => {
    let value = parseTerm();
    while (src[pos] === '+' || src[pos] === '-') {
      const op = src[pos++];
      const rhs = parseTerm();
      value = op === '+' ? value + rhs : value - rhs;
    }
    return value;
  };

  const parseTerm = (): number => {
    let value = parseUnary();
    while (src[pos] === '*' || src[pos] === '/' || src[pos] === '%') {
      const op = src[pos++];
      const rhs = parseUnary();
      value = op === '*' ? value * rhs : op === '/' ? value / rhs : value % rhs;
    }
    return value;
  };

  const parseUnary = (): number => {
    if (src[pos] === '-') {
      pos++;
      return -parseUnary();
    }
    if (src[pos] === '+') {
      pos++;
      return parseUnary();
    }
    return parsePow();
  };

  const parsePow = (): number => {
    const base = parseAtom();
    if (src[pos] === '^') {
      pos++;
      return base ** parseUnary();
    }
    return base;
  };

  const parseAtom = (): number => {
    if (src[pos] === '(') {
      pos++;
      const value = parseExpr();
      if (src[pos++] !== ')') throw new Error('Parenthèse manquante');
      return value;
    }
    const match = /^\d+(\.\d+)?/.exec(src.slice(pos));
    if (!match) throw new Error('Expression invalide');
    pos += match[0].length;
    return parseFloat(match[0]);
  };

  const result = parseExpr();
  if (pos !== src.length) throw new Error('Expression invalide');
  if (!Number.isFinite(result)) throw new Error('Résultat indéfini');
  return result;
}

export const TOOLS: Record<string, ToolDef> = {
  calculator: {
    schema: {
      type: 'function',
      function: {
        name: 'calculator',
        description: 'Calcule une expression arithmétique.',
        parameters: {
          type: 'object',
          properties: { expression: { type: 'string', description: 'Ex : 12*(3+4)' } },
          required: ['expression'],
        },
      },
    },
    label: { fr: 'Calculatrice', en: 'Calculator' },
    run: (args) => {
      const expression = String(args.expression ?? args.expr ?? Object.values(args)[0] ?? '');
      return { expression, result: evaluateExpression(expression) };
    },
  },

  get_current_time: {
    schema: {
      type: 'function',
      function: {
        name: 'get_current_time',
        description: 'Donne la date et l’heure actuelles.',
        parameters: {
          type: 'object',
          properties: { timezone: { type: 'string', description: 'Ex : Europe/Paris' } },
        },
      },
    },
    label: { fr: 'Date et heure', en: 'Date & time' },
    run: (args) => {
      const timeZone =
        typeof args.timezone === 'string' && args.timezone
          ? args.timezone
          : Intl.DateTimeFormat().resolvedOptions().timeZone;
      const datetime = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'full', timeStyle: 'short', timeZone }).format(
        new Date(),
      );
      return { timezone: timeZone, datetime };
    },
  },

  get_weather: {
    schema: {
      type: 'function',
      function: {
        name: 'get_weather',
        description: 'Météo actuelle d’une ville.',
        parameters: {
          type: 'object',
          properties: { city: { type: 'string', description: 'Ex : Paris' } },
          required: ['city'],
        },
      },
    },
    label: { fr: 'Météo', en: 'Weather' },
    run: async (args) => {
      const city = String(args.city ?? args.location ?? '').trim();
      if (!city) throw new Error('Ville manquante');

      const geo = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=fr`,
      ).then((r) => r.json());
      const place = geo?.results?.[0];
      if (!place) throw new Error(`Ville introuvable : ${city}`);

      const weather = await fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,wind_speed_10m`,
      ).then((r) => r.json());

      return {
        city: place.name,
        country: place.country,
        temperature_c: weather?.current?.temperature_2m,
        wind_kmh: weather?.current?.wind_speed_10m,
      };
    },
  },
};

export const toolSchemas = Object.values(TOOLS).map((tool) => tool.schema);
