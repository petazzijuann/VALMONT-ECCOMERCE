import Link from "next/link";
import { CATEGORIES, INSTAGRAM, INSTAGRAM_URL } from "@/lib/site";
import NewsletterForm from "./NewsletterForm";

const link = "w-fit transition-colors hover:text-brand-cream";

export default function Footer() {
  return (
    <footer className="bg-green-dark text-cream-dark">
      <div className="mx-auto max-w-7xl px-4 pb-8 pt-16 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 gap-x-8 gap-y-12 md:grid-cols-12">
          <div className="col-span-2 md:col-span-5">
            <h2 className="font-bebas text-4xl leading-none text-brand-cream md:text-5xl">Enterate primero</h2>
            <p className="mb-5 mt-3 max-w-sm text-sm">Entra poca cantidad de cada prenda. Te avisamos por email cuando llega algo nuevo.</p>
            <div className="max-w-sm"><NewsletterForm /></div>
          </div>

          <nav aria-label="Tienda" className="flex flex-col gap-2.5 text-sm md:col-span-2 md:col-start-7">
            <p className="mb-1 font-medium text-brand-cream">Tienda</p>
            <Link href="/tienda" className={link}>Ver todo</Link>
            {CATEGORIES.map((c) => (
              <Link key={c.value} href={`/tienda?categoria=${c.value}`} className={link}>{c.label}</Link>
            ))}
          </nav>

          <div className="flex flex-col gap-2.5 text-sm md:col-span-2">
            <p className="mb-1 font-medium text-brand-cream">Compra</p>
            <p>Envíos a todo el país</p>
            <p>Retiro gratis en Rosario</p>
            <p>Pago por transferencia</p>
          </div>

          <div className="flex flex-col gap-2.5 text-sm md:col-span-2">
            <p className="mb-1 font-medium text-brand-cream">Ayuda</p>
            <Link href="/contacto" className={link}>Contacto</Link>
            <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" className={link}>@{INSTAGRAM}</a>
          </div>
        </div>

        <p aria-hidden className="mt-14 select-none text-center font-bebas text-[21vw] leading-[0.75] text-brand-cream/[0.07]">VALMONT</p>

        <div className="mt-8 flex flex-col justify-between gap-2 border-t border-green-mid pt-6 text-xs sm:flex-row">
          <p>© {new Date().getFullYear()} VALMONT. Todos los derechos reservados.</p>
          <p>Rosario, Santa Fe, Argentina</p>
        </div>
      </div>
    </footer>
  );
}
