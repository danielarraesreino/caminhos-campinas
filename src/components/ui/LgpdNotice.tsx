"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

const STORAGE_KEY = "caminhos_lgpd_ack_v1";

export function LgpdNotice() {
	const [visible, setVisible] = useState(false);

	useEffect(() => {
		try {
			if (window.localStorage.getItem(STORAGE_KEY) !== "1") {
				setVisible(true);
			}
		} catch {
			setVisible(true);
		}
	}, []);

	const handleAck = () => {
		try {
			window.localStorage.setItem(STORAGE_KEY, "1");
		} catch {
			// Ignora erro caso armazenamento esteja bloqueado
		}
		setVisible(false);
	};

	if (!visible) return null;

	return (
		<aside
			aria-label="Aviso de privacidade e medição de navegação"
			className="fixed bottom-4 right-4 left-4 sm:left-auto sm:max-w-md z-[110] bg-slate-950/95 backdrop-blur-md border border-slate-800 rounded-2xl p-4 shadow-2xl text-xs text-slate-300"
		>
			<div className="flex flex-col gap-3">
				<p className="leading-relaxed">
					Utilizamos métricas técnicas agregadas (Vercel Analytics, Vercel Speed
					Insights e registro de erros Sentry quando configurado) para
					estabilidade, além de armazenamento local no seu aparelho (LGPD). Não
					vendemos dados nem fazemos rastreamento nominal.{" "}
					<Link
						href="/privacidade"
						className="text-blue-400 hover:text-blue-300 underline font-semibold"
					>
						Ver Política de Privacidade
					</Link>
					.
				</p>
				<div className="flex items-center justify-end gap-2">
					<button
						type="button"
						onClick={handleAck}
						className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold uppercase tracking-wider text-[11px] transition-colors"
					>
						Entendi
					</button>
				</div>
			</div>
		</aside>
	);
}
