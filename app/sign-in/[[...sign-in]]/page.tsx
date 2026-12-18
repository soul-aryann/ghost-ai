import { SignIn } from "@clerk/nextjs";
import { Suspense } from "react";
import { AuthPage } from "@/components/auth/auth-page";

export default function SignInPage() {
  return (
    <AuthPage mode="sign-in">
      <Suspense>
        <SignIn
          path={process.env.NEXT_PUBLIC_CLERK_SIGN_IN_URL ?? "/sign-in"}
          signUpUrl={process.env.NEXT_PUBLIC_CLERK_SIGN_UP_URL ?? "/sign-up"}
        />
      </Suspense>
    </AuthPage>
  );
}
