"use server";
import { revalidatePath, updateTag } from "next/cache";

// Roda depois de cada gravação no painel. Precisa das duas chamadas:
// updateTag derruba os fetch de lib/api.js e revalidatePath, a página pronta.
// Server Function porque updateTag não existe em Route Handler.
export async function revalidateHome() {
  updateTag("home");
  revalidatePath("/", "layout");
}
