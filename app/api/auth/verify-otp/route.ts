import { tooManyPosts } from '@/lib/post-rate-limit';

export async function POST(req: Request) {
  const limited = await tooManyPosts(req);
  if (limited) return limited;
  return Response.json({ error: "OTP verification is no longer available." }, { status: 410 });
}
