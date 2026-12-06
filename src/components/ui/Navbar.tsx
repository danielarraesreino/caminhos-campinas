import {
	BarChart,
	BookOpen,
	ChevronDown,
	Database,
	Gamepad,
	HeartHandshake,
	LogIn,
	LogOut,
	MapPin,
	Menu,
	Newspaper,
	Search,
	Settings,
	ShieldAlert,
	User as UserIcon,
	Users,
	Wifi,
	WifiOff,
	X,
} from "lucide-react";
import Link from "next/link";
import { signIn, signOut, useSession } from "next-auth/react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { SyncButton } from "@/components/ui/SyncButton";

export function Navbar() {
	const { data: session } = useSession();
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

	// Navigation groups based on the 4 proposed pillars
	const sections = [
		{
			id: "survival",
			label: "Sobrevivência",
			icon: <ShieldAlert className="w-4 h-4" />,
			links: [
				{
					href: "/recursos",
					label: "Guia de Rua",
					icon: <MapPin className="w-4 h-4" />,
					color: "text-yellow-400",
				},
				{
					href: "/educacao",
					label: "Educação",
					icon: <BookOpen className="w-4 h-4" />,
				},
				{
					href: "/cofre",
					label: "Meu Cofre",
					icon: <Database className="w-4 h-4" />,
				},
			],
		},
		{
			id: "audit",
			label: "Auditoria",
			icon: <BarChart className="w-4 h-4" />,
			links: [
				{
					href: "/transparencia",
					label: "Transparência",
					icon: <Search className="w-4 h-4" />,
				},
				{
					href: "/impacto",
					label: "O Abismo",
					icon: <BarChart className="w-4 h-4" />,
				},
			],
		},
		{
			id: "voice",
			label: "Voz & Ação",
			icon: <Newspaper className="w-4 h-4" />,
			links: [
				{
					href: "/jornal",
					label: "Jornal da Rua",
					icon: <Newspaper className="w-4 h-4" />,
				},
				{
					href: "/sugerir",
					label: "Sugerir História",
					icon: <Users className="w-4 h-4" />,
				},
			],
		},
		{
			id: "network",
			label: "Escola & Rede",
			icon: <HeartHandshake className="w-4 h-4" />,
			links: [
				{
					href: "/formacao",
					label: "Escola Aberta (8 Módulos)",
					icon: <BookOpen className="w-4 h-4" />,
					color: "text-yellow-400",
				},
				{
					href: "/biblioteca",
					label: "Biblioteca Técnica",
					icon: <Database className="w-4 h-4" />,
				},
				{
					href: "/curso",
					label: "Pré-inscrição Piloto",
					icon: <Gamepad className="w-4 h-4" />,
				},
				{
					href: "/hub",
					label: "Parceiros e Rede",
					icon: <HeartHandshake className="w-4 h-4" />,
				},
			],
		},
	];

	// Links operacionais para quem já colabora com o projeto (validação de dados,
	// CMS do jornal, cadastro de ONG). NÃO inclua aqui páginas de desenvolvimento:
	// "/test-features" (Validation Lab) e "/sobre/demo-mode" saíram da navegação
	// pública porque expõem ferramenta de teste a qualquer visitante — inclusive a
	// financiador em avaliação. As páginas continuam existindo e acessíveis por URL
	// direta para uso em dev; só não são anunciadas no menu.
	const devLinks = [
		{
			href: "/auditoria/validar",
			label: "Validar Dados",
			icon: <ShieldAlert className="w-3 h-3" />,
		},
		{
			href: "/jornal/submeter",
			label: "CMS Jornal",
			icon: <Newspaper className="w-3 h-3" />,
		},
		{
			href: "/hub/cadastro",
			label: "Cadastro ONG",
			icon: <HeartHandshake className="w-3 h-3" />,
		},
	];

	return (
		<nav
			className="fixed top-0 left-0 right-0 z-[100] bg-black/90 backdrop-blur-xl border-b border-zinc-800/50"
			aria-label="Navegação Principal"
		>
			<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
				<div className="flex items-center justify-between h-16">
					{/* 1. BRANDING */}
					<Link
						href="/"
						className="flex items-center gap-3 group shrink-0"
						aria-label="Voltar para a página inicial do Caminhos Campinas"
					>
						<div className="relative group-hover:scale-105 transition-transform duration-300">
							<div className="absolute -inset-2 bg-yellow-500/20 rounded-full blur-xl opacity-0 group-hover:opacity-100 transition-opacity" />
							<img
								src="/logo-cropped.png"
								alt="Logo Caminhos Campinas"
								className="w-12 h-12 object-contain relative z-10"
							/>
						</div>
					</Link>

					{/* 2. DESKTOP MENU */}
					<div className="hidden lg:flex items-center gap-2">
						<Link href="/jogar">
							<Button className="bg-yellow-600 hover:bg-yellow-500 text-black font-black uppercase tracking-widest text-[10px] h-11 px-8 rounded-xl mr-4 shadow-[0_0_20px_rgba(234,179,8,0.2)]">
								Intervir
							</Button>
						</Link>

						<div className="h-6 w-px bg-zinc-800 mx-2" />

						{sections.map((section) => (
							<div key={section.id} className="relative group">
								<button
									type="button"
									aria-label={`Abrir menu de sub-seções para ${section.label}`}
									aria-expanded="false"
									className="flex items-center gap-2 text-zinc-400 hover:text-white px-3 py-3 min-h-[44px] rounded-xl text-[10px] font-bold uppercase tracking-widest transition-all"
								>
									{section.label}
									<ChevronDown className="w-3 h-3 opacity-50 group-hover:rotate-180 transition-transform" />
								</button>
								<div className="absolute top-full left-0 mt-1 w-60 bg-zinc-950 border border-zinc-800 rounded-2xl shadow-2xl py-2 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all">
									{section.links.map((link) => (
										<Link
											key={link.href}
											href={link.href}
											className={`flex items-center gap-3 px-4 py-3 min-h-[40px] text-xs font-bold ${link.color || "text-zinc-400"} hover:bg-zinc-900 hover:text-white transition-colors`}
											aria-label={`Ir para ${link.label}`}
										>
											{link.icon}
											{link.label}
										</Link>
									))}
								</div>
							</div>
						))}

						<div className="h-10 w-px bg-zinc-800 mx-4" />

						<SyncButton />

						{/* CONTROLE DROP DOWN */}
						<div className="relative group">
							<Button
								variant="ghost"
								size="icon"
								className="text-zinc-400 hover:text-yellow-500 hover:bg-zinc-900 rounded-xl h-11 w-11"
								aria-label="Configurações e Centro de Controle"
							>
								<Settings className="w-4 h-4" />
							</Button>
							<div className="absolute top-full right-0 mt-1 w-64 bg-zinc-950 border border-zinc-800 rounded-2xl shadow-2xl py-2 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all">
								<div className="px-4 py-2 text-[9px] font-black text-zinc-400 uppercase tracking-[0.2em] border-b border-zinc-900 mb-1">
									Colaboração
								</div>
								{devLinks.map((link) => (
									<Link
										key={link.href}
										href={link.href}
										className="flex items-center gap-3 px-4 py-2.5 text-xs font-bold text-zinc-400 hover:bg-zinc-900 hover:text-white transition-colors"
									>
										{link.icon}
										{link.label}
									</Link>
								))}
								<button
									type="button"
									onClick={async () => {
										const { telemetry } = await import(
											"@/services/TelemetryService"
										);
										telemetry.exportTelemetryToJson();
									}}
									className="flex items-center gap-3 w-full px-4 py-2.5 text-xs font-black text-red-400 hover:bg-red-500/10 hover:text-red-300 transition-colors border-t border-zinc-900 mt-1"
								>
									<Database className="w-4 h-4" /> Export (.json)
								</button>
							</div>
						</div>

						{/* USER PROFILE SECTION */}
						<div className="h-10 w-px bg-zinc-800 mx-2" />

						{session ? (
							<div className="relative group">
								<button
									type="button"
									className="flex items-center gap-2 p-1 rounded-full border border-zinc-800 hover:border-zinc-700 transition-all"
								>
									{session.user?.image ? (
										<img
											src={session.user.image}
											alt={session.user.name || "User"}
											className="w-8 h-8 rounded-full object-cover"
										/>
									) : (
										<div className="w-8 h-8 rounded-full bg-zinc-800 flex items-center justify-center">
											<UserIcon className="w-4 h-4 text-zinc-400" />
										</div>
									)}
								</button>
								<div className="absolute top-full right-0 mt-1 w-56 bg-zinc-950 border border-zinc-800 rounded-2xl shadow-2xl py-2 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all">
									<div className="px-4 py-2 border-b border-zinc-900 mb-1">
										<p className="text-xs font-bold text-white truncate">
											{session.user?.name}
										</p>
										<p className="text-[10px] text-zinc-500 truncate">
											{session.user?.email}
										</p>
									</div>
									<button
										type="button"
										onClick={() => signOut()}
										className="flex items-center gap-3 w-full px-4 py-2.5 text-xs font-bold text-red-400 hover:bg-red-500/10 hover:text-red-300 transition-colors"
									>
										<LogOut className="w-4 h-4" /> Logout
									</button>
								</div>
							</div>
						) : (
							<Button
								variant="ghost"
								size="sm"
								onClick={() => signIn("google")}
								className="text-zinc-400 hover:text-white uppercase tracking-widest text-[9px] font-bold gap-2"
							>
								<LogIn className="w-4 h-4" /> Entrar
							</Button>
						)}

						{/* STATUS INDICATOR */}
						<div
							className={`ml-2 p-2 rounded-xl transition-colors ${isOnline ? "text-green-500/30" : "bg-red-500/10 text-red-500 border border-red-500/20"}`}
						>
							{isOnline ? (
								<Wifi className="w-4 h-4" />
							) : (
								<WifiOff className="w-4 h-4 animate-pulse" />
							)}
						</div>
					</div>

					{/* 3. MOBILE MENU BUTTON */}
					<div className="flex lg:hidden items-center gap-4">
						{!isOnline && (
							<div className="flex items-center gap-2 px-3 py-1 rounded-full bg-red-500/10 border border-red-500/20 text-red-500 text-[10px] font-black uppercase tracking-widest">
								Offline
							</div>
						)}
						<button
							type="button"
							onClick={() => setIsOpen(!isOpen)}
							className="p-3 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-white min-w-[44px] min-h-[44px] flex items-center justify-center"
							aria-label={isOpen ? "Fechar menu" : "Abrir menu"}
						>
							{isOpen ? (
								<X className="w-6 h-6" />
							) : (
								<Menu className="w-6 h-6" />
							)}
						</button>
					</div>
				</div>
			</div>

			{/* 4. MOBILE MENU (Drawer) */}
			{isOpen && (
				<div className="lg:hidden bg-black border-t border-zinc-900 h-screen overflow-y-auto pb-32 animate-in slide-in-from-top-2">
					<div className="px-6 py-8 space-y-8">
						<Link
							href="/jogar"
							onClick={() => setIsOpen(false)}
							className="block"
						>
							<Button className="w-full bg-yellow-500 hover:bg-yellow-400 text-black py-7 text-lg font-black uppercase tracking-[0.2em] rounded-2xl">
								Iniciar Intervenção
							</Button>
						</Link>

						{sections.map((section) => (
							<div key={section.id} className="space-y-3">
								<p className="text-[10px] font-black uppercase tracking-[0.3em] text-zinc-400 px-2">
									{section.label}
								</p>
								<div className="grid grid-cols-1 gap-1">
									{section.links.map((link) => (
										<Link
											key={link.href}
											href={link.href}
											onClick={() => setIsOpen(false)}
											className={`flex items-center gap-4 px-4 py-4 rounded-2xl text-base font-bold transition-all ${
												link.color
													? "bg-yellow-500/5 text-yellow-500 border border-yellow-500/10"
													: "text-zinc-300 bg-zinc-900/40 border border-zinc-800/50"
											}`}
										>
											<div className="p-2 bg-black rounded-lg border border-zinc-800">
												{link.icon}
											</div>
											{link.label}
										</Link>
									))}
								</div>
							</div>
						))}

						<div className="pt-4 space-y-4">
							<Link href="/apoie" onClick={() => setIsOpen(false)}>
								<Button
									variant="outline"
									className="w-full border-zinc-800 py-6 text-zinc-400 text-sm font-black uppercase tracking-widest"
								>
									Apoie a Causa
								</Button>
							</Link>

							{session ? (
								<div className="bg-zinc-900/50 border border-zinc-800 rounded-2xl p-4 flex items-center justify-between gap-4">
									<div className="flex items-center gap-3">
										{session.user?.image ? (
											<img
												src={session.user.image}
												alt={session.user.name || "User"}
												className="w-10 h-10 rounded-full object-cover"
											/>
										) : (
											<div className="w-10 h-10 rounded-full bg-zinc-800 flex items-center justify-center">
												<UserIcon className="w-5 h-5 text-zinc-400" />
											</div>
										)}
										<div>
											<p className="text-sm font-bold text-white leading-tight">
												{session.user?.name}
											</p>
											<p className="text-[10px] text-zinc-500 leading-tight">
												{session.user?.email}
											</p>
										</div>
									</div>
									<button
										type="button"
										onClick={() => signOut()}
										className="p-3 text-red-400 hover:bg-red-500/10 rounded-xl transition-colors"
										aria-label="Sair"
									>
										<LogOut className="w-5 h-5" />
									</button>
								</div>
							) : (
								<Button
									onClick={() => signIn("google")}
									className="w-full bg-zinc-800 hover:bg-zinc-700 py-6 text-sm font-bold uppercase tracking-widest rounded-2xl"
								>
									<LogIn className="mr-2 w-5 h-5" /> Entrar com Google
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
