import type { IconName } from '#lib/components/atoms/Icon.svelte';

export const applicationImages = ['WordPress on Ubuntu 24.04 LTS', 'Docker on Ubuntu 24.04 LTS'] as const;

export const paymentGroups = [
	{ label: 'Billing & Credit', methods: ['Cloudra Credit'] },
	{ label: 'E-Wallet', methods: ['GoPay', 'DANA', 'OVO'] },
	{ label: 'Card', methods: ['Credit or debit card'] },
	{ label: 'Virtual Account', methods: ['BCA', 'Bank Mandiri'] },
	{ label: 'QR Code', methods: ['QRIS'] },
	{ label: 'Over The Counter', methods: ['Indomaret', 'Alfamart'] }
] as const;

export const sshKeyNamePattern = /^[a-z\d][a-z\d_.-]{0,63}$/i;
export const sshKeyHelp = 'Use an OpenSSH Ed25519 or RSA public key.';
export type SshKeyOption = { id: string; name: string };
export type StoredSshKey = SshKeyOption & { publicKey: string; createdAt: number | null };

export type VmQuote = { price: number; fullPrice: number; tax: number; discount: number; total: number };

export type VmCheckoutOptions<Plan extends string, Cycle extends string> = {
	title: string;
	note: string;
	art: string;
	imageGroups: readonly { name: string; versions: readonly string[]; versionPrefix?: string; icon?: IconName }[];
	applicationImages?: readonly string[];
	initialImage: string;
	plans: readonly {
		name: Plan;
		price: number;
		specs: readonly { label: string; value: string; icon: IconName }[];
		tag?: string;
		note?: string;
	}[];
	terms: readonly { name: Cycle; months: number }[];
	defaultCycle?: Cycle;
	username?: string;
	usernameHelp?: string;
	passwordLabel?: string;
	showMonthlyRate?: boolean;
	quote: (plan: Plan, cycle: Cycle, voucher?: string) => VmQuote;
};

export function voucherDiscount(voucher: string) {
	return voucher.trim().toUpperCase() === 'NEWCLOUDRA' ? 50_000 : 0;
}
