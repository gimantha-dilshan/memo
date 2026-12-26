import { SignIn } from "@clerk/nextjs";
import { authAppearance } from "../../appearance";

export const metadata = {
  title: "Sign In - Memo",
  robots: { index: false },
  description: "Sign in to your Memo memory gallery.",
};

export default function SignInPage() {
  return <SignIn appearance={authAppearance} />;
}
