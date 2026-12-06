import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Clarity from "@/components/analytics/Clarity";
import "leaflet/dist/leaflet.css";
import { Analytics } from "@vercel/analytics/react";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { ClientLayoutWrapper } from "@/app/ClientLayoutWrapper";
import { VLibrasWidget } from "@/components/accessibility/VLibrasWidget";
import { Providers } from "@/components/Providers";
import { ServiceWorkerRegister } from "@/components/ServiceWorkerRegister";
import { UrbanServiceSchema } from "@/components/seo/UrbanServiceSchema";
import { LgpdNotice } from "@/components/ui/LgpdNotice";
import { RealitySwitcher } from "@/components/ui/RealitySwitcher";
import { GameProvider } from "@/contexts/GameContext";
import { ModalQueueProvider } from "@/contexts/ModalQueueContext";
import { NarrationProvider } from "@/contexts/NarrationContext";
import { ServicesProvider } from "@/contexts/ServicesContext";
import { StartupLogger } from "@/features/debug/StartupLogger";
import { GameEffectsLayer } from "@/features/ui/GameEffectsLayer";
import { SurvivalModeProvider } from "@/features/ui/SurvivalModeContext";
import { SITE_NAME, SITE_URL } from "@/lib/siteConfig";

const geistSans = Geist({
	variable: "--font-geist-sans",
	subsets: ["latin"],
});

const geistMono = Geist_Mono({
	variable: "--font-geist-mono",
	subsets: ["latin"],
});

export const metadata: Metadata = {
	metadataBase: new URL(SITE_URL),
	title: {
		default: SITE_NAME,
		template: "%s | Caminhos Brasil",
	},
	description:
		"Tecnologia cívica, serious game, guia da rede socioassistencial e escola aberta sobre população em situação de rua no Brasil — piloto Campinas/SP.",
	manifest: "/manifest.webmanifest",
	alternates: {
		canonical: "/",
	},
	openGraph: {
		type: "website",
		locale: "pt_BR",
		url: SITE_URL,
		siteName: SITE_NAME,
		title: SITE_NAME,
		description:
			"Serious game, guia de rede pública, dados abertos auditáveis e formação gratuita sobre população em situação de rua.",
		images: [
			{
				url: "/social-share.png",
				width: 1200,
				height: 630,
				alt: SITE_NAME,
			},
		],
	},
	twitter: {
		card: "summary_large_image",
		title: SITE_NAME,
		description:
			"Tecnologia cívica, serious game, guia de rede e escola aberta — Piloto Campinas/SP.",
		images: ["/social-share.png"],
	},
};

export const viewport: Viewport = {
	themeColor: "#020617",
	width: "device-width",
	initialScale: 1,
};

export default function RootLayout({
	children,
}: Readonly<{
	children: React.ReactNode;
}>) {
	return (
		<html lang="pt-BR" suppressHydrationWarning>
			<body
				className={`${geistSans.variable} ${geistMono.variable} antialiased`}
				suppressHydrationWarning
			>
				<Providers>
					<SurvivalModeProvider>
						<GameProvider>
							<ModalQueueProvider>
								<ServicesProvider>
									<NarrationProvider>
										<GameEffectsLayer />
										<ClientLayoutWrapper>{children}</ClientLayoutWrapper>
										<LgpdNotice />
										<SpeedInsights />
										<Clarity />
										<Analytics />
										<ServiceWorkerRegister />
										<UrbanServiceSchema />
										<RealitySwitcher />
										<StartupLogger />
									</NarrationProvider>
								</ServicesProvider>
							</ModalQueueProvider>
						</GameProvider>
					</SurvivalModeProvider>
				</Providers>

				{/* VLibras Widget - Acessibilidade Libras */}
				<VLibrasWidget />
			</body>
		</html>
	);
}
