import { SignUp } from "@clerk/nextjs";
import { Suspense } from "react";
import { AuthPage } from "@/components/auth/auth-page";

export default function SignUpPage() {
  return (
    <AuthPage mode="sign-up">
      <Suspense>
        <SignUp
          path={process.env.NEXT_PUBLIC_CLERK_SIGN_UP_URL ?? "/sign-up"}
          signInUrl={process.env.NEXT_PUBLIC_CLERK_SIGN_IN_URL ?? "/sign-in"}
        />
      </Suspense>
    </AuthPage>
  );
}
