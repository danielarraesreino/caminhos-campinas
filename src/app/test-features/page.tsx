import { notFound } from "next/navigation";
import TestFeaturesClient from "./TestFeaturesClient";

export const dynamic = "force-dynamic";

export default function TestFeaturesPage() {
	if (process.env.NODE_ENV === "production") {
		notFound();
	}

	return <TestFeaturesClient />;
}
