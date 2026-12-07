"use client";

import {
	ArrowLeft,
	CreditCard,
	FileText,
	HardDrive,
	Trash2,
	Upload,
	Wallet,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

type DocCategory = "rg" | "cpf" | "ctps" | "receita";

interface StoredVaultDoc {
	id: string;
	category: DocCategory;
	filename: string;
	dataUrl: string;
	createdAt: number;
}

const VAULT_DB_NAME = "caminhos_cofre_local_v1";
const VAULT_STORE_NAME = "vault_docs";

const CATEGORY_META: {
	id: DocCategory;
	title: string;
	desc: string;
}[] = [
	{ id: "rg", title: "RG / Identidade", desc: "Cadastro e benefícios" },
	{ id: "cpf", title: "CPF", desc: "Auxílios e SUS" },
	{
		id: "ctps",
		title: "Carteira de Trabalho",
		desc: "Encaminhamento de emprego",
	},
	{ id: "receita", title: "Receitas Médicas", desc: "Retirada na UBS/CAPS" },
];

function openVaultDb(): Promise<IDBDatabase> {
	return new Promise((resolve, reject) => {
		const req = indexedDB.open(VAULT_DB_NAME, 1);
		req.onupgradeneeded = () => {
			const db = req.result;
			if (!db.objectStoreNames.contains(VAULT_STORE_NAME)) {
				db.createObjectStore(VAULT_STORE_NAME, { keyPath: "id" });
			}
		};
		req.onsuccess = () => resolve(req.result);
		req.onerror = () => reject(req.error);
	});
}

async function listVaultDocs(): Promise<StoredVaultDoc[]> {
	if (typeof window === "undefined" || !("indexedDB" in window)) return [];
	const db = await openVaultDb();
	return new Promise((resolve, reject) => {
		const tx = db.transaction([VAULT_STORE_NAME], "readonly");
		const req = tx.objectStore(VAULT_STORE_NAME).getAll();
		req.onsuccess = () => resolve((req.result as StoredVaultDoc[]) ?? []);
		req.onerror = () => reject(req.error);
	});
}

async function saveVaultDoc(doc: StoredVaultDoc): Promise<void> {
	const db = await openVaultDb();
	return new Promise((resolve, reject) => {
		const tx = db.transaction([VAULT_STORE_NAME], "readwrite");
		tx.objectStore(VAULT_STORE_NAME).put(doc);
		tx.oncomplete = () => resolve();
		tx.onerror = () => reject(tx.error);
	});
}

async function removeVaultDoc(id: string): Promise<void> {
	const db = await openVaultDb();
	return new Promise((resolve, reject) => {
		const tx = db.transaction([VAULT_STORE_NAME], "readwrite");
		tx.objectStore(VAULT_STORE_NAME).delete(id);
		tx.oncomplete = () => resolve();
		tx.onerror = () => reject(tx.error);
	});
}

export default function VaultClient() {
	const [docs, setDocs] = useState<StoredVaultDoc[]>([]);
	const [selectedCategory, setSelectedCategory] = useState<DocCategory>("rg");
	const [previewDoc, setPreviewDoc] = useState<StoredVaultDoc | null>(null);
	const [statusMsg, setStatusMsg] = useState<string | null>(null);
	const fileInputRef = useRef<HTMLInputElement>(null);

	const reloadDocs = useCallback(async () => {
		try {
			const items = await listVaultDocs();
			setDocs(items.sort((a, b) => b.createdAt - a.createdAt));
		} catch (err) {
			console.error("Erro ao ler cofre local:", err);
		}
	}, []);

	useEffect(() => {
		void reloadDocs();
	}, [reloadDocs]);

	const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
		const file = e.target.files?.[0];
		if (!file) return;

		if (file.size > 5 * 1024 * 1024) {
			setStatusMsg("Arquivo muito grande (máximo 5 MB por imagem).");
			return;
		}

		const reader = new FileReader();
		reader.onload = async () => {
			try {
				const newDoc: StoredVaultDoc = {
					id: `${selectedCategory}_${Date.now()}`,
					category: selectedCategory,
					filename: file.name,
					dataUrl: String(reader.result || ""),
					createdAt: Date.now(),
				};
				await saveVaultDoc(newDoc);
				await reloadDocs();
				setPreviewDoc(newDoc);
				setStatusMsg("Cópia salva somente no IndexedDB deste aparelho.");
			} catch (err) {
				console.error("Erro ao salvar no cofre:", err);
				setStatusMsg("Não foi possível salvar no armazenamento local.");
			}
		};
		reader.readAsDataURL(file);
		e.target.value = "";
	};

	const handleDelete = async (id: string) => {
		await removeVaultDoc(id);
		if (previewDoc?.id === id) setPreviewDoc(null);
		await reloadDocs();
		setStatusMsg("Documento removido deste navegador.");
	};

	const renderIcon = (cat: DocCategory) => {
		switch (cat) {
			case "rg":
				return <CreditCard className="text-blue-400" />;
			case "cpf":
				return <FileText className="text-green-400" />;
			case "ctps":
				return <Wallet className="text-amber-400" />;
			case "receita":
				return <ActivityIcon className="text-red-400" />;
		}
	};

	const filteredDocs = docs.filter((d) => d.category === selectedCategory);

	return (
		<div className="min-h-screen bg-black text-slate-100 pt-16 pb-20">
			<header className="border-b border-slate-800 p-4 bg-slate-900/90 backdrop-blur">
				<div className="max-w-2xl mx-auto flex flex-wrap items-center justify-between gap-3">
					<div className="flex items-center gap-3">
						<Link href="/">
							<Button
								variant="ghost"
								size="icon"
								className="text-slate-400 hover:text-white"
								aria-label="Voltar para início"
							>
								<ArrowLeft className="w-5 h-5" />
							</Button>
						</Link>
						<h1 className="text-lg font-bold text-white">
							Cofre Digital Local
						</h1>
					</div>
					<div className="flex items-center gap-2 text-emerald-300 bg-emerald-950/40 px-3 py-1.5 rounded-full border border-emerald-800/60">
						<HardDrive className="w-3.5 h-3.5" />
						<span className="text-[11px] font-mono font-bold uppercase tracking-wider">
							Armazenamento Local no Aparelho (Sem Servidor)
						</span>
					</div>
				</div>
			</header>

			<main className="max-w-2xl mx-auto p-6 space-y-6">
				<div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4 text-xs text-slate-300 leading-relaxed">
					<strong className="text-white">Como funciona de verdade:</strong> as
					fotos selecionadas ficam salvas exclusivamente no{" "}
					<code>IndexedDB</code> deste navegador. Nada é enviado para nuvem ou
					servidor externo (portanto não há sincronização automática nem
					criptografia proprietária remota; se você limpar os dados do
					navegador, os arquivos locais serão apagados).
				</div>

				<div className="grid grid-cols-2 gap-4">
					{CATEGORY_META.map((cat) => {
						const count = docs.filter((d) => d.category === cat.id).length;
						const active = selectedCategory === cat.id;
						return (
							<button
								key={cat.id}
								type="button"
								onClick={() => {
									setSelectedCategory(cat.id);
									setPreviewDoc(null);
								}}
								className="text-left"
							>
								<Card
									className={`p-4 transition-colors cursor-pointer ${
										active
											? "bg-slate-800 border-blue-500 ring-1 ring-blue-500/40"
											: "bg-slate-900 border-slate-800 hover:border-slate-600"
									}`}
								>
									<div className="flex justify-between items-start mb-3">
										<div className="p-2 bg-slate-950 rounded-lg">
											{renderIcon(cat.id)}
										</div>
										<span className="text-xs font-mono text-slate-300">
											{count} ARQ
										</span>
									</div>
									<h2 className="font-bold text-sm text-white mb-1">
										{cat.title}
									</h2>
									<p className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">
										{cat.desc}
									</p>
								</Card>
							</button>
						);
					})}
				</div>

				<div className="bg-slate-900 rounded-2xl p-6 border border-slate-800 text-center space-y-4">
					<div className="w-12 h-12 bg-slate-800 rounded-full flex items-center justify-center mx-auto">
						<Upload className="text-blue-400" />
					</div>
					<div>
						<h3 className="font-bold text-white">
							Adicionar foto em{" "}
							{CATEGORY_META.find((c) => c.id === selectedCategory)?.title}
						</h3>
						<p className="text-sm text-slate-400">
							Escolha uma imagem legível (JPG/PNG/WebP até 5 MB) para guardar no
							aparelho.
						</p>
					</div>
					<input
						ref={fileInputRef}
						type="file"
						accept="image/*"
						className="hidden"
						onChange={handleFileChange}
					/>
					<Button
						type="button"
						onClick={() => fileInputRef.current?.click()}
						className="w-full bg-blue-600 hover:bg-blue-500 text-white font-bold"
					>
						Selecionar Foto do Dispositivo
					</Button>
					{statusMsg && (
						<p className="text-xs text-emerald-300 font-mono">{statusMsg}</p>
					)}
				</div>

				{filteredDocs.length > 0 && (
					<section className="space-y-3">
						<h3 className="text-xs font-mono uppercase tracking-wider text-slate-400">
							Arquivos guardados nesta categoria ({filteredDocs.length})
						</h3>
						<div className="space-y-2">
							{filteredDocs.map((doc) => (
								<div
									key={doc.id}
									className="flex items-center justify-between gap-3 bg-slate-900 border border-slate-800 rounded-xl p-3"
								>
									<button
										type="button"
										onClick={() => setPreviewDoc(doc)}
										className="text-left flex-1 min-w-0"
									>
										<p className="text-sm font-bold text-white truncate">
											{doc.filename}
										</p>
										<p className="text-[11px] font-mono text-slate-400">
											{new Date(doc.createdAt).toLocaleString("pt-BR")}
										</p>
									</button>
									<Button
										type="button"
										variant="ghost"
										size="icon"
										onClick={() => handleDelete(doc.id)}
										aria-label={`Remover ${doc.filename}`}
										className="text-red-400 hover:text-red-300 hover:bg-red-950/30 shrink-0"
									>
										<Trash2 className="w-4 h-4" />
									</Button>
								</div>
							))}
						</div>
					</section>
				)}

				{previewDoc && (
					<section className="bg-slate-900 border border-slate-700 rounded-2xl p-4 space-y-3">
						<div className="flex items-center justify-between">
							<span className="text-xs font-bold text-white">
								Pré-visualização local: {previewDoc.filename}
							</span>
							<button
								type="button"
								onClick={() => setPreviewDoc(null)}
								className="text-xs text-slate-400 hover:text-white"
							>
								Fechar
							</button>
						</div>
						{previewDoc.dataUrl && (
							<img
								src={previewDoc.dataUrl}
								alt={previewDoc.filename}
								className="w-full max-h-96 object-contain rounded-lg bg-black"
							/>
						)}
					</section>
				)}
			</main>
		</div>
	);
}

function ActivityIcon(props: React.SVGProps<SVGSVGElement>) {
	return (
		<svg
			role="img"
			aria-label="Ícone de Receita Médica"
			{...props}
			xmlns="http://www.w3.org/2000/svg"
			width="24"
			height="24"
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			strokeWidth="2"
			strokeLinecap="round"
			strokeLinejoin="round"
		>
			<path d="M22 12h-4l-3 9L9 3l-3 9H2" />
		</svg>
	);
}
