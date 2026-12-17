import { GoogleGenAI } from '@google/genai';
import { env } from '../config/env.js';
import { CATEGORIES } from '../models/Resource.js';

const AI_TIMEOUT_MS = 8000;

function withTimeout(promise, ms = AI_TIMEOUT_MS) {
  return Promise.race([
    promise,
    new Promise((_, reject) =>
      setTimeout(() => reject(new Error('AI request timed out')), ms)
    ),
  ]);
}

function getClient() {
  if (!env.GEMINI_API_KEY || !env.GEMINI_API_KEY.trim()) {
    return null;
  }
  return new GoogleGenAI({ apiKey: env.GEMINI_API_KEY.trim() });
}

function tokenize(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2);
}

function fallbackMatch(need, candidates) {
  const tokens = tokenize(need);
  const scored = candidates.map((item) => {
    const haystack = [
      item.title,
      item.description,
      item.category,
      ...(item.tags || []),
      item.pickupLocation,
    ]
      .join(' ')
      .toLowerCase();

    let hits = 0;
    const matchedWords = [];
    for (const t of tokens) {
      if (haystack.includes(t)) {
        hits += 1;
        if (!matchedWords.includes(t)) matchedWords.push(t);
      }
    }

    return {
      item,
      hits,
      reason:
        matchedWords.length > 0
          ? `Matches your need for "${matchedWords.slice(0, 3).join(', ')}" in ${item.category}.`
          : `Available in ${item.category} near ${item.pickupLocation}.`,
    };
  });

  const relevant = scored.filter((s) => s.hits > 0).sort((a, b) => b.hits - a.hits);
  const top = (relevant.length > 0 ? relevant : scored).slice(0, 5);

  return {
    mode: 'basic',
    modeLabel: 'Basic mode',
    matches: top.map((m) => ({
      resourceId: String(m.item._id),
      reason: m.reason,
    })),
  };
}

export async function matchNeedsWithAI(need, candidates) {
  if (!candidates.length) {
    return { mode: 'basic', modeLabel: 'Basic mode', matches: [] };
  }

  const ai = getClient();
  if (!ai) {
    return fallbackMatch(need, candidates);
  }

  const validIds = new Set(candidates.map((c) => String(c._id)));
  const catalogSummary = candidates.slice(0, 40).map((c) => ({
    id: String(c._id),
    title: c.title,
    category: c.category,
    description: c.description.slice(0, 140),
    tags: c.tags || [],
    pickupLocation: c.pickupLocation,
    maxDays: c.maxDays,
  }));

  const prompt = `You are a helpful community sharing assistant.
A user describes what they need: "${need}"

Here are the currently available items (JSON):
${JSON.stringify(catalogSummary)}

Pick up to 5 items that best fit the user's need. Return ONLY valid JSON in this exact shape, with no markdown fences:
{"matches":[{"resourceId":"<exact id from list>","reason":"<1 short helpful sentence>"}]}`;

  try {
    const response = await withTimeout(
      ai.models.generateContent({
        model: env.GEMINI_MODEL || 'gemini-2.5-flash',
        contents: prompt,
      })
    );

    const raw = (response.text || '').trim().replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
    const parsed = JSON.parse(raw);

    if (!Array.isArray(parsed.matches)) {
      return fallbackMatch(need, candidates);
    }

    const validated = [];
    const seen = new Set();
    for (const m of parsed.matches) {
      const id = String(m.resourceId || '');
      if (validIds.has(id) && !seen.has(id)) {
        seen.add(id);
        validated.push({
          resourceId: id,
          reason: String(m.reason || 'Recommended for your request.').slice(0, 200),
        });
      }
      if (validated.length >= 5) break;
    }

    if (validated.length === 0) {
      return fallbackMatch(need, candidates);
    }

    return {
      mode: 'ai',
      modeLabel: 'AI Match',
      matches: validated,
    };
  } catch {
    return fallbackMatch(need, candidates);
  }
}

