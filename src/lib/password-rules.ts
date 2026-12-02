export const passwordRules = [
	{ label: '12+ characters', matches: (value: string) => value.length >= 12 },
	{ label: 'Contains a lowercase letter', matches: (value: string) => /[a-z]/.test(value) },
	{ label: 'No spaces', matches: (value: string) => !/\s/u.test(value) },
	{ label: 'Contains a symbol', matches: (value: string) => /[^a-z\d\s]/i.test(value) },
	{ label: 'Contains an uppercase letter', matches: (value: string) => /[A-Z]/.test(value) },
	{ label: 'Contains a number', matches: (value: string) => /\d/.test(value) },
	{ label: 'Starts with a letter', matches: (value: string) => /^[a-z]/i.test(value) }
];

export const maxPasswordLength = 128;

export function isValidPassword(value: string) {
	return value.length <= maxPasswordLength && passwordRules.every((rule) => rule.matches(value));
}
