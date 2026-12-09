import { PinForm } from "@/components/PinForm";
import { LiveClock } from "@/components/LiveClock";
import { Starfield } from "@/components/Starfield";

export default function LoginPage() {
  return (
    // Luôn nền tối, không phụ thuộc chế độ sáng/tối của app
    <main className="dark relative flex min-h-screen items-center justify-center overflow-hidden bg-[#0a0a0f] px-4 text-fg">
      <Starfield />
      <div className="relative z-10 w-full max-w-md">
        <div className="mb-8">
          <LiveClock />
        </div>
        <div className="mb-8 text-center">
          <h1 className="font-brand text-6xl leading-[1.4]">
            <span className="text-accent">thnguyn</span>
            <span className="text-pink-500">verse</span>
          </h1>
        </div>
        <PinForm />
      </div>
    </main>
  );
}
