import Wordmark from "@/components/ui/Wordmark";
import { fullAddress, site } from "@/config/site";

export default function Footer() {
  return (
    <footer className="border-t border-line">
      <div className="hazard h-1 opacity-80" aria-hidden />
      <div className="mx-auto grid max-w-[1400px] gap-10 px-5 py-14 sm:px-8 md:grid-cols-12">
        <div className="md:col-span-5">
          <Wordmark />
          <p className="display mt-6 text-2xl text-chalk/90">{site.slogan}</p>
        </div>
        <div className="text-sm text-chalk/70 md:col-span-4">
          <p>{fullAddress()}</p>
          <p className="mt-2">
            <a href={`tel:${site.phone.e164}`} className="hover:text-signal">
              {site.phone.display}
            </a>{" "}
            ·{" "}
            <a href={`https://wa.me/${site.whatsapp.number}`} target="_blank" rel="noopener" className="hover:text-signal">
              WhatsApp {site.whatsapp.display}
            </a>
          </p>
          <p className="mt-2">
            <a href={site.instagram.url} target="_blank" rel="noopener" className="hover:text-signal">
              Instagram {site.instagram.handle}
            </a>
          </p>
        </div>
        <div className="text-xs leading-relaxed text-steel md:col-span-3">
          <p>
            © {site.name}.
          </p>
          <p className="mt-2">Carro 3D e ilustrações desenhados em código para este site.</p>
        </div>
      </div>
    </footer>
  );
}
