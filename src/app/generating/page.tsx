import { GeneratingClient } from "@/components/generating-client";

export default async function GeneratingPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const resolved = await searchParams;
  const payload = typeof resolved.payload === "string" ? resolved.payload : null;

  return <GeneratingClient payload={payload} />;
}
