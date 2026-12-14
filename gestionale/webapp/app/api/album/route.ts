import { NextResponse } from 'next/server'
import { getConfig } from '@/lib/airtable'

// Server-side cache: revalidate every 30 seconds
export const revalidate = 30

export async function GET() {
  const [unlockedStr, url] = await Promise.all([
    getConfig('album_unlocked'),
    getConfig('album_url'),
  ])

  const unlocked = unlockedStr === 'true'

  return NextResponse.json({
    unlocked,
    url: unlocked ? url : null,
  })
}
