"use client";

import { SessionProvider } from "next-auth/react";

import { TooltipProvider } from "@/components/ui/tooltip";
import { ToastProvider } from "@/contexts/ToastContext";

export function Providers({ children }: { children: React.ReactNode }) {
	return (
		<SessionProvider>
			<TooltipProvider delayDuration={300}>
				<ToastProvider>{children}</ToastProvider>
			</TooltipProvider>
		</SessionProvider>
	);
}
