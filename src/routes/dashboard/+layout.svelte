<script lang="ts">
	import { onMount } from 'svelte';
	import type { LayoutProps } from './$types';
	import { createCreditAccount, setCreditAccount } from './credit-account';

	let { children, data }: LayoutProps = $props();

	const creditAccount = setCreditAccount(createCreditAccount());
	onMount(() => creditAccount.restore(data.account.id));
</script>

{@render children()}
