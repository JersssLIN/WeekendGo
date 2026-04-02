import { notFound } from "next/navigation";

import { ResultClient } from "@/components/itinerary/result-client";
import { generateItinerary } from "@/lib/itinerary/engine";
import { parseItineraryId } from "@/lib/itinerary/id";
import { validateGenerationInput } from "@/lib/validation";

export default async function ItineraryPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  try {
    const parsed = parseItineraryId(id);
    const validated = validateGenerationInput(parsed);
    if (!validated.ok) {
      return notFound();
    }

    const result = await generateItinerary(validated.data);
    return <ResultClient result={result} request={validated.data} />;
  } catch {
    return notFound();
  }
}
