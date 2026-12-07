import { ArrowLeft, BookOpen, Calendar, User } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AudioReader } from "@/components/ui/AudioReader";
import { getJournalEntryById } from "@/lib/content/journal";

export const revalidate = 60;

export default async function JornalArticlePage({
	params,
}: {
	params: Promise<{ id: string }>;
}) {
	const { id } = await params;
	const post = await getJournalEntryById(id);

	if (!post) {
		notFound();
	}

	const body = post.fullContent ?? post.content;

	return (
		<main className="min-h-screen bg-black text-slate-100 font-sans pt-24 pb-20 px-6">
			<article className="max-w-3xl mx-auto space-y-8">
				<Link
					href="/jornal"
					className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-amber-400 hover:text-amber-300 transition-colors"
				>
					<ArrowLeft className="w-4 h-4" /> Voltar ao Jornal da Rua
				</Link>

				<header className="space-y-4 border-b border-slate-800 pb-6">
					<div className="flex flex-wrap items-center gap-3 text-xs">
						<span className="font-bold text-blue-300 uppercase tracking-widest bg-blue-900/30 px-2.5 py-1 rounded">
							{post.category}
						</span>
						{post.origin === "comunidade" && (
							<span className="font-bold text-amber-200 uppercase tracking-widest bg-amber-900/30 border border-amber-500/30 px-2.5 py-1 rounded">
								Voz da comunidade
							</span>
						)}
						<span className="inline-flex items-center gap-1.5 text-slate-400 font-mono">
							<Calendar className="w-3.5 h-3.5" aria-hidden="true" />
							<time dateTime={post.date}>{post.date}</time>
						</span>
					</div>

					<h1 className="text-3xl sm:text-4xl font-black text-white leading-tight">
						{post.title ?? "Relato da Comunidade"}
					</h1>

					<div className="flex flex-wrap items-center justify-between gap-4 pt-2">
						<span className="inline-flex items-center gap-2 text-sm text-slate-300">
							<User className="w-4 h-4 text-blue-300" aria-hidden="true" />
							Por <strong className="text-white">{post.author}</strong>
						</span>
						<AudioReader text={`${post.title ?? ""}. ${body}`} />
					</div>
				</header>

				<section className="space-y-5 text-base sm:text-lg text-slate-200 leading-relaxed whitespace-pre-line">
					{body}
				</section>

				{post.sources && post.sources.length > 0 && (
					<section className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 space-y-3">
						<h2 className="text-sm font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-2">
							<BookOpen className="w-4 h-4" aria-hidden="true" />
							Fontes e Referências
						</h2>
						<ul className="list-disc pl-5 space-y-1.5 text-sm text-slate-300">
							{post.sources.map((src) => (
								<li key={src}>{src}</li>
							))}
						</ul>
					</section>
				)}

				<footer className="pt-6 border-t border-slate-800 flex flex-wrap justify-between items-center gap-4">
					<Link
						href="/jornal"
						className="text-sm font-bold text-slate-300 hover:text-white underline"
					>
						← Ver todas as matérias
					</Link>
					<Link
						href="/jornal/submeter"
						className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black text-xs font-bold uppercase tracking-wider transition-colors"
					>
						Enviar relato / denúncia
					</Link>
				</footer>
			</article>
		</main>
	);
}
