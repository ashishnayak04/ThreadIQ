import { FittingRoom } from "@/components/studio/fitting-room";

export default async function TryOnPage({
  searchParams,
}: {
  searchParams: Promise<{
    piece?: string | string[];
    live?: string | string[];
  }>;
}) {
  const { piece, live } = await searchParams;
  const id =
    typeof piece === "string" && piece.length <= 100 ? piece : undefined;
  return (
    <FittingRoom
      key={id ?? "fitting-room"}
      initialClosetItem={id}
      openLive={live === "1"}
    />
  );
}