const KEYWORD_CATEGORY_MAP = [
  { cat: 'Electronics', keys: ['camera', 'dslr', 'laptop', 'projector', 'speaker', 'mic', 'tripod', 'tablet', 'ipad', 'monitor', 'headphones', 'charger', 'powerbank'] },
  { cat: 'Books & Study', keys: ['book', 'textbook', 'notes', 'calculator', 'study', 'exam', 'novel', 'guide', 'atlas', 'kindle'] },
  { cat: 'Tools', keys: ['drill', 'hammer', 'wrench', 'ladder', 'toolkit', 'screwdriver', 'saw', 'multimeter', 'soldering', 'plumber'] },
  { cat: 'Sports', keys: ['badminton', 'cricket', 'football', 'tennis', 'racket', 'cycle', 'bicycle', 'yoga', 'tent', 'camping', 'dumbbell'] },
  { cat: 'Kitchen', keys: ['blender', 'mixer', 'airfryer', 'oven', 'kettle', 'pan', 'cooker', 'coffee', 'grinder', 'toaster'] },
  { cat: 'Event & Party', keys: ['chair', 'table', 'lights', 'fairy', 'decor', 'board game', 'chess', 'carrom', 'party', 'karaoke', 'gazebo'] },
  { cat: 'Clothing', keys: ['blazer', 'suit', 'saree', 'kurta', 'jacket', 'coat', 'costume', 'formal'] },
];

function fallbackListingAssist(title, notes) {
  const combined = `${title} ${notes}`.toLowerCase();
  let category = 'Other';
  for (const entry of KEYWORD_CATEGORY_MAP) {
    if (entry.keys.some((k) => combined.includes(k))) {
      category = entry.cat;
      break;
    }
  }

  const words = tokenize(`${title} ${notes}`).slice(0, 5);
  const tags = [...new Set(words)];
  const maxDays = category === 'Event & Party' ? 3 : category === 'Books & Study' ? 14 : 7;

  return {
    mode: 'basic',
    modeLabel: 'Basic mode',
    suggestion: {
      category,
      description: `${title.trim()} available to borrow in the community.${notes ? ' ' + notes.trim() : ''} Please handle with care and return clean on time.`,
      tags: tags.length ? tags : [category.toLowerCase().split(' ')[0]],
      maxDays,
      conditionTips: 'Inspect before pickup, include any essential accessories or cables, and note any existing wear.',
    },
  };
}

export async function assistListingWithAI(title, notes = '') {
  const ai = getClient();
  if (!ai) {
    return fallbackListingAssist(title, notes);
  }

  const prompt = `You are helping a resident or college student list an item on ShareSphere, a local sharing platform.
Item title: "${title}"
Extra notes: "${notes}"

Valid categories: ${CATEGORIES.join(', ')}

Return ONLY valid JSON with no markdown fences in this exact shape:
{
  "category": "<one of the valid categories>",
  "description": "<helpful 2-3 sentence listing description>",
  "tags": ["tag1", "tag2", "tag3"],
  "maxDays": <integer between 1 and 30>,
  "conditionTips": "<1-2 sentence tip on what accessories or condition details to mention>"
}`;

  try {
    const response = await withTimeout(
      ai.models.generateContent({
        model: env.GEMINI_MODEL || 'gemini-2.5-flash',
        contents: prompt,
      })
    );

    const raw = (response.text || '').trim().replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
    const parsed = JSON.parse(raw);

    const category = CATEGORIES.includes(parsed.category) ? parsed.category : 'Other';
    const maxDays = Math.min(60, Math.max(1, Number(parsed.maxDays) || 7));
    const tags = Array.isArray(parsed.tags)
      ? parsed.tags.map((t) => String(t).trim().toLowerCase()).filter(Boolean).slice(0, 6)
      : [];

    return {
      mode: 'ai',
      modeLabel: 'AI Assistant',
      suggestion: {
        category,
        description: String(parsed.description || '').trim() || `${title} available to borrow.`,
        tags,
        maxDays,
        conditionTips:
          String(parsed.conditionTips || '').trim() ||
          'Check condition and accessories with the borrower at pickup.',
      },
    };
  } catch {
    return fallbackListingAssist(title, notes);
  }
}
