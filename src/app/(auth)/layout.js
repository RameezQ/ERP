import HeroProvider from "@/providers/HeroProvider";

export default function AuthLayout({ children }) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100">
      <HeroProvider>{children}</HeroProvider>
    </div>
  );
}
