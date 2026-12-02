import { isValidTopUp } from '#lib/credit-amount.js';
import { createContext } from 'svelte';
import { derived, writable } from 'svelte/store';
import { creditBalance, creditHistory } from './dashboard-data';

type TopUp = { amount: number; timestamp: number };

const dateFormatter = new Intl.DateTimeFormat('en-GB', {
	day: 'numeric',
	month: 'short',
	year: 'numeric',
	timeZone: 'Asia/Jakarta'
});

function isSavedTopUp(entry: unknown): entry is TopUp {
	if (!entry || typeof entry !== 'object') return false;
	const { amount, timestamp } = entry as Partial<TopUp>;
	return isValidTopUp(amount) && typeof timestamp === 'number' && Number.isFinite(new Date(timestamp).getTime());
}

export function createCreditAccount() {
	const topUps = writable<TopUp[]>([]);
	let storage: Storage | undefined;
	let storageKey: string;

	const state = derived(topUps, (purchases) => {
		const purchasesHistory = purchases.map(({ amount, timestamp }, index) => {
			const date = new Date(timestamp);
			return {
				date: dateFormatter.format(date),
				isoDate: date.toISOString(),
				activity: 'Demo credit purchase',
				reference: `DEMO-${timestamp}-${index + 1}`,
				amount
			};
		}).reverse();

		return {
			balance: purchases.reduce((balance, purchase) => balance + purchase.amount, creditBalance),
			history: [...purchasesHistory, ...creditHistory],
			lastTopUp: purchasesHistory[0]?.date ?? creditHistory[0].date
		};
	});

	function restore(accountId: number) {
		storageKey = `cloudra-demo-top-ups:${accountId}`;
		try {
			storage = window.sessionStorage;
			const saved: unknown = JSON.parse(storage.getItem(storageKey) ?? '[]');
			if (Array.isArray(saved)) topUps.set(saved.filter(isSavedTopUp));
		} catch {
			// The demo can run without browser storage.
		}
	}

	function buy(amount: number) {
		if (!isValidTopUp(amount)) return;
		topUps.update((purchases) => {
			const updated = [...purchases, { amount, timestamp: Date.now() }];
			try {
				storage?.setItem(storageKey, JSON.stringify(updated));
			} catch {
				// Keep the current balance available when storage is blocked or full.
			}
			return updated;
		});
	}

	return { state, restore, buy };
}

export const [getCreditAccount, setCreditAccount] = createContext<ReturnType<typeof createCreditAccount>>();
