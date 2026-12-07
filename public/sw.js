const CACHE_NAME = "caminhos-brasil-v8";
const AUDIO_CACHE = "caminhos-audio-v4";

const ASSETS_TO_CACHE = [
	"/",
	"/manifest.webmanifest",
	"/brand/caminhos-brasil-mark.svg",
	"/icon-192.png",
	"/icon-512.png",
	"/data/services-campinas.json",
	"/data/cities/3509502.json",
];

// Audio files que serão pré-cacheados (adicione conforme necessário)
const AUDIO_FILES = [];

const OFFLINE_HTML = `<!doctype html>
<html lang="pt-BR">
<head>
	<meta charset="utf-8" />
	<meta name="viewport" content="width=device-width,initial-scale=1" />
	<title>Modo Offline — Caminhos Brasil</title>
	<style>
		body { font-family: system-ui, sans-serif; background: #020617; color: #f8fafc; margin: 0; padding: 2rem; display: flex; min-height: 100vh; align-items: center; justify-content: center; }
		main { max-width: 28rem; border: 1px solid #1e293b; border-radius: 1rem; padding: 1.5rem; background: #0f172a; }
		h1 { font-size: 1.25rem; margin: 0 0 0.75rem; color: #facc15; }
		p { font-size: 0.95rem; line-height: 1.5; color: #cbd5e1; margin: 0 0 1rem; }
		a { color: #60a5fa; text-decoration: underline; font-weight: 600; }
	</style>
</head>
<body>
	<main>
		<h1>Você está offline</h1>
		<p>Sem conexão no momento. Se você já visitou a plataforma antes, tente voltar à página inicial para consultar o guia em cache.</p>
		<p><a href="/">Tentar carregar início</a></p>
	</main>
</body>
</html>`;

self.addEventListener("install", (event) => {
	event.waitUntil(
		Promise.all([
			caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS_TO_CACHE)),
			caches.open(AUDIO_CACHE).then((cache) => {
				if (AUDIO_FILES.length > 0) {
					return cache.addAll(AUDIO_FILES);
				}
				return Promise.resolve();
			}),
		]),
	);
	self.skipWaiting();
});

self.addEventListener("activate", (event) => {
	event.waitUntil(
		caches
			.keys()
			.then((keyList) =>
				Promise.all(
					keyList
						.filter((key) => key !== CACHE_NAME && key !== AUDIO_CACHE)
						.map((key) => caches.delete(key)),
				),
			)
			.then(() => self.clients.claim()),
	);
});

self.addEventListener("fetch", (event) => {
	if (
		event.request.method !== "GET" ||
		event.request.url.includes("/api/") ||
		!event.request.url.startsWith("http")
	) {
		return;
	}

	const url = new URL(event.request.url);

	// Navegações: Network-First com fallback para página em cache ou tela offline honesta
	if (event.request.mode === "navigate") {
		event.respondWith(
			fetch(event.request)
				.then((networkResponse) => {
					if (networkResponse && networkResponse.status === 200) {
						const copy = networkResponse.clone();
						caches.open(CACHE_NAME).then((cache) => {
							cache.put(event.request, copy);
						});
					}
					return networkResponse;
				})
				.catch(async () => {
					const cachedExact = await caches.match(event.request);
					if (cachedExact) return cachedExact;
					const cachedHome = await caches.match("/");
					if (cachedHome) return cachedHome;
					return new Response(OFFLINE_HTML, {
						status: 503,
						headers: { "Content-Type": "text/html; charset=utf-8" },
					});
				}),
		);
		return;
	}

	// Avatares DiceBear: Cache-First
	if (/^https:\/\/api\.dicebear\.com/.test(event.request.url)) {
		event.respondWith(
			caches.match(event.request).then((cachedResponse) => {
				if (cachedResponse) return cachedResponse;
				return fetch(event.request)
					.then((networkResponse) => {
						if (!networkResponse || networkResponse.status !== 200) {
							return networkResponse;
						}
						const copy = networkResponse.clone();
						caches.open(CACHE_NAME).then((cache) => {
							cache.put(event.request, copy);
						});
						return networkResponse;
					})
					.catch(
						() =>
							new Response(null, {
								status: 503,
								statusText: "Service Unavailable",
							}),
					);
			}),
		);
		return;
	}

	// Pacotes municipais R2 ou locais: Cache-First / Stale-While-Revalidate mesmo cross-origin (r2.dev)
	if (/(\/cities\/|\/data\/cities\/)[0-9]{7}\.json$/i.test(url.pathname)) {
		event.respondWith(
			caches.match(event.request).then((cachedResponse) => {
				const networkFetch = fetch(event.request)
					.then((networkResponse) => {
						if (networkResponse && networkResponse.status === 200) {
							const copy = networkResponse.clone();
							caches.open(CACHE_NAME).then((cache) => {
								cache.put(event.request, copy);
							});
						}
						return networkResponse;
					})
					.catch(
						() =>
							cachedResponse ||
							new Response(null, {
								status: 503,
								statusText: "Service Unavailable",
							}),
					);
				return cachedResponse || networkFetch;
			}),
		);
		return;
	}

	// Áudio: Cache-First
	if (/\.(mp3|wav|ogg|m4a|aac)$/i.test(url.pathname)) {
		event.respondWith(
			caches.match(event.request).then((cachedResponse) => {
				if (cachedResponse) return cachedResponse;
				return fetch(event.request)
					.then((networkResponse) => {
						if (!networkResponse || networkResponse.status !== 200) {
							return networkResponse;
						}
						const copy = networkResponse.clone();
						caches.open(AUDIO_CACHE).then((cache) => {
							cache.put(event.request, copy);
						});
						return networkResponse;
					})
					.catch(
						() =>
							new Response(null, {
								status: 503,
								statusText: "Service Unavailable",
							}),
					);
			}),
		);
		return;
	}

	// Demais recursos: Stale-While-Revalidate sempre retornando Response válido
	event.respondWith(
		caches.match(event.request).then((cachedResponse) => {
			const networkFetch = fetch(event.request)
				.then((networkResponse) => {
					if (
						networkResponse &&
						networkResponse.status === 200 &&
						networkResponse.type === "basic"
					) {
						const copy = networkResponse.clone();
						caches.open(CACHE_NAME).then((cache) => {
							cache.put(event.request, copy);
						});
					}
					return networkResponse;
				})
				.catch(
					() =>
						cachedResponse ||
						new Response(null, {
							status: 503,
							statusText: "Service Unavailable",
						}),
				);

			return cachedResponse || networkFetch;
		}),
	);
});
