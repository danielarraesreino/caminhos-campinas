import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MunicipalityOfferClient } from "@/components/cities/MunicipalityOfferClient";
import {
	AVAILABLE_CITIES,
	buildCityShortDescription,
	getCityBySlug,
	WAVE1_IBGE_CODES,
} from "@/data/cities";

export const dynamicParams = true;

export async function generateStaticParams() {
	return AVAILABLE_CITIES.filter((city) =>
		WAVE1_IBGE_CODES.has(city.codigo_ibge),
	).map((city) => ({ slug: city.slug }));
}

export async function generateMetadata({
	params,
}: {
	params: Promise<{ slug: string }>;
}): Promise<Metadata> {
	const { slug } = await params;
	const city = getCityBySlug(slug);
	if (!city) {
		return {
			title: "Município não encontrado | Caminhos Brasil",
		};
	}

	return {
		title: `${city.nome}/${city.uf} — Guia de Rua, Rede Pública e Oferta Municipal | Caminhos Brasil`,
		description: buildCityShortDescription(city),
	};
}

export default async function MunicipioDetailPage({
	params,
}: {
	params: Promise<{ slug: string }>;
}) {
	const { slug } = await params;
	const city = getCityBySlug(slug);
	if (!city) {
		notFound();
	}

	return <MunicipalityOfferClient city={city} />;
}
