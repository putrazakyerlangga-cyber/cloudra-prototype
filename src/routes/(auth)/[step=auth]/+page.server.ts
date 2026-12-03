import { fail, redirect } from '@sveltejs/kit';
import { isValidPassword, maxPasswordLength } from '#lib/password-rules.js';
import { profileLimits, type RegionGroups, type SetupProfile } from '#lib/setup-profile.js';
import {
	allowAttempt, canPreviewEmail, clearSession, consumeEmailLink, findAccount, findEmailLink,
	getSession, hashPassword, normalizeEmail, passwordMatches, savePassword, saveProfile,
	sendAuthEmail, startSession, type EmailPurpose
} from '#lib/server/auth.js';
import { AccountDatabaseUnavailable } from '#lib/server/database.js';
import type { Actions, PageServerLoad, RequestEvent } from './$types';
import regionData from '#lib/indonesia-regions.json';

const regions: RegionGroups = regionData;

const requestCookie = 'cloudra_email_request';
const previewCookie = 'cloudra_email_preview';
const emailCookieOptions = { path: '/check-email', maxAge: 1800, sameSite: 'lax', httpOnly: true } as const;
const linkError = 'This link is invalid or has expired. Request a new email to continue.';
const accountError = 'The account service is temporarily unavailable. Please try again later.';

function emailRequest(cookie?: string): { email: string; purpose: EmailPurpose } | undefined {
	const [purpose, address] = (cookie ?? '').split(':', 2);
	const email = normalizeEmail(address ?? '');
	return email && (purpose === 'reset' || purpose === 'verify') ? { email, purpose } : undefined;
}

