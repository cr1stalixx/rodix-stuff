import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/player/$id")({
  head: () => ({ meta: [{ title: "Rodix Player" }] }),
  component: Player,
});

function Player() {
  const { id } = Route.useParams();
  return (
    <iframe
      title="Player profile"
      src={`/profile.html?id=${encodeURIComponent(id)}`}
      className="block h-screen w-full border-0 bg-[#272b30]"
    />
  );
}
