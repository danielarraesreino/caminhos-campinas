import Link from "next/link";

interface BrandLogoProps {
	variant?: "full" | "mark";
	size?: "sm" | "md" | "lg";
	subtitle?: string;
	href?: string;
	className?: string;
}

const MARK_SIZES = {
	sm: "w-9 h-9",
	md: "w-11 h-11",
	lg: "w-14 h-14",
} as const;

const TITLE_SIZES = {
	sm: "text-sm sm:text-base",
	md: "text-base sm:text-lg",
	lg: "text-xl sm:text-2xl",
} as const;

export function BrandLogo({
	variant = "full",
	size = "md",
	subtitle = "Rede Cívica Nacional",
	href,
	className = "",
}: BrandLogoProps) {
	const mark = (
		<span
			className={`relative inline-flex items-center justify-center rounded-xl bg-[#0B0E14] border border-white/10 shadow-[0_0_20px_rgba(229,169,59,0.12)] shrink-0 p-1.5 ${MARK_SIZES[size]}`}
		>
			<img
				src="/brand/caminhos-brasil-mark.svg"
				alt="Caminhos Brasil"
				className="w-full h-full object-contain"
			/>
		</span>
	);

	const inner = (
		<span className={`inline-flex items-center gap-3 group ${className}`}>
			{mark}
			{variant === "full" && (
				<span className="flex flex-col leading-none text-left">
					<span
						className={`font-black tracking-tight text-[#F5F3EE] ${TITLE_SIZES[size]}`}
						style={{ fontFamily: "var(--font-display), sans-serif" }}
					>
						CAMINHOS{" "}
						<span className="text-[#E5A93B] font-extrabold">BRASIL</span>
					</span>
					{subtitle && (
						<span className="text-[10px] font-mono uppercase tracking-[0.22em] text-[#9BA3B0] mt-1">
							{subtitle}
						</span>
					)}
				</span>
			)}
		</span>
	);

	if (href) {
		return (
			<Link
				href={href}
				aria-label="Caminhos Brasil — Página inicial"
				className="inline-flex items-center focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E5A93B] rounded-xl"
			>
				{inner}
			</Link>
		);
	}

	return inner;
}
