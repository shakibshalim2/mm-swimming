import type { Metadata } from "next";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Login" };

export default function LoginPage() {
  return (
    <div className="bg-water grid min-h-screen place-items-center px-4">
      <div className="w-full max-w-sm rounded-lg bg-white p-6 shadow-2xl md:p-8">
        <p className="text-xl font-extrabold text-ocean-deep">MM Swimming</p>
        <p className="text-xs font-semibold tracking-widest text-ocean uppercase">Admin Panel</p>
        <h1 className="mt-6 text-lg font-bold">Sign in</h1>
        <LoginForm />
      </div>
    </div>
  );
}
