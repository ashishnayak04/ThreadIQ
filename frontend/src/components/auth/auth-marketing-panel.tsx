import { Logo } from "@/components/shared/logo";
import { LookVisual } from "@/components/shared/look-visual";

export function AuthMarketingPanel() {
  return (
    <div className="relative hidden overflow-hidden bg-sage-50 lg:flex lg:flex-col lg:justify-between lg:p-12">
      <div
        aria-hidden="true"
        className="absolute -left-24 top-10 size-80 rounded-full bg-sage-100 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="absolute -right-20 bottom-10 size-72 rounded-full bg-[#EFE6D4] blur-3xl"
      />

      <div className="relative">
        <Logo />
      </div>

      <div className="relative max-w-sm">
        <div className="rounded-3xl border border-border bg-card p-6 shadow-lift">
          <LookVisual
            colors={["Sage", "Cream", "Navy"]}
            ratio="wide"
            className="rounded-2xl"
          />
          <div className="mt-5">
            <p className="font-display text-xl font-semibold leading-snug text-foreground">
              "I stopped staring at my closet and started actually looking good."
            </p>
            <p className="mt-3 text-sm text-muted-foreground">Maya R. — Software engineer</p>
          </div>
        </div>
      </div>

      <p className="relative text-sm text-sage-700">
        Your personal AI stylist, always ready.
      </p>
    </div>
  );
}
