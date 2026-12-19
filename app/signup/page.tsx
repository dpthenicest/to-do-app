import AuthForm from "@/components/AuthForm";

export const metadata = { title: "Sign up – To-Do App" };

export default function SignupPage() {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-12">
      <AuthForm mode="signup" />
    </main>
  );
}
