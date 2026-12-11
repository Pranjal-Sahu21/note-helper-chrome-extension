import { prisma } from "./prisma";
import { env } from "../config/env";
import { extractDomain } from "../utils/url.utils";

export function isDatabaseEnabled(): boolean {
  return Boolean(env.DATABASE_URL);
}

export async function upsertWebsite(url: string, title?: string) {
  return prisma.website.upsert({
    where: { url },
    update: title ? { title } : {},
    create: {
      url,
      title: title || null,
      domain: extractDomain(url),
    },
  });
}

export function isPrismaNotFoundError(err: unknown): boolean {
  return (
    typeof err === "object" &&
    err !== null &&
    "code" in err &&
    (err as { code?: string }).code === "P2025"
  );
}
