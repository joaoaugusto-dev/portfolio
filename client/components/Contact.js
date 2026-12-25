"use client";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import SocialLinks from "./SocialLinks";
import { T } from "./I18n";
import { tx } from "@/lib/siteText";

export default function Contact({ texts, socialLinks = [] }) {
  const [copied, setCopied] = useState(false);

  const heading = tx(texts, "contact.heading", "Vamos Conversar?", "Let's Talk?");
  const whatsappCta = tx(texts, "contact.whatsappCta", "Chamar no WhatsApp", "Message on WhatsApp");
  const emailCopiedMsg = tx(texts, "contact.emailCopied", "E-mail copiado!", "E-mail copied!");
  const findMe = tx(texts, "contact.findMe", "Ou me encontre em:", "Or find me at:");

  // Reconhece pelo endereço, não pelo nome: o nome é editável no painel.
  const whatsapp = socialLinks.find((s) => /wa\.me|whatsapp/i.test(s.href));
  const emailLink = socialLinks.find((s) => /^\s*mailto:/i.test(s.href));
  const email = emailLink?.href.trim().replace(/^mailto:/i, "").split("?")[0] || "";

  async function copy() {
    try {
      await navigator.clipboard.writeText(email);
    } catch {
      // Sem HTTPS o clipboard não existe: copia pelo jeito antigo.
      const t = document.createElement("textarea");
      t.value = email;
      t.style.cssText = "position:fixed;opacity:0";
      document.body.append(t);
      t.select();
      document.execCommand("copy");
      t.remove();
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <section id="contato" className="section !pb-10">
      <div className="wrap text-center">
        <h2 className="title !text-[clamp(2.1rem,4.4vw,4rem)]">
          <T pt={heading.pt} en={heading.en} />
        </h2>
        <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row sm:items-center md:mt-9">
          {whatsapp && (
            <a
              href={whatsapp.href}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-primary !px-7 !py-3.5 text-base md:text-lg"
            >
              <i className={`${whatsapp.icon} text-xl`} aria-hidden />
              <T pt={whatsappCta.pt} en={whatsappCta.en} />
            </a>
          )}

          {/* Copiar o e-mail sem sair da página — um clique, uma confirmação. */}
          {email && (
            <button onClick={copy} className="btn btn-ghost !px-7 !py-3.5 text-base md:text-lg" aria-live="polite">
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={String(copied)}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.16 }}
                  className="flex items-center gap-2.5"
                >
                  <i className={`fa-solid ${copied ? "fa-check text-accent-2" : "fa-copy"} text-base`} aria-hidden />
                  {copied ? <T pt={emailCopiedMsg.pt} en={emailCopiedMsg.en} /> : email}
                </motion.span>
              </AnimatePresence>
            </button>
          )}
        </div>

        {socialLinks.length > 0 && (
          <div className="mt-8 md:mt-12">
            <p className="mb-2 text-base text-muted">
              <T pt={findMe.pt} en={findMe.en} />
            </p>
            <SocialLinks large items={socialLinks} className="justify-center" />
          </div>
        )}
      </div>
    </section>
  );
}
