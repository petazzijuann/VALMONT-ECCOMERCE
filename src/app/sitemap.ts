import type { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma/client";
import { SITE_URL } from "@/lib/site";

// Se rehace cada hora para sumar las prendas nuevas sin volver a publicar.
export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const products = await prisma.product.findMany({
    where:  { is_published: true },
    select: { slug: true, updated_at: true },
  });

  const productUrls: MetadataRoute.Sitemap = products.map((p) => ({
    url:             `${SITE_URL}/producto/${p.slug}`,
    lastModified:    p.updated_at,
    changeFrequency: "weekly",
    priority:        0.8,
  }));

  return [
    { url: SITE_URL,                changeFrequency: "daily",  priority: 1.0, lastModified: new Date() },
    { url: `${SITE_URL}/tienda`,    changeFrequency: "daily",  priority: 0.9, lastModified: new Date() },
    { url: `${SITE_URL}/contacto`,  changeFrequency: "yearly", priority: 0.3 },
    ...productUrls,
  ];
}
