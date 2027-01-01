import { NextResponse } from 'next/server';
import { isDatabaseConfigured, shouldUseDemoFixtures } from '@/db';

export async function GET() {
  return NextResponse.json({
    ok: true,
    timestamp: new Date().toISOString(),
    database: isDatabaseConfigured() ? 'configured' : 'awaiting_DATABASE_URL',
    demoFixtures: shouldUseDemoFixtures(),
    objectStorage: process.env.STORAGE_BUCKET ? 'configured' : 'awaiting_credentials_link_only_mode',
    malwareScanner: process.env.MALWARE_SCAN_PROVIDER ? 'configured' : 'awaiting_credentials',
    mcpEndpoint: '/mcp',
    oauthMetadata: '/.well-known/oauth-authorization-server',
    protectedResourceMetadata: '/.well-known/oauth-protected-resource',
  });
}
