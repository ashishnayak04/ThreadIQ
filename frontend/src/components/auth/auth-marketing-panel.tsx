import { Logo } from "@/components/shared/logo";
import { LookVisual } from "@/components/shared/look-visual";

export function AuthMarketingPanel() {
  return (
    <div className="relative hidden border-r border-[#E5E0D8] bg-[#FAF8F5] lg:flex lg:flex-col lg:justify-between lg:p-12">
      <div className="relative">
        <Logo />
        <p className="mt-2 text-[10px] font-mono tracking-widest text-[#6B665F] uppercase">
          PERSONAL FASHION INTELLIGENCE
        </p>
      </div>

      <div className="relative max-w-sm">
        <div className="border border-[#141312] bg-white p-6 shadow-sm">
          <LookVisual
            colors={["#141312", "#5C5855", "#FAF8F5"]}
            ratio="wide"
          />
          <div className="mt-6 border-t border-[#E5E0D8] pt-4">
            <blockquote className="font-serif italic text-base leading-relaxed text-[#141312]">
              &ldquo;I stopped second-guessing what to wear in the morning. ThreadIQ builds complete outfits in two seconds.&rdquo;
            </blockquote>
            <p className="mt-3 text-xs font-mono font-bold uppercase text-[#6B665F]">
              Maya Patel — Product Manager
            </p>
          </div>
        </div>
      </div>

      <div className="relative border-t border-[#E5E0D8] pt-4 text-xs font-mono text-[#6B665F] uppercase">
        ✓ 100% Free · Budget Aware · Private
      </div>
    </div>
  );
}
