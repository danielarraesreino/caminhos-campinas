"use client";

import {
	BarChart3,
	BookOpen,
	Building2,
	ChevronDown,
	Database,
	Gamepad2,
	GraduationCap,
	HeartHandshake,
	LogIn,
	LogOut,
	MapPin,
	Menu,
	MessageSquarePlus,
	Newspaper,
	Search,
	Settings,
	ShieldCheck,
	User as UserIcon,
	Wifi,
	WifiOff,
	X,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signIn, signOut, useSession } from "next-auth/react";
import { useEffect, useState } from "react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { Button } from "@/components/ui/button";
import { CitySelector } from "@/components/ui/CitySelector";
import { SyncButton } from "@/components/ui/SyncButton";

export function Navbar() {
	const { data: session } = useSession();
	const pathname = usePathname();
	const [isOpen, setIsOpen] = useState(false);
	const [isOnline, setIsOnline] = useState(true);

	useEffect(() => {
		if (typeof window !== "undefined") {
			setIsOnline(navigator.onLine);
			const handleOnline = () => setIsOnline(true);
			const handleOffline = () => setIsOnline(false);
			window.addEventListener("online", handleOnline);
			window.addEventListener("offline", handleOffline);
			return () => {
				window.removeEventListener("online", handleOnline);
				window.removeEventListener("offline", handleOffline);
			};
		}
	}, []);

	const exploreLinks = [
		{
			href: "/impacto",
			label: "Painel & Abismo Social",
			icon: <BarChart3 className="w-4 h-4 text-[#E5A93B]" />,
		},
		{
			href: "/transparencia",
			label: "Dados Abertos & Auditoria",
			icon: <Search className="w-4 h-4 text-[#2BB673]" />,
		},
		{
			href: "/biblioteca",
			label: "Biblioteca Técnica",
			icon: <BookOpen className="w-4 h-4 text-sky-400" />,
		},
		{
			href: "/jornal",
			label: "Jornal da Rua",
			icon: <Newspaper className="w-4 h-4 text-zinc-300" />,
		},
		{
			href: "/sugerir",
			label: "Sugerir Local ou Dilema",
			icon: <MessageSquarePlus className="w-4 h-4 text-zinc-300" />,
		},
		{
			href: "/cofre",
			label: "Meu Cofre Digital",
			icon: <Database className="w-4 h-4 text-zinc-300" />,
		},
		{
			href: "/hub",
			label: "Rede & Parceiros",
			icon: <HeartHandshake className="w-4 h-4 text-zinc-300" />,
		},
	];

	const devLinks = [
		{
			href: "/auditoria/validar",
			label: "Validar Dados",
			icon: <ShieldCheck className="w-3.5 h-3.5" />,
		},
		{
			href: "/jornal/submeter",
			label: "CMS Jornal",
			icon: <Newspaper className="w-3.5 h-3.5" />,
		},
		{
			href: "/hub/cadastro",
			label: "Cadastro ONG",
			icon: <HeartHandshake className="w-3.5 h-3.5" />,
		},
	];

	const navLinkCls = (target: string) =>
		`inline-flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold transition-colors ${
			pathname?.startsWith(target)
				? "bg-white/10 text-[#F5F3EE]"
				: "text-[#9BA3B0] hover:text-[#F5F3EE] hover:bg-white/5"
		}`;

	return (
		<nav
			className="fixed top-0 left-0 right-0 z-[100] bg-[#0B0E14]/92 backdrop-blur-xl border-b border-white/10"
			aria-label="Navegação Principal"
		>
			<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
				<div className="flex items-center justify-between h-16 gap-3">
					{/* 1. MARCA + SELETOR DE CIDADE */}
					<div className="flex items-center gap-3 min-w-0">
						<BrandLogo variant="full" size="sm" href="/" />
						<div className="hidden md:block">
							<CitySelector variant="compact" />
						</div>
					</div>

					{/* 2. MENU DESKTOP */}
					<div className="hidden lg:flex items-center gap-1.5">
						<Link href="/recursos" className={navLinkCls("/recursos")}>
							<MapPin
								className="w-3.5 h-3.5 text-[#2BB673]"
								aria-hidden="true"
							/>
							Guia de Rua
						</Link>

						<Link href="/municipios" className={navLinkCls("/municipios")}>
							<Building2
								className="w-3.5 h-3.5 text-sky-400"
								aria-hidden="true"
							/>
							Municípios
						</Link>

						<Link href="/formacao" className={navLinkCls("/formacao")}>
							<GraduationCap
								className="w-3.5 h-3.5 text-[#E5A93B]"
								aria-hidden="true"
							/>
							Escola Aberta
						</Link>

						{/* EXPLORAR DROPDOWN */}
						<div className="relative group">
							<button
								type="button"
								aria-label="Abrir mais áreas do Caminhos Brasil"
								aria-expanded="false"
								className="inline-flex items-center gap-1.5 text-[#9BA3B0] hover:text-[#F5F3EE] hover:bg-white/5 px-3 py-2 min-h-[40px] rounded-xl text-xs font-semibold transition-colors"
							>
								Explorar
								<ChevronDown className="w-3.5 h-3.5 opacity-60 group-hover:rotate-180 transition-transform" />
							</button>
							<div className="absolute top-full left-0 mt-1.5 w-64 bg-[#121722] border border-white/15 rounded-2xl shadow-2xl py-2 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all">
								{exploreLinks.map((link) => (
									<Link
										key={link.href}
										href={link.href}
										className="flex items-center gap-3 px-4 py-2.5 text-xs font-medium text-[#F5F3EE]/90 hover:bg-white/5 hover:text-white transition-colors"
									>
										{link.icon}
										{link.label}
									</Link>
								))}
							</div>
						</div>

						<Link href="/jogar" className="ml-2">
							<Button className="bg-[#E5A93B] hover:bg-[#eab855] text-[#0B0E14] font-bold text-xs h-10 px-5 rounded-xl gap-2 shadow-[0_0_20px_rgba(229,169,59,0.2)]">
								<Gamepad2 className="w-4 h-4" aria-hidden="true" />
								Jogar 72h
							</Button>
						</Link>

						<div className="h-6 w-px bg-white/10 mx-2" />

						<SyncButton />

						{/* CONTROLE COLABORADORES */}
						<div className="relative group">
							<Button
								variant="ghost"
								size="icon"
								className="text-[#9BA3B0] hover:text-[#E5A93B] hover:bg-white/5 rounded-xl h-10 w-10"
								aria-label="Configurações e Colaboração"
							>
								<Settings className="w-4 h-4" />
							</Button>
							<div className="absolute top-full right-0 mt-1.5 w-60 bg-[#121722] border border-white/15 rounded-2xl shadow-2xl py-2 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all">
								<div className="px-4 py-1.5 text-[10px] font-mono text-[#9BA3B0] uppercase tracking-wider border-b border-white/10 mb-1">
									Colaboração
								</div>
								{devLinks.map((link) => (
									<Link
										key={link.href}
										href={link.href}
										className="flex items-center gap-3 px-4 py-2 text-xs font-medium text-[#9BA3B0] hover:bg-white/5 hover:text-white transition-colors"
									>
										{link.icon}
										{link.label}
									</Link>
								))}
								<button
									type="button"
									onClick={async () => {
										const { telemetryService } = await import(
											"@/services/telemetry"
										);
										await telemetryService.exportToJson();
									}}
									className="flex items-center gap-3 w-full px-4 py-2 text-xs font-semibold text-[#DC5B4B] hover:bg-[#DC5B4B]/10 transition-colors border-t border-white/10 mt-1"
								>
									<Database className="w-3.5 h-3.5" /> Exportar JSON
								</button>
							</div>
						</div>

						{session ? (
							<div className="relative group">
								<button
									type="button"
									className="flex items-center gap-2 p-1 rounded-full border border-white/15 hover:border-[#E5A93B]/60 transition-all"
									aria-label="Conta conectada"
								>
									{session.user?.image ? (
										<img
											src={session.user.image}
											alt={session.user.name || "Usuário"}
											className="w-7 h-7 rounded-full object-cover"
										/>
									) : (
										<div className="w-7 h-7 rounded-full bg-[#19202e] flex items-center justify-center">
											<UserIcon className="w-3.5 h-3.5 text-[#9BA3B0]" />
										</div>
									)}
								</button>
								<div className="absolute top-full right-0 mt-1.5 w-56 bg-[#121722] border border-white/15 rounded-2xl shadow-2xl py-2 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all">
									<div className="px-4 py-2 border-b border-white/10 mb-1">
										<p className="text-xs font-bold text-white truncate">
											{session.user?.name}
										</p>
										<p className="text-[10px] text-[#9BA3B0] truncate">
											{session.user?.email}
										</p>
									</div>
									<button
										type="button"
										onClick={() => signOut()}
										className="flex items-center gap-3 w-full px-4 py-2 text-xs font-semibold text-[#DC5B4B] hover:bg-[#DC5B4B]/10 transition-colors"
									>
										<LogOut className="w-3.5 h-3.5" /> Sair
									</button>
								</div>
							</div>
						) : (
							<Button
								variant="ghost"
								size="sm"
								onClick={() => signIn("google")}
								className="text-[#9BA3B0] hover:text-white text-xs font-semibold gap-1.5"
							>
								<LogIn className="w-3.5 h-3.5" /> Entrar
							</Button>
						)}

						<output
							title={
								isOnline ? "Internet ativa" : "Sem internet (Modo Offline)"
							}
							aria-label={
								isOnline
									? "Status da rede: internet ativa"
									: "Status da rede: sem internet"
							}
							className={`ml-1 p-1.5 rounded-lg ${isOnline ? "text-[#2BB673]/70" : "bg-[#DC5B4B]/15 text-[#DC5B4B]"}`}
						>
							{isOnline ? (
								<Wifi className="w-4 h-4" />
							) : (
								<WifiOff className="w-4 h-4" />
							)}
						</output>
					</div>

					{/* 3. MOBILE MENU BUTTON */}
					<div className="flex lg:hidden items-center gap-2">
						<div className="hidden sm:block md:hidden">
							<CitySelector variant="compact" />
						</div>
						{!isOnline && (
							<span className="px-2 py-1 rounded-full bg-[#DC5B4B]/15 border border-[#DC5B4B]/30 text-[#DC5B4B] text-[10px] font-mono uppercase">
								Offline
							</span>
						)}
						<button
							type="button"
							onClick={() => setIsOpen(!isOpen)}
							className="p-2.5 rounded-xl bg-[#121722] border border-white/10 text-[#9BA3B0] hover:text-white min-w-[42px] min-h-[42px] flex items-center justify-center"
							aria-label={isOpen ? "Fechar menu" : "Abrir menu"}
						>
							{isOpen ? (
								<X className="w-5 h-5" />
							) : (
								<Menu className="w-5 h-5" />
							)}
						</button>
					</div>
				</div>
			</div>

			{/* 4. MOBILE DRAWER */}
			{isOpen && (
				<div className="lg:hidden bg-[#0B0E14] border-t border-white/10 h-screen overflow-y-auto pb-32 animate-in slide-in-from-top-2">
					<div className="px-5 py-6 space-y-6">
						<CitySelector variant="card" />

						<Link
							href="/jogar"
							onClick={() => setIsOpen(false)}
							className="block"
						>
							<Button className="w-full bg-[#E5A93B] hover:bg-[#eab855] text-[#0B0E14] py-6 text-base font-bold rounded-2xl gap-2">
								<Gamepad2 className="w-5 h-5" />
								Jogar Simulação 72h
							</Button>
						</Link>

						<div className="grid grid-cols-1 gap-2">
							<Link
								href="/recursos"
								onClick={() => setIsOpen(false)}
								className="flex items-center gap-3 px-4 py-3.5 rounded-xl bg-[#121722] border border-[#2BB673]/30 text-sm font-semibold text-[#F5F3EE]"
							>
								<MapPin className="w-4 h-4 text-[#2BB673]" />
								Guia de Rua (Sua Cidade)
							</Link>
							<Link
								href="/municipios"
								onClick={() => setIsOpen(false)}
								className="flex items-center gap-3 px-4 py-3.5 rounded-xl bg-[#121722] border border-sky-400/30 text-sm font-semibold text-[#F5F3EE]"
							>
								<Building2 className="w-4 h-4 text-sky-400" />
								Municípios (Oferta & Dados)
							</Link>
							<Link
								href="/formacao"
								onClick={() => setIsOpen(false)}
								className="flex items-center gap-3 px-4 py-3.5 rounded-xl bg-[#121722] border border-[#E5A93B]/30 text-sm font-semibold text-[#F5F3EE]"
							>
								<GraduationCap className="w-4 h-4 text-[#E5A93B]" />
								Escola Aberta (8 Módulos)
							</Link>
							{exploreLinks.map((link) => (
								<Link
									key={link.href}
									href={link.href}
									onClick={() => setIsOpen(false)}
									className="flex items-center gap-3 px-4 py-3 rounded-xl bg-[#121722]/70 border border-white/5 text-sm font-medium text-[#F5F3EE]/90"
								>
									{link.icon}
									{link.label}
								</Link>
							))}
						</div>

						<div className="pt-2 space-y-3 border-t border-white/10">
							{session ? (
								<div className="bg-[#121722] border border-white/10 rounded-xl p-3 flex items-center justify-between gap-3">
									<div className="min-w-0">
										<p className="text-sm font-bold text-white truncate">
											{session.user?.name}
										</p>
										<p className="text-[11px] text-[#9BA3B0] truncate">
											{session.user?.email}
										</p>
									</div>
									<button
										type="button"
										onClick={() => signOut()}
										className="p-2 text-[#DC5B4B] hover:bg-[#DC5B4B]/10 rounded-lg"
										aria-label="Sair"
									>
										<LogOut className="w-4 h-4" />
									</button>
								</div>
							) : (
								<Button
									onClick={() => signIn("google")}
									className="w-full bg-[#121722] hover:bg-[#19202e] border border-white/15 py-5 text-sm font-semibold rounded-xl gap-2"
								>
									<LogIn className="w-4 h-4" /> Entrar com Google
								</Button>
							)}
							<div className="flex justify-center">
								<SyncButton />
							</div>
						</div>
					</div>
				</div>
			)}
		</nav>
	);
}
