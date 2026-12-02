const steps = [
	'login', 'register', 'check-email', 'verify-email', 'account-verified',
	'setup-password', 'setup-profile', 'welcome', 'forgot-password', 'reset-password'
] as const;

export const params = defineParams({
	auth: (value) => steps.find((step) => step === value)
});
import { defineParams } from '@sveltejs/kit/params';

