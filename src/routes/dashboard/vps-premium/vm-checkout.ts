import { voucherDiscount, type VmCheckoutOptions } from '../vm-checkout';
import { billingCycles, billingTerms, monthlyPrices, operatingSystems, packages, vpsPremium } from './instances';

export function quoteVm(plan: keyof typeof monthlyPrices, cycle: keyof typeof billingTerms, voucher = '') {
	const { months, discount: rate } = billingTerms[cycle];
	const fullPrice = monthlyPrices[plan] * months;
	const price = Math.round(fullPrice * (100 - rate) / 100);
	const tax = 26_000;
	const discount = voucherDiscount(voucher);
	return { price, fullPrice, tax, discount, total: price + tax - discount };
}

export const premiumCheckout = {
	title: 'Create Virtual Machine',
	note: vpsPremium.note,
	art: vpsPremium.art,
	imageGroups: ['Ubuntu', 'Debian', 'Alpine'].map((name) => ({
		name, versions: operatingSystems.filter((os) => os.startsWith(name))
	})),
	initialImage: 'Ubuntu 22.04 LTS',
	plans: packages.map((name) => ({ name, price: monthlyPrices[name], specs: vpsPremium.packageDetails[name].slice(0, 3) })),
	terms: billingCycles.map((name) => ({ name, months: billingTerms[name].months })),
	quote: quoteVm
} satisfies VmCheckoutOptions<(typeof packages)[number], (typeof billingCycles)[number]>;
