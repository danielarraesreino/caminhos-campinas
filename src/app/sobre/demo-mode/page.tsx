import { notFound } from "next/navigation";
import DemoModeClient from "./DemoModeClient";

export const dynamic = "force-dynamic";

export default function DemoModePage() {
	if (process.env.NODE_ENV === "production") {
		notFound();
	}

	return <DemoModeClient />;
}
