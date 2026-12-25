import { proxyBinary } from "@/lib/api";

// Arquivo cru de /midia/<slug>. Repassa o Range, que o <video> usa para tocar e avançar.
export async function GET(req, { params }) {
  const { name } = await params;
  return proxyBinary(`/api/files/raw/${encodeURIComponent(name)}`, req.headers.get("range"));
}
