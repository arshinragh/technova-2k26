import { tooManyPosts } from '@/lib/post-rate-limit';

export async function POST(req: Request) {
  const limited = await tooManyPosts(req);
  if (limited) return limited;
  return Response.json({ success: false, error: "WhatsApp verification is not configured yet. Please contact the organisers." }, { status: 503 });
}
