import "server-only";

import type { ItineraryResult } from "@/lib/types";

export function aiProviderReady() {
  return Boolean(process.env.GEMINI_API_KEY);
}

function extractText(responseBody: unknown) {
  const data = responseBody as {
    candidates?: Array<{
      content?: {
        parts?: Array<{
          text?: string;
        }>;
      };
    }>;
  };

  return data.candidates?.[0]?.content?.parts?.map((part) => part.text ?? "").join("") ?? "";
}

function stripJsonFence(value: string) {
  return value.replace(/^```json\s*/i, "").replace(/^```\s*/i, "").replace(/\s*```$/i, "").trim();
}

export async function maybeEnhanceCopy(
  draft: ItineraryResult,
): Promise<Partial<ItineraryResult> | null> {
  if (!aiProviderReady()) {
    return null;
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return null;
  }

  const prompt = [
    "你是中文城市出行产品的文案编辑。",
    "请基于给定的深圳一日行程，输出更自然、克制、适合移动端阅读的中文文案。",
    "不要改动事实，不要虚构地点，不要改动预算数字，不要改动站点名称。",
    '只返回 JSON，结构必须为 {"title":"","summary":"","shareBlurb":"","routeStrategy":"","notes":["","",""]}。',
    "summary 控制在 90 字以内。",
    "notes 必须正好 3 条，每条不超过 28 字。",
    "",
    JSON.stringify({
      title: draft.title,
      summary: draft.summary,
      shareBlurb: draft.shareBlurb,
      routeStrategy: draft.routeStrategy,
      notes: draft.notes,
      budgetLabel: draft.budgetLabel,
      transportSummary: draft.transportSummary,
      stops: draft.stops.map((stop) => stop.name),
    }),
  ].join("\n");

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          contents: [
            {
              parts: [{ text: prompt }],
            },
          ],
          generationConfig: {
            temperature: 0.5,
            topP: 0.9,
            responseMimeType: "application/json",
          },
        }),
        cache: "no-store",
      },
    );

    if (!response.ok) {
      return null;
    }

    const body = (await response.json()) as unknown;
    const text = stripJsonFence(extractText(body));
    if (!text) {
      return null;
    }

    const parsed = JSON.parse(text) as {
      title?: string;
      summary?: string;
      shareBlurb?: string;
      routeStrategy?: string;
      notes?: string[];
    };

    if (
      !parsed.title ||
      !parsed.summary ||
      !parsed.shareBlurb ||
      !parsed.routeStrategy ||
      !Array.isArray(parsed.notes) ||
      parsed.notes.length !== 3
    ) {
      return null;
    }

    return {
      title: parsed.title.trim(),
      summary: parsed.summary.trim(),
      shareBlurb: parsed.shareBlurb.trim(),
      routeStrategy: parsed.routeStrategy.trim(),
      notes: parsed.notes.map((note) => note.trim()).filter(Boolean).slice(0, 3),
    };
  } catch {
    return null;
  }
}
