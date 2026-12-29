/**
 * Fotos de campaña de la portada. Están en `public/campana`.
 * Modelos ficticios, con prendas reales de la tienda.
 */
export const HERO = {
  src:       "/campana/portada-ancha.jpg",
  mobileSrc: "/campana/portada-alta.jpg",
  alt:       "Remera Loop verde y crema con jean lavado, campaña VALMONT",
};

/** `focus`: qué parte de la foto se ve cuando se recorta. */
export const CATEGORY_IMAGES: Record<string, { src: string; focus: string }> = {
  remeras:    { src: "/campana/categoria-remeras.jpg",    focus: "50% 22%" },
  pantalones: { src: "/campana/categoria-pantalones.jpg", focus: "50% 62%" },
  buzos:      { src: "/campana/categoria-buzos.jpg",      focus: "50% 25%" },
};
