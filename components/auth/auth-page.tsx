import type { ReactNode } from "react";
import Link from "next/link";

interface AuthPageProps {
  children: ReactNode;
  mode: "sign-in" | "sign-up";
}

const features = [
  "Design system architectures on a shared canvas",
  "Collaborate with your team in real time",
  "Turn finished designs into technical specs",
];

export function AuthPage({ children, mode }: AuthPageProps) {
  const isSignIn = mode === "sign-in";

  return (
    <main className="grid min-h-svh bg-base text-copy-primary lg:grid-cols-2">
      <section className="hidden min-h-svh flex-col justify-between border-r border-surface-border bg-surface px-12 py-10 lg:flex xl:px-20">
        <Link href="/" className="inline-flex w-fit items-center gap-3" aria-label="Ghost AI home">
          <span className="flex size-9 items-center justify-center rounded-xl bg-brand text-sm font-semibold text-background">
            G
          </span>
          <span className="text-base font-semibold tracking-tight">Ghost AI</span>
        </Link>

        <div className="max-w-xl space-y-8 py-12">
          <div className="space-y-4">
            <p className="text-sm font-medium text-brand">System design, together</p>
            <h1 className="max-w-lg text-4xl font-semibold tracking-tight xl:text-5xl">
              Think through the architecture before you build.
            </h1>
            <p className="max-w-lg text-base leading-7 text-copy-muted">
              Map services, explore ideas with your team, and create a clear
              technical plan in one workspace.
            </p>
          </div>
          <ul className="space-y-4 text-sm text-copy-secondary">
            {features.map((feature) => (
              <li key={feature} className="flex items-start gap-3">
                <span aria-hidden="true" className="mt-2 size-1.5 shrink-0 rounded-full bg-brand" />
                <span>{feature}</span>
              </li>
            ))}
          </ul>
        </div>

        <p className="text-sm text-copy-muted">Collaborative system design workspace</p>
      </section>

      <section
        className="flex min-h-svh items-center justify-center px-5 py-10 sm:px-8"
        aria-label={isSignIn ? "Sign in" : "Sign up"}
      >
        <div className="w-full max-w-md">{children}</div>
      </section>
    </main>
  );
}
