import AuthForm from "@/components/AuthForm";
import ThemeToggle from "@/components/ThemeToggle";

export const metadata = { title: "Log in – To-Do App" };

export default function LoginPage() {
  return (
    <main className="relative flex flex-1 items-center justify-center px-4 py-12">
      <div className="absolute top-4 right-4">
        <ThemeToggle />
      </div>
      <AuthForm mode="login" />
    </main>
  );
}
