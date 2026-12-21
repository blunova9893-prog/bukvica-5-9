import { AuthForm } from "@/components/auth/auth-form";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; switch?: string }>;
}) {
  const sp = await searchParams;
  const nextUrl = sp.next && sp.next.startsWith("/") ? sp.next : "/progress";
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-16">
      <AuthForm nextUrl={nextUrl} initialSwitch={Boolean(sp.switch)} />
    </div>
  );
}
