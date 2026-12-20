import type { Metadata } from "next";

const brand = "디자인스무디";
const cover = {
  url: "https://designsmoothie.kr/ds-journal/share/smoothie-type-01.jpg",
  width: 1200,
  height: 630,
  alt: "노란 원과 디자인스무디 심벌을 담은 Design Smoothie 표지",
};

type PageInfo = {
  path: `/${string}`;
  title: string;
  description: string;
  image?: string | null;
  imageAlt?: string;
  article?: boolean;
  publishedTime?: string | null;
};

export function journalPageMeta(info: PageInfo): Metadata {
  // Keep the CMS metadataBase from app/layout for paths and relative thumbnails.
  const name = info.title.trim();
  const title = name.includes(brand) ? name : `${name} | ${brand}`;
  const description = info.description.trim();
  const images = info.image?.trim()
    ? [{ url: info.image.trim(), alt: info.imageAlt?.trim() || name }]
    : [cover];
  const social = { title, description, images };

  return {
    // Bypass the layout's title template when the CMS already includes the brand.
    title: { absolute: title },
    description,
    alternates: { canonical: info.path },
    openGraph: {
      ...social,
      siteName: brand,
      locale: "ko_KR",
      url: info.path,
      ...(info.article
        ? { type: "article" as const, publishedTime: info.publishedTime || undefined }
        : { type: "website" as const }),
    },
    twitter: { ...social, card: "summary_large_image" },
  };
}
