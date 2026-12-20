import { connection } from 'next/server';
import { cache } from 'react';
import { getPublicReportById, isDbConfigured } from '@/lib/db';
import { reportIdSchema, type PublicReport } from '@/lib/reportSchemas';

export type LoadedReportResult =
  | { status: 'invalid' }
  | { status: 'db_disabled' }
  | { status: 'db_error' }
  | { status: 'not_found' }
  | { status: 'ok'; report: PublicReport };

const fetchReportDeduped = cache(
  async (id: string): Promise<PublicReport | null> => {
    return getPublicReportById(id);
  },
);

export async function loadPublicReport(
  rawId: string,
): Promise<LoadedReportResult> {
  await connection();

  const parsedId = reportIdSchema.safeParse(rawId);
  if (!parsedId.success) {
    return { status: 'invalid' };
  }

  if (!isDbConfigured()) {
    return { status: 'db_disabled' };
  }

  try {
    const report = await fetchReportDeduped(parsedId.data);
    if (!report) {
      return { status: 'not_found' };
    }
    return { status: 'ok', report };
  } catch {
    return { status: 'db_error' };
  }
}
