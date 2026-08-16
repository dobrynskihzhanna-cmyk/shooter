import type { Metadata } from "next";
import { headers } from "next/headers";
import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const requestHeaders = await headers();
  const host = requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host") ?? "localhost";
  const protocol = requestHeaders.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  const socialImage = `${protocol}://${host}/og.png`;

  return {
    title: "Grammar Shooter — английский в игре",
    description: "Космический грамматический шутер-квиз для учеников 5 класса.",
    icons: { icon: "/favicon.svg" },
    openGraph: {
      title: "Grammar Shooter",
      description: "Целься, думай и побеждай в космическом грамматическом квизе.",
      type: "website",
      images: [{ url: socialImage, width: 1536, height: 1024, alt: "Grammar Shooter" }],
    },
    twitter: {
      card: "summary_large_image",
      title: "Grammar Shooter",
      description: "Космический грамматический квиз для учеников 5 класса.",
      images: [socialImage],
    },
  };
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="ru"><body>{children}</body></html>;
}
