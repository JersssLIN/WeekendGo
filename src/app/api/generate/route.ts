import { NextResponse } from "next/server";

import { generateItinerary } from "@/lib/itinerary/engine";
import { validateGenerationInput } from "@/lib/validation";

export async function POST(request: Request) {
  try {
    const rawBody = (await request.json()) as unknown;
    const validated = validateGenerationInput(rawBody);

    if (!validated.ok) {
      return NextResponse.json(
        {
          ok: false,
          error: validated.error,
        },
        { status: 400 },
      );
    }

    const result = await generateItinerary(validated.data);
    return NextResponse.json({
      ok: true,
      result,
    });
  } catch {
    return NextResponse.json(
      {
        ok: false,
        error: "生成接口出现异常。",
      },
      { status: 500 },
    );
  }
}
