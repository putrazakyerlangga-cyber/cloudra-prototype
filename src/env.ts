import { defineEnvVars } from '@sveltejs/kit/env';

const optional = { schema: (value: string | undefined) => value };

export const variables = defineEnvVars({
	AUTH_DB_PATH: optional,
	TURSO_DATABASE_URL: optional,
	TURSO_AUTH_TOKEN: optional,
	AUTH_ORIGIN: optional,
	AUTH_EMAIL_FROM: optional,
	RESEND_API_KEY: optional
});
