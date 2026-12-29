import type { Metadata } from "next";
import ContactForm from "@/components/public/ContactForm";
import ContactInfo from "@/components/public/ContactInfo";
import ContactHero from "@/components/public/ContactHero";

export const metadata: Metadata = {
  title: "Contacto",
  description: "Contactate con VALMONT. Respondemos todas las consultas en menos de 24hs.",
};

export default function ContactoPage() {
  return (
    <>
      <ContactHero />

      {/* Formulario + info */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 md:py-20">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-16 lg:gap-24">
          <div className="contact-form-col">
            <h2 className="mb-6 font-bebas text-4xl leading-none">Dejanos un mensaje</h2>
            <ContactForm />
          </div>
          <div className="contact-info-col">
            <ContactInfo />
          </div>
        </div>
      </section>
    </>
  );
}
