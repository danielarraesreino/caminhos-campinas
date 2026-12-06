"use client";

import {
	ArrowLeft,
	ArrowRight,
	Bot,
	Check,
	HeartHandshake,
	MessageSquare,
	Newspaper,
	RefreshCw,
	Shield,
	ThumbsDown,
	ThumbsUp,
	X,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";

interface Partner {
	id: string;
	name: string;
	category: string;
	city?: string;
	status: string;
	createdAt: string;
}

interface Story {
	id: string;
	content: string;
	source: string;
	status: string;
	createdAt: string;
}

interface Post {
	id: string;
	title?: string;
	content: string;
	category: string;
	status: string;
	createdAt: string;
}

export default function AdminDashboard() {
	const { status } = useSession();
	const router = useRouter();
	const [partners, setPartners] = useState<Partner[]>([]);
	const [stories, setStories] = useState<Story[]>([]);
	const [posts, setPosts] = useState<Post[]>([]);
	const [loading, setLoading] = useState(true);
	const [activeTab, setActiveTab] = useState<"partners" | "stories" | "posts">(
		"partners",
	);

	useEffect(() => {
		if (status === "unauthenticated") {
			router.push("/login?callbackUrl=/auditoria/dashboard");
		}
	}, [status, router]);

	const fetchData = useCallback(async () => {
		if (status !== "authenticated") return;
		setLoading(true);
		try {
			// Fetching from standard API routes
			const [pRes, sRes, postsRes] = await Promise.all([
				fetch("/api/partners"),
				fetch("/api/stories"),
				fetch("/api/posts"),
			]);

			if (pRes.ok) {
				const pData = await pRes.json();
				setPartners(Array.isArray(pData.partners) ? pData.partners : []);
			}

			if (sRes.ok) {
				const sData = await sRes.json();
				setStories(Array.isArray(sData) ? sData : []);
			}

			if (postsRes.ok) {
				const postsData = await postsRes.json();
				setPosts(Array.isArray(postsData) ? postsData : []);
			}
		} catch (err) {
			console.error("Error fetching admin data:", err);
		} finally {
			setLoading(false);
		}
	}, [status]);

	useEffect(() => {
		fetchData();
	}, [fetchData]);

	return (
		<main className="min-h-screen bg-slate-950 text-white p-6 md:p-12">
			<div className="max-w-6xl mx-auto space-y-8">
				<header className="flex flex-col md:flex-row md:items-center justify-between gap-6">
					<div className="space-y-2">
						<Link
							href="/auditoria"
							className="flex items-center gap-2 text-slate-400 hover:text-white transition-colors text-sm group"
						>
							<ArrowLeft
								size={16}
								className="group-hover:-translate-x-1 transition-transform"
							/>
							Voltar para Auditoria
						</Link>
						<h1 className="text-4xl font-black uppercase tracking-tighter flex items-center gap-3">
							<Shield className="text-blue-500" size={36} />
							Painel de Controle
						</h1>
						<p className="text-slate-400">
							Visualização de dados brutos e submissões da comunidade.
						</p>
					</div>

					<Button
						onClick={fetchData}
						variant="outline"
						className="border-slate-800 bg-slate-900/50 hover:bg-slate-800 gap-2"
					>
						<RefreshCw size={16} className={loading ? "animate-spin" : ""} />
						Atualizar Dados
					</Button>
				</header>

				<div className="flex gap-4 border-b border-slate-800 pb-px">
					<button
						type="button"
						onClick={() => setActiveTab("partners")}
						className={`pb-4 px-2 font-bold uppercase tracking-widest text-xs transition-all border-b-2 ${activeTab === "partners" ? "border-blue-500 text-white" : "border-transparent text-slate-500 hover:text-slate-300"}`}
					>
						Parcerias ({partners.length})
					</button>
					<button
						type="button"
						onClick={() => setActiveTab("stories")}
						className={`pb-4 px-2 font-bold uppercase tracking-widest text-xs transition-all border-b-2 ${activeTab === "stories" ? "border-blue-500 text-white" : "border-transparent text-slate-500 hover:text-slate-300"}`}
					>
						Histórias ({stories.length})
					</button>
					{/*
					 * A aba de posts existia no estado e na renderização, mas nunca teve
					 * botão: não havia como chegar nela. Somado ao 405 de GET /api/posts,
					 * o texto enviado em /jornal/submeter ficava PENDING sem que ninguém
					 * pudesse aprová-lo.
					 */}
					<button
						type="button"
						onClick={() => setActiveTab("posts")}
						className={`pb-4 px-2 font-bold uppercase tracking-widest text-xs transition-all border-b-2 ${activeTab === "posts" ? "border-blue-500 text-white" : "border-transparent text-slate-500 hover:text-slate-300"}`}
					>
						Jornal ({posts.length})
					</button>
				</div>

				{loading ? (
					<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-pulse">
						{[1, 2, 3, 4, 5, 6].map((i) => (
							<div
								key={i}
								className="h-40 bg-slate-900 rounded-2xl border border-slate-800"
							/>
						))}
					</div>
				) : (
					<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
						{activeTab === "partners" ? (
							partners.length === 0 ? (
								<EmptyState
									icon={<HeartHandshake size={48} />}
									title="Nenhum parceiro encontrado"
								/>
							) : (
								partners.map((p) => (
									<ModerationCard
										key={p.id}
										item={p}
										type="partner"
										onAction={fetchData}
									/>
								))
							)
						) : activeTab === "stories" ? (
							stories.length === 0 ? (
								<EmptyState
									icon={<MessageSquare size={48} />}
									title="Nenhuma história encontrada"
								/>
							) : (
								stories.map((s) => (
									<ModerationCard
										key={s.id}
										item={s}
										type="story"
										onAction={fetchData}
									/>
								))
							)
						) : posts.length === 0 ? (
							<EmptyState
								icon={<Newspaper size={48} />}
								title="Nenhum relato encontrado"
							/>
						) : (
							posts.map((p) => (
								<ModerationCard
									key={p.id}
									item={p}
									type="post"
									onAction={fetchData}
								/>
							))
						)}
					</div>
				)}
			</div>
		</main>
	);
}

function ModerationCard({
	item,
	type,
	onAction,
}: {
	// biome-ignore lint/suspicious/noExplicitAny: Generic item
	item: any;
	type: "partner" | "story" | "post";
	onAction: () => void;
}) {
	const [analyzing, setAnalyzing] = useState(false);
	const [analysis, setAnalysis] = useState<any>(null);

	const handleModerate = async (status: "APPROVED" | "REJECTED") => {
		try {
			const res = await fetch("/api/moderation", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ id: item.id, type, status }),
			});
			if (res.ok) onAction();
		} catch (err) {
			console.error("Moderation error:", err);
		}
	};

	const runAIAnalysis = async () => {
		setAnalyzing(true);
		try {
			const content = item.content || item.description || item.name;
			const res = await fetch("/api/chat", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					messages: [{ role: "user", content }],
					mode: "validation",
				}),
			});

			if (res.ok) {
				const reader = res.body?.getReader();
				const decoder = new TextDecoder();
				let fullText = "";
				if (reader) {
					while (true) {
						const { done, value } = await reader.read();
						if (done) break;
						fullText += decoder.decode(value);
					}
					// Parser JSON from the stream
					try {
						const jsonMatch = fullText.match(/\{[\s\S]*\}/);
						if (jsonMatch) setAnalysis(JSON.parse(jsonMatch[0]));
					} catch (e) {
						console.error("Failed to parse AI response", e);
					}
				}
			}
		} catch (err) {
			console.error("AI Analysis error:", err);
		} finally {
			setAnalyzing(false);
		}
	};

	const getCategoryBadge = () => {
		const category = item.category || item.source || type;
		return (
			<span className="text-[9px] font-black uppercase tracking-widest bg-zinc-800 text-zinc-400 px-2 py-1 rounded-md border border-zinc-700/50">
				{category}
			</span>
		);
	};

	return (
		<div className="bg-zinc-900/40 border border-zinc-800/50 p-6 rounded-3xl hover:border-zinc-700 transition-all flex flex-col justify-between group h-full backdrop-blur-sm">
			<div className="space-y-4">
				<div className="flex justify-between items-start">
					{getCategoryBadge()}
					<span className="text-[9px] text-zinc-500 font-mono">
						{new Date(item.createdAt).toLocaleDateString()}
					</span>
				</div>

				<div>
					{item.title && (
						<h3 className="text-lg font-bold text-white mb-2 uppercase tracking-tight">
							{item.title}
						</h3>
					)}
					{type === "partner" && (
						<h3 className="text-lg font-bold text-white mb-2 uppercase tracking-tight">
							{item.name}
						</h3>
					)}
					<p className="text-zinc-400 text-sm leading-relaxed italic line-clamp-4">
						"{item.content || item.description || "Sem conteúdo"}"
					</p>
				</div>

				{analysis && (
					<div className="bg-blue-500/5 border border-blue-500/20 rounded-2xl p-4 animate-in fade-in slide-in-from-top-2">
						<div className="flex items-center gap-2 mb-2">
							<Bot size={14} className="text-blue-400" />
							<span className="text-[10px] font-black uppercase tracking-widest text-blue-400">
								Parecer do Maestro
							</span>
							<div className="ml-auto flex items-center gap-1">
								<div className="w-12 h-1 bg-zinc-800 rounded-full overflow-hidden">
									<div
										className="h-full bg-blue-500"
										style={{ width: `${analysis.score}%` }}
									/>
								</div>
								<span className="text-[10px] font-bold text-white">
									{analysis.score}
								</span>
							</div>
						</div>
						<p className="text-[11px] text-zinc-300 leading-tight">
							{analysis.assessment}
						</p>
						<div className="flex gap-1 mt-2 flex-wrap">
							{analysis.ods_suggestions?.map((ods: string) => (
								<span
									key={ods}
									className="text-[8px] font-bold px-1.5 py-0.5 bg-zinc-800 text-zinc-400 rounded border border-zinc-700"
								>
									{ods}
								</span>
							))}
						</div>
					</div>
				)}
			</div>

			<div className="mt-6 space-y-3">
				{!analysis && (
					<Button
						onClick={runAIAnalysis}
						disabled={analyzing}
						variant="outline"
						className="w-full border-zinc-800 text-[10px] font-bold uppercase tracking-widest gap-2 h-10 hover:bg-blue-500/10 hover:text-blue-400"
					>
						{analyzing ? (
							<RefreshCw size={14} className="animate-spin" />
						) : (
							<Bot size={14} />
						)}
						Pedir Parecer I.A.
					</Button>
				)}

				<div className="flex gap-2">
					<button
						type="button"
						onClick={() => handleModerate("APPROVED")}
						className="flex-1 bg-emerald-500/10 hover:bg-emerald-400 text-emerald-500 hover:text-black border border-emerald-500/20 py-2.5 rounded-xl transition-all flex items-center justify-center gap-2 text-[10px] font-black uppercase tracking-widest"
					>
						<Check size={14} /> Aprovar
					</button>
					<button
						type="button"
						onClick={() => handleModerate("REJECTED")}
						className="flex-1 bg-red-500/10 hover:bg-red-400 text-red-500 hover:text-black border border-red-500/20 py-2.5 rounded-xl transition-all flex items-center justify-center gap-2 text-[10px] font-black uppercase tracking-widest"
					>
						<X size={14} /> Rejeitar
					</button>
				</div>

				<div className="flex justify-between items-center px-1">
					<span className="text-[9px] font-bold text-zinc-600 uppercase tracking-widest">
						Status: {item.status || "PENDENTE"}
					</span>
					<div className="flex items-center gap-1 text-[9px] font-bold text-zinc-500">
						Detalhes <ArrowRight size={10} />
					</div>
				</div>
			</div>
		</div>
	);
}

function EmptyState({ icon, title }: { icon: React.ReactNode; title: string }) {
	return (
		<div className="col-span-full h-80 flex flex-col items-center justify-center text-zinc-700 bg-zinc-900/20 border-2 border-dashed border-zinc-900 rounded-[3rem] p-12 text-center">
			<div className="mb-6 bg-zinc-900 w-20 h-20 rounded-full flex items-center justify-center border border-zinc-800">
				{icon}
			</div>
			<p className="font-black uppercase tracking-[0.2em] text-xs mb-2">
				{title}
			</p>
			<p className="text-zinc-500 text-sm max-w-xs">
				Não encontramos registros pendentes nesta categoria. Relaxa e toma um
				café.
			</p>
		</div>
	);
}
