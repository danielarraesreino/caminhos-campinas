import { Globe, MapPin, Phone } from "lucide-react";
import Link from "next/link";
import { getHubPartners } from "@/lib/content/partners";

// Revalidação para refletir cadastros aprovados na moderação.
export const revalidate = 60;

export default async function HubPage() {
	const partners = await getHubPartners();

	return (
		<div className="min-h-screen bg-slate-950 text-white p-8 pt-24 pb-20">
			<div className="max-w-6xl mx-auto">
				<h1 className="text-4xl font-black uppercase tracking-tighter mb-3 text-white">
					Diretório de Apoio Local{" "}
					<span className="text-slate-400 text-sm font-mono tracking-normal ml-2">
						| Piloto Campinas/SP
					</span>
				</h1>
				<p className="mb-4 text-base sm:text-lg text-slate-300 max-w-3xl leading-relaxed">
					Referências comunitárias e organizações com atuação direta no
					território para orientação rápida da população. A listagem é
					informativa e{" "}
					<strong>não implica patrocínio ou convênio formal</strong> com as
					entidades listadas.
				</p>
				<div className="mb-8">
					<Link
						href="/recursos"
						className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-400 hover:text-emerald-300 underline"
					>
						Ver rede pública oficial (SUAS 2024, CNES/SUS e IPEA) nas 15 cidades
						→
					</Link>
				</div>

				<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
					{partners.map((partner) => (
						<div
							key={partner.id}
							className="bg-slate-900 border border-slate-800 rounded-lg p-6 hover:border-blue-500/50 transition-colors flex flex-col justify-between"
						>
							<div>
								<div className="flex justify-between items-start mb-4 gap-3">
									<h2 className="text-xl font-bold text-blue-100">
										{partner.name}
									</h2>
									<div className="flex flex-col items-end gap-1 shrink-0">
										<span className="text-xs font-mono px-2 py-1 rounded bg-slate-800 text-slate-400 border border-slate-700">
											{partner.type}
										</span>
										{partner.origin === "comunidade" && (
											<span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-amber-900/30 text-amber-200 border border-amber-500/30">
												Cadastro da rede
											</span>
										)}
									</div>
								</div>

								<p className="text-slate-400 text-sm mb-4 min-h-[40px]">
									{partner.description}
								</p>

								<div className="space-y-2 text-sm text-slate-300 mb-6">
									{partner.address && (
										<div className="flex items-start gap-2">
											<MapPin className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
											<span>{partner.address}</span>
										</div>
									)}
									{partner.contact && (
										<div className="flex items-center gap-2">
											<Phone className="w-4 h-4 text-slate-500 shrink-0" />
											<a
												href={`tel:${partner.contact.replace(/\D/g, "")}`}
												className="hover:text-blue-300 transition-colors"
											>
												{partner.contact}
											</a>
										</div>
									)}
									{partner.website && (
										<div className="flex items-center gap-2">
											<Globe className="w-4 h-4 text-slate-500 shrink-0" />
											<a
												href={partner.website}
												target="_blank"
												rel="noopener noreferrer"
												className="text-blue-400 hover:text-blue-300 underline truncate"
											>
												{partner.website.replace(/^https?:\/\/(www\.)?/, "")}
											</a>
										</div>
									)}
								</div>
							</div>

							<div className="flex flex-wrap gap-2 mt-auto">
								{partner.services.map((service) => (
									<span
										key={service}
										className="text-xs px-2 py-1 rounded-full bg-blue-900/30 text-blue-300 border border-blue-900/50"
									>
										{service}
									</span>
								))}
							</div>
						</div>
					))}
				</div>

				<div className="mt-12 p-6 bg-slate-900/50 border border-dashed border-slate-800 rounded-lg text-center">
					<p className="text-slate-400">
						Você representa uma organização ou coletivo e quer incluir o ponto
						no diretório público?
					</p>
					<Link
						href="/hub/cadastro"
						className="mt-4 inline-block px-6 py-3 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-md transition-colors"
					>
						Cadastrar Instituição
					</Link>
				</div>
			</div>
		</div>
	);
}
