import { site } from "@/config/site";

/**
 * Assinatura provisória. Quando o arquivo oficial da logo for enviado,
 * preencha `site.logo` e ela passa a ser usada no lugar.
 */
export default function Wordmark({ className = "", compact = false }: { className?: string; compact?: boolean }) {
  if (site.logo) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={site.logo} alt={site.name} className={className} width={160} height={48} />;
  }
  return (
    <span className={`inline-flex flex-col leading-none ${className}`} aria-label={site.name} role="img">
      <span className="display text-signal" style={{ fontSize: compact ? "1.15rem" : "1.5rem", letterSpacing: "0.02em", fontStyle: "italic" }}>
        Berger
      </span>
      {!compact && <span className="mt-1 font-mono text-[0.5rem] tracking-[0.32em] text-chalk/80">ESTÉTICA AUTOMOTIVA</span>}
    </span>
  );
}
