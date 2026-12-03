import { redirect } from '@sveltejs/kit';
import { vpsPremium } from '../vps-premium/instances';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ parent, url }) => {
	await parent();
	redirect(308, `${vpsPremium.path}${url.search}`);
};
