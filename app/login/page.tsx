import AuthForm from "@/components/AuthForm";

export const metadata = { title: "Log in – To-Do App" };

export default function LoginPage() {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-12">
      <AuthForm mode="login" />
    </main>
  );
}
