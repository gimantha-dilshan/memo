import { SignUp } from "@clerk/nextjs";
import { authAppearance } from "../../appearance";

export const metadata = {
  title: "Sign Up - Memo",
  robots: { index: false },
  description: "Create your Memo memory gallery account.",
};

export default function SignUpPage() {
  return <SignUp appearance={authAppearance} />;
}
