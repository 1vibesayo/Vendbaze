
import { Suspense } from "react";
import VerifyEmailForm from "./verify-email-form";
import AuthLayout from "../../components/auth/auth-layout";

export default function VerifyEmailPage() {
  return (
    <AuthLayout mode="signup">
      <Suspense
        fallback={
          <div className="flex min-h-[360px] items-center justify-center">
            <div className="h-7 w-7 animate-spin rounded-full border-2 border-[#F75221] border-t-transparent" />
          </div>
        }
      >
        <VerifyEmailForm />
      </Suspense>
    </AuthLayout>
  );
}
