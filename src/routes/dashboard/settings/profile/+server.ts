import { json } from '@sveltejs/kit';
import regionData from '#lib/indonesia-regions.json';
import { getSession } from '#lib/server/auth.js';
import { db } from '#lib/server/database.js';
import type { RegionGroups } from '#lib/setup-profile.js';
import type { RequestHandler } from './$types';

const regions: RegionGroups = regionData;
const headers = { 'cache-control': 'no-store' };

export const GET: RequestHandler = ({ cookies }) => {
	const session = getSession(cookies);
	if (session?.kind !== 'login' || !session.name) return json(null, { status: 401, headers });
	const profile = db().prepare(`
		SELECT tax_number AS taxNumber, phone, province, city, district, address
		FROM account_profiles WHERE account_id = ?
	`).get(session.id) as { taxNumber: string; phone: string; province: string; city: string; district: string; address: string } | undefined;
	if (!profile) return json(null, { headers });

	const name = (parent: string, key: string) => regions[parent]?.find(([code]) => code === key)?.[1];
	const address = [profile.address, name(profile.city, profile.district), name(profile.province, profile.city),
		name('', profile.province)].filter(Boolean);
	if (address.length) address.push('Indonesia');
	return json({ taxNumber: profile.taxNumber, phone: profile.phone, address: address.join(', ') }, { headers });
};
