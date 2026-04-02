import { NextResponse } from "next/server";

import { generateItinerary } from "@/lib/itinerary/engine";
import { parseItineraryId } from "@/lib/itinerary/id";
import { validateGenerationInput } from "@/lib/validation";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const parsed = parseItineraryId(id);
    const validated = validateGenerationInput(parsed);

    if (!validated.ok) {
      return NextResponse.json({ ok: false, error: validated.error }, { status: 400 });
    }

    const result = await generateItinerary(validated.data);
    return NextResponse.json({ ok: true, result });
  } catch {
    return NextResponse.json(
      { ok: false, error: "行程 id 无效。" },
      { status: 400 },
    );
  }
}
