<script lang="ts">
	import { navigating } from '$app/state';
	import { QueryClient, QueryClientProvider } from '@tanstack/svelte-query';
	import { onMount } from 'svelte';
	import { setDashboardLoading } from '#lib/components/templates/DashboardShell.svelte';
	import type { LayoutProps } from './$types';
	import { createCreditAccount, setCreditAccount } from './credit-account';

	let { children, data }: LayoutProps = $props();
	const queryClient = new QueryClient();
	const skeletonMinMs = 500;
	let skeletonVisible = $state(false);
	let skeletonShownAt = -Infinity;
	const navigatingDashboard = $derived.by(() => {
		const { from, to, willUnload } = navigating;
		const route = to?.route.id;
		return Boolean(to && !willUnload && (route === '/dashboard' || route?.startsWith('/dashboard/')) &&
			(from?.url.pathname !== to.url.pathname || from?.url.search !== to.url.search));
	});
	setDashboardLoading(() => navigatingDashboard || skeletonVisible);

	$effect(() => {
		if (navigatingDashboard) {
			skeletonShownAt = performance.now();
			skeletonVisible = true;
			return;
		}
		const remaining = skeletonMinMs - (performance.now() - skeletonShownAt);
		if (remaining <= 0) {
			skeletonVisible = false;
			return;
		}
		const timer = setTimeout(() => { skeletonVisible = false; }, remaining);
		return () => clearTimeout(timer);
	});

	const creditAccount = setCreditAccount(createCreditAccount());
	onMount(() => creditAccount.restore(data.account.id));
</script>

<QueryClientProvider client={queryClient}>
	{@render children()}
</QueryClientProvider>