export const load: PageServerLoad = ({ params, cookies, url, getClientAddress, setHeaders }) => {
	setHeaders({ 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' });
	const { step } = params;
	const publicForm = step === 'login' || step === 'register' || step === 'forgot-password';
	let session: ReturnType<typeof getSession>;
	try {
		session = getSession(cookies);
	} catch (error) {
		if (!publicForm || !(error instanceof AccountDatabaseUnavailable)) throw error;
	}
	const requested = emailRequest(cookies.get(requestCookie));
	const token = url.searchParams.get('token') ?? '';
	const verifying = step === 'verify-email';
	const followingLink = verifying || (step === 'reset-password' && url.searchParams.has('token'));
	const purpose = verifying ? 'verify' : 'reset';
	const editingPassword = step === 'setup-password' && url.searchParams.get('edit') === '1';

	if (step === 'check-email' && !requested) redirect(303, '/register');
	if (step === 'welcome' && (session?.kind !== 'login' || !session.name)) redirect(303, '/login');
	if (step === 'account-verified' || step === 'setup-password' || step === 'setup-profile') {
		if (session?.kind === 'login') redirect(303, '/dashboard');
		if (session?.kind === 'setup' && session.name) redirect(303, '/login');
		if (session?.kind !== 'setup') redirect(303, '/register');
		if (step === 'setup-password' && session.password_hash && !editingPassword) redirect(303, '/setup-profile');
		if (step === 'setup-profile' && !session.password_hash) redirect(303, '/setup-password');
	}
	if (step === 'reset-password' && !followingLink && session?.kind !== 'reset') {
		redirect(303, '/forgot-password');
	}
	if (publicForm) {
		if (session?.kind === 'login') redirect(303, '/dashboard');
		if (session?.kind === 'setup' && !session.name) redirect(303, session.password_hash ? '/setup-profile' : '/setup-password');
	}

	const preview = step === 'check-email' && canPreviewEmail(url, getClientAddress()) ? cookies.get(previewCookie) : undefined;
	const previewPath = requested?.purpose === 'reset' ? '/reset-password' : '/verify-email';
	return {
		step,
		regions: step === 'setup-profile' ? regions : undefined,
		email: step === 'check-email' ? requested?.email : undefined,
		emailPurpose: requested?.purpose,
		previewLink: preview ? `${previewPath}?token=${encodeURIComponent(preview)}` : undefined,
		followingLink,
		linkToken: followingLink && findEmailLink(token, purpose) ? token : undefined,
		linkError,
		passwordChanged: step === 'login' && url.searchParams.get('reset') === '1'
	};
};

async function submitAuth({ params, request, cookies, url, getClientAddress }: RequestEvent, fields: FormData) {
	const { step } = params;
	const field = (name: string) => {
		const value = fields.get(name);
		return typeof value === 'string' ? value : '';
	};
	const address = getClientAddress();

	if (step === 'register' || step === 'forgot-password' || step === 'check-email') {
		const requested = emailRequest(cookies.get(requestCookie));
		if (step === 'check-email' && !requested) redirect(303, '/register');
		const accountReset = step === 'forgot-password' && field('intent') === 'accountReset';
		const session = accountReset ? getSession(cookies) : undefined;
		if (accountReset && session?.kind !== 'login') redirect(303, '/login');

		const email = session?.email ?? (step === 'check-email' ? requested!.email : normalizeEmail(field('email')));
		const purpose = step === 'check-email' ? requested!.purpose : step === 'register' ? 'verify' : 'reset';
		if (!email) return fail(400, { message: 'Enter a valid email address.' });
		if (!allowAttempt(`email:${address}`, 20)) {
			return fail(429, { message: 'Too many requests. Please try again later.', email });
		}
		try {
			const token = await sendAuthEmail(email, purpose, url, address);
			const marker = `${purpose}:${email}`;
			if (token) cookies.set(previewCookie, token, emailCookieOptions);
			else if (cookies.get(requestCookie) !== marker) cookies.delete(previewCookie, { path: '/check-email' });
			cookies.set(requestCookie, marker, emailCookieOptions);
		} catch {
			return fail(503, { message: 'Email is temporarily unavailable. Please try again later.', email });
		}
		if (step === 'check-email') return { notice: 'If eligible, you’ll receive an email shortly. A new link can be requested once a minute.' };
		redirect(303, '/check-email');
	}

	if (step === 'login') {
		const email = normalizeEmail(field('email'));
		const password = field('password');
		const invalid = { message: 'The email or password is incorrect.', email };
		if (!email || !password || password.length > maxPasswordLength) return fail(400, invalid);
		if (!allowAttempt(`login:${address}`, 40) || !allowAttempt(`login:${address}:${email}`, 10)) {
			return fail(429, { message: 'Too many sign-in attempts. Please try again later.', email });
		}
		const account = findAccount(email);
		if (!(await passwordMatches(password, account?.password_hash)) || !account?.password_hash) {
			return fail(400, invalid);
		}
		if (!startSession(cookies, account.id, account.name ? 'login' : 'setup', account.password_hash, request.headers.get('user-agent') ?? '')) {
			return fail(400, invalid);
		}
		redirect(303, account.name ? '/dashboard' : '/setup-profile');
	}

	if (step === 'verify-email' || (step === 'reset-password' && fields.has('token'))) {
		if (!allowAttempt(`link:${address}`, 40)) {
			return fail(429, { message: 'Too many requests. Please try again later.' });
		}
		const verifying = step === 'verify-email';
		const account = consumeEmailLink(field('token'), verifying ? 'verify' : 'reset');
		if (!account) return fail(400, { message: linkError });
		startSession(cookies, account.id, verifying ? 'setup' : 'reset');
		cookies.delete(requestCookie, { path: '/check-email' });
		cookies.delete(previewCookie, { path: '/check-email' });
		redirect(303, verifying ? '/account-verified' : '/reset-password');
	}

	const session = getSession(cookies);
	if (step === 'setup-password' || step === 'reset-password') {
		const resetting = step === 'reset-password';
		if (session?.kind !== (resetting ? 'reset' : 'setup')) {
			redirect(303, resetting ? '/forgot-password' : '/register');
		}
		if (!resetting && session.name) redirect(303, '/login');
		if (!resetting && session.password_hash && url.searchParams.get('edit') !== '1') {
			redirect(303, '/setup-profile');
		}
		const password = field('password');
		if (!isValidPassword(password)) return fail(400, { message: 'Your password must meet all the requirements.' });
		if (password !== field('confirmation')) return fail(400, { message: 'Passwords do not match.' });
		if (!allowAttempt(`password:${session.id}`, 10)) {
			return fail(429, { message: 'Too many requests. Please try again later.' });
		}
		if (!savePassword(session, await hashPassword(password))) {
			return fail(409, { message: 'This setup session has changed. Refresh the page to continue.' });
		}
		if (!resetting) redirect(303, '/setup-profile');
		clearSession(cookies);
		redirect(303, '/login?reset=1');
	}

	if (step === 'setup-profile') {
		if (session?.kind !== 'setup' || session.name) redirect(303, '/login');
		if (!session.password_hash) redirect(303, '/setup-password');
		const keys = Object.keys(profileLimits) as (keyof SetupProfile)[];
		const profile = Object.fromEntries(keys.map((key) => [key, field(key).trim()])) as SetupProfile;
		const invalid = keys.some((key) => profile[key].length > profileLimits[key] ||
			(key === 'address' ? /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/ : /[\x00-\x1f\x7f]/).test(profile[key]));
		if (invalid) return fail(400, { message: 'Some profile fields are too long or contain invalid characters.' });
		if (!profile.firstName) return fail(400, { message: 'Enter your first name.', profile });
		if (profile.phone && (!/^\+?[0-9(). -]+$/.test(profile.phone) || !/\d/.test(profile.phone))) {
			return fail(400, { message: 'Enter a valid phone number.', profile });
		}
		const { province, city, district } = profile;
		if ((province && !regions[''].some(([code]) => code === province)) ||
			(city && (!province || !regions[province]?.some(([code]) => code === city))) ||
			(district && (!city || !regions[city]?.some(([code]) => code === district)))) {
			return fail(400, { message: 'Select a province, city, and district that match.', profile });
		}
		if (!saveProfile(session, profile)) {
			return fail(409, { message: 'This setup session has changed. Refresh the page to continue.', profile });
		}
		if (!startSession(cookies, session.id, 'login', session.password_hash, request.headers.get('user-agent') ?? '')) {
			redirect(303, '/login');
		}
		redirect(303, '/welcome');
	}

	return fail(405, { message: 'This form is unavailable.' });
}

export const actions = {
	default: async (event) => {
		const fields = await event.request.formData();
		try {
			return await submitAuth(event, fields);
		} catch (error) {
			if (!(error instanceof AccountDatabaseUnavailable)) throw error;
			console.error(error.message, error.cause);
			const address = fields.get('email');
			return fail(503, { message: accountError, email: typeof address === 'string' ? normalizeEmail(address) : undefined });
		}
	}
} satisfies Actions;
