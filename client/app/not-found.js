import Link from "next/link";
import Nav from "@/components/Nav";
import { T } from "@/components/I18n";

export const metadata = { title: "Página não encontrada | João Augusto de Freitas" };

export default function NotFound() {
  return (
    <>
      <Nav />
      <main className="wrap flex min-h-[80svh] flex-col items-center justify-center pb-20 text-center">
        <h1 className="title !text-[clamp(2.4rem,6vw,5rem)]">
          <T pt="Aqui só tem céu" en="Nothing but sky here" />
        </h1>
        <p className="mt-5 max-w-xl text-lg text-balance text-foreground/85">
          <T
            pt="Esta página não existe ou mudou de endereço. As estrelas ao fundo são as que estão sobre São João da Boa Vista agora."
            en="This page doesn't exist or has moved. The stars behind this text are the ones over São João da Boa Vista right now."
          />
        </p>
        <div className="mt-9">
          <Link href="/" className="btn btn-primary">
            <T pt="Voltar ao portfólio" en="Back to the portfolio" />
          </Link>
        </div>
      </main>
    </>
  );
}
