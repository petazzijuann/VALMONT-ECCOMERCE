import HeroSection from "@/components/public/HeroSection";
import ComoComprar from "@/components/public/ComoComprar";
import MarqueeSection from "@/components/public/MarqueeSection";
import AnimatedProductGrid from "@/components/public/AnimatedProductGrid";
import EssenceSection from "@/components/public/EssenceSection";
import EmailSubscriptionPopup from "@/components/public/EmailSubscriptionPopup";
import PercheroInteractivo from "@/components/public/rack/PercheroInteractivo";
import SeccionEditorial from "@/components/public/SeccionEditorial";
import type { ProductPublic } from "@/types";

import CategoriasSection from "@/components/public/CategoriasSection";
import { getCategoryHighlights, getLatestProducts, getRackProducts, type CategoryHighlight } from "@/lib/catalog";

// Red de seguridad: además de invalidarse al cambiar stock, se regenera cada 5 min.
export const revalidate = 300;

async function getHomeProducts(): Promise<ProductPublic[]> {
  try {
    // Catálogo cacheado: solo productos con stock comprable.
    return await getLatestProducts(8);
  } catch {
    return [];
  }
}

async function getRack(): Promise<ProductPublic[]> {
  try {
    return await getRackProducts(14, 8);
  } catch {
    return [];
  }
}

async function getCategories(): Promise<CategoryHighlight[]> {
  try {
    return await getCategoryHighlights(["remeras", "pantalones", "buzos"]);
  } catch {
    return [];
  }
}

export default async function HomePage() {
  const [products, categories, rack] = await Promise.all([getHomeProducts(), getCategories(), getRack()]);

  return (
    <>
      <EmailSubscriptionPopup />

      {/* 1. Portada con foto WebGL y título gigante */}
      <HeroSection />

      {/* 2. Franja de texto que reacciona al scroll */}
      <MarqueeSection />

      {/* 3. Nuevos ingresos (scroll horizontal en compu) */}
      <AnimatedProductGrid products={products} />

      <ComoComprar />

      {/* 4. Comprá por categoría */}
      <CategoriasSection items={categories} />

      {/* 5. Lookbook Urbano */}
      <SeccionEditorial
        title="URBANO"
        description="Siluetas amplias, denim lavado y texturas que aguantan la calle. Para moverse por la ciudad con presencia."
        href="/tienda?categoria=pantalones"
        linkLabel="Ver pantalones"
        dark
        images={[
          { src: "/publicidades/urbano/imagen-1.jpeg", alt: "Colección Urbano VALMONT - imagen 1" },
          { src: "/publicidades/urbano/imagen-2.jpeg", alt: "Colección Urbano VALMONT - imagen 2" },
        ]}
      />

      {/* 6. Perchero interactivo (rack + inspector) */}
      <PercheroInteractivo products={rack} />

      {/* 7. Lookbook Old Money */}
      <SeccionEditorial
        title="OLD MONEY"
        description="Tejidos nobles, tonos tierra y cortes limpios. Elegancia sin esfuerzo, de día o de noche."
        href="/tienda?categoria=buzos"
        linkLabel="Ver buzos y sweaters"
        reverse
        images={[
          { src: "/publicidades/oldmoney/imagen-1.jpeg", alt: "Colección Old Money VALMONT - imagen 1" },
          { src: "/publicidades/oldmoney/imagen-2.jpeg", alt: "Colección Old Money VALMONT - imagen 2" },
        ]}
      />

      {/* 8. Manifiesto */}
      <EssenceSection />
    </>
  );
}
