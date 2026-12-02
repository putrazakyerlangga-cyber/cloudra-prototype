<script module lang="ts">
	const paths = {
		home: 'M3 10 12 3l9 7v10h-6v-6H9v6H3z',
		server: 'M4 4h16v7H4z M4 13h16v7H4z M7 7.5h.1 M7 16.5h.1 M11 7.5h6 M11 16.5h6',
		network: 'M3 9h5v6H3z M16 3h5v6h-5z M16 15h5v6h-5z M8 12h4 M12 6v12 M12 6h4 M12 18h4',
		windows: 'M3 6l18-3v18L3 18z M11 5v14 M3 12h18',
		app: 'M7 3h14v14H7z M7 7H3v14h14v-4',
		catalog: 'M4 4h6v6H4z M14 4h6v6h-6z M4 14h6v6H4z M14 14h6v6h-6z',
		profile: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18 M12 7a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5m-5 11c.5-2.5 2.4-4 5-4s4.5 1.5 5 4',
		devices: 'M3 5h14v11H3zm4 15h6m-3-4v4m9-11h3v11h-5v-2',
		monitor: 'M3 4h18v13H3z M8 21h8m-4-4v4',
		logout: 'M10 4H4v16h6m-1-8h12m-4-4 4 4-4 4',
		platform: 'M6 3a2 2 0 1 0 0 4 2 2 0 0 0 0-4 M18 3a2 2 0 1 0 0 4 2 2 0 0 0 0-4 M12 17a2 2 0 1 0 0 4 2 2 0 0 0 0-4 M6 7v2l6 5 6-5V7 M12 14v3',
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
		copy: 'M8 8h12v12H8z M16 8V4H4v12h4',
		check: 'm5 12 4 4L19 6',
		eye: 'M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6-10-6-10-6z M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0z',
		eyeOff: 'm3 3 18 18 M10.6 6.1 12 6c6.4 0 10 6 10 6a15 15 0 0 1-3.3 3.7 M6.1 7.2C3.5 9 2 12 2 12s3.6 6 10 6a11 11 0 0 0 4.7-1.1 M10 10a3 3 0 0 0 4 4',
		external: 'M14 4h6v6m0-6-9 9m-2-8H5v14h14v-4',
		plug: 'M9 3v5m6-5v5M6 8h12v3a6 6 0 0 1-12 0zm6 9v4',
		sparkle: 'm12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5z',
		folder: 'M3 7a2 2 0 0 1 2-2h5l2 3h7a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z',
		lock: 'M6 10h12v10H6z M9 10V7a3 3 0 0 1 6 0v3 M12 14v2',
		edit: 'M4 16 15 5l4 4L8 20H4z M13 7l4 4',
		refresh: 'M20 5v5h-5 M4 19v-5h5 M20 10a8 8 0 0 0-14-4 M4 14a8 8 0 0 0 14 4',
		settings: 'M9 3h6l1 3 3 1 2 5-2 5-3 1-1 3H9l-1-3-3-1-2-5 2-5 3-1z M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6',
		trash: 'M4 7h16 M9 7V4h6v3 M6 7l1 13h10l1-13 M10 10v7 M14 10v7',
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
