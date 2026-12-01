<script module lang="ts">
	const paths = {
		home: 'M3 10 12 3l9 7v10h-6v-6H9v6H3z',
		server: 'M4 4h16v7H4z M4 13h16v7H4z M7 7.5h.1 M7 16.5h.1 M11 7.5h6 M11 16.5h6',
		network: 'M3 9h5v6H3z M16 3h5v6h-5z M16 15h5v6h-5z M8 12h4 M12 6v12 M12 6h4 M12 18h4',
		windows: 'M3 6l18-3v18L3 18z M11 5v14 M3 12h18',
		app: 'M7 3h14v14H7z M7 7H3v14h14v-4',
		platform: 'M3 7h18 M6 3l-3 4 9 14 9-14-3-4z M8 7l4 14 4-14',
		storage: 'M5 6c0-2 3-3 7-3s7 1 7 3-3 3-7 3-7-1-7-3z M5 6v12c0 2 3 3 7 3s7-1 7-3V6 M5 12c0 2 3 3 7 3s7-1 7-3',
		metal: 'M6 5c0-2 12-2 12 0v14c0 2-12 2-12 0z M6 10c0 2 12 2 12 0 M6 15c0 2 12 2 12 0',
		key: 'M14 3a6 6 0 0 0-5 9l-6 6v3h4v-3h3v-3l2-2a6 6 0 1 0 2-10z M16 8h.1',
		card: 'M3 5h18v14H3z M3 9h18 M6 15h4',
		credit: 'M3 6c0-2 12-2 12 0s-12 2-12 0z M3 6v8c0 2 12 2 12 0V6 M3 10c0 2 12 2 12 0 M18 9c2 0 3 1 3 2v7c0 2-8 2-9 0',
		headset: 'M3 13v-1a9 9 0 0 1 18 0v5a4 4 0 0 1-4 4h-4 M3 12h4v6H3z M17 12h4v6h-4z',
		bell: 'M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9z M10 21h4',
		mcp: 'M4 7l8-4 8 4v10l-8 4-8-4z M4 7l8 4 8-4 M12 11v10 M8 5l8 4v5',
		plus: 'M12 5v14 M5 12h14',
		down: 'm6 9 6 6 6-6',
		up: 'm6 15 6-6 6 6',
		right: 'm9 6 6 6-6 6',
		warning: 'M12 3 2 20h20z M12 9v5 M12 17h.1',
		info: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z M12 11v6 M12 7h.1',
		close: 'm6 6 12 12 M18 6 6 18',
		menu: 'M4 6h16 M4 12h16 M4 18h16',
		trend: 'M12 4v16 M7 15l5 5 5-5'
	};

	export type IconName = keyof typeof paths;
</script>

<script lang="ts">
	let { name, size = 16 }: { name: IconName; size?: number } = $props();
</script>

<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
	<path d={paths[name]} />
</svg>
