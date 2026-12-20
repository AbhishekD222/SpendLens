import { NextResponse } from 'next/server';
import { getPublicReportById, isDbConfigured } from '@/lib/db';
import { reportIdSchema } from '@/lib/reportSchemas';

function errorResponse(
  status: number,
  code: 'INVALID_INPUT' | 'DB_DISABLED' | 'NOT_FOUND' | 'DB_ERROR',
  message: string,
) {
  return NextResponse.json({ error: { code, message } }, { status });
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const parsedId = reportIdSchema.safeParse(id);
  if (!parsedId.success) {
    return errorResponse(400, 'INVALID_INPUT', 'Invalid report ID format.');
  }

  if (!isDbConfigured()) {
    return errorResponse(
      503,
      'DB_DISABLED',
      'Saved reports are not configured on this server (DATABASE_URL missing).',
    );
  }

  try {
    const report = await getPublicReportById(parsedId.data);
    if (!report) {
      return errorResponse(404, 'NOT_FOUND', 'Report not found.');
    }
    return NextResponse.json(report, { status: 200 });
  } catch (err) {
    const errRecord =
      typeof err === 'object' && err !== null
        ? (err as { code?: unknown; name?: unknown; message?: unknown })
        : null;
    console.error('[api/reports/[id]]', {
      code: typeof errRecord?.code === 'string' ? errRecord.code : null,
      name:
        typeof errRecord?.name === 'string' ? errRecord.name : 'UnknownError',
      message:
        typeof errRecord?.message === 'string'
          ? errRecord.message.slice(0, 200)
          : 'Query failed',
    });
    return errorResponse(
      500,
      'DB_ERROR',
      'Could not load the requested report right now.',
    );
  }
}
