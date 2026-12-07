import { ArrowLeft, ArrowRight, MessageSquarePlus, User } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { AudioReader } from "@/components/ui/AudioReader";
import { getJournalEntries } from "@/lib/content/journal";

// Sem isto o texto aprovado pela moderação só apareceria no próximo build.
export const revalidate = 60;

export default async function JornalPage() {
	const posts = await getJournalEntries();

	return (
		<div className="min-h-screen bg-black text-slate-100 font-sans relative overflow-hidden">
			{/* Background Image - Realismo Sóbrio */}
			<div className="absolute inset-0 z-0 opacity-20 pointer-events-none">
				<Image
					src="/images/sobrio/jornal.png"
					alt="Fundo Jornal da Rua - Realismo Sóbrio"
					fill
					priority
					className="object-cover"
					quality={85}
				/>
				<div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/90 to-black" />
			</div>
			<div className="max-w-4xl mx-auto space-y-8 p-6 pt-24 pb-20 relative z-10">
				<header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-6">
					<div className="flex items-center gap-4">
						<Link
							href="/"
							className="p-2 hover:bg-slate-900 rounded-full transition-colors group"
							aria-label="Voltar para a página inicial"
						>
							<ArrowLeft className="w-6 h-6 text-slate-300 group-hover:text-white" />
						</Link>
						<div>
							<h1 className="text-3xl font-black uppercase tracking-tighter text-white">
								Jornal da Rua
							</h1>
							<p className="text-slate-300">
								Investigação sobre dados públicos, opinião e relatos diretos.
							</p>
						</div>
					</div>
					<Link
						href="/jornal/submeter"
						className="inline-flex items-center gap-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-bold px-4 py-2.5 text-xs uppercase tracking-wider transition-colors"
					>
						<MessageSquarePlus className="w-4 h-4" />
						Enviar relato / denúncia
					</Link>
				</header>

				<main className="grid gap-6" aria-label="Lista de matérias">
					{posts.map((post) => (
						<article
							key={post.id}
							className="bg-slate-900/80 border border-slate-800 rounded-xl overflow-hidden hover:border-amber-500/40 transition-all p-6 shadow-lg backdrop-blur-sm"
						>
							<header className="mb-4">
								<div className="flex justify-between items-start mb-2 gap-3">
									<div className="flex gap-2 items-center flex-wrap">
										<span className="text-xs font-bold text-blue-300 uppercase tracking-widest bg-blue-900/30 px-2 py-1 rounded">
											{post.category}
										</span>
										{post.origin === "comunidade" && (
											<span className="text-xs font-bold text-amber-200 uppercase tracking-widest bg-amber-900/30 border border-amber-500/30 px-2 py-1 rounded">
												Voz da comunidade
											</span>
										)}
										<AudioReader
											text={`${post?.title || ""}. ${post?.content || ""}`}
										/>
									</div>
									<time
										className="text-xs text-slate-300 font-mono shrink-0"
										dateTime={post.date}
									>
										{post.date}
									</time>
								</div>
								{post.title && (
									<h2 className="text-2xl font-bold text-white mb-2">
										<Link
											href={`/jornal/${post.id}`}
											className="hover:text-amber-300 transition-colors"
										>
											{post.title}
										</Link>
									</h2>
								)}
							</header>
							<section>
								<p className="text-slate-200 leading-relaxed font-medium whitespace-pre-line">
									{post.content}
								</p>
								<footer className="mt-6 pt-4 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3">
									<div className="flex items-center gap-3">
										<div className="w-8 h-8 rounded-full bg-blue-900/50 flex items-center justify-center border border-blue-500/30">
											<User className="w-4 h-4 text-blue-300" />
										</div>
										<span className="text-xs text-slate-300 font-medium">
											Por <span className="text-slate-100">{post.author}</span>
										</span>
									</div>
									<Link
										href={`/jornal/${post.id}`}
										className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-400 hover:text-amber-300 transition-colors"
									>
										Ler matéria completa
										<ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
									</Link>
								</footer>
							</section>
						</article>
					))}
				</main>
			</div>
		</div>
	);
}
