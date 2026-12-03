import { AUTH_DB_PATH, TURSO_AUTH_TOKEN, TURSO_DATABASE_URL } from '$app/env/private';
import Libsql from 'libsql';
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname } from 'node:path';
import { DatabaseSync, type SQLInputValue, type SQLOutputValue } from 'node:sqlite';

type Row = Record<string, SQLOutputValue>;
type Database = {
	close(): void;
	exec(sql: string): void;
	prepare(sql: string): {
		get(...parameters: SQLInputValue[]): Row | undefined;
		all(...parameters: SQLInputValue[]): Row[];
		run(...parameters: SQLInputValue[]): { changes: number | bigint };
	};
};

const require = createRequire(import.meta.url);
let database: Database | undefined;

export class AccountDatabaseUnavailable extends Error {
	constructor(cause: unknown) {
		super('Could not open the account database.', { cause });
	}
}

export function db() {
	if (database) return database;
	const path = AUTH_DB_PATH || '.cloudra-data/auth.sqlite';
	let connection: Database | undefined;
	try {
		if (TURSO_DATABASE_URL || TURSO_AUTH_TOKEN || process.env.VERCEL) {
			if (!TURSO_DATABASE_URL || !TURSO_AUTH_TOKEN) {
				throw new Error('Set TURSO_DATABASE_URL and TURSO_AUTH_TOKEN to connect the persistent account database.');
			}
			const endpoint = new URL(TURSO_DATABASE_URL);
			const localHttp = endpoint.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(endpoint.hostname);
			if (!['libsql:', 'https:'].includes(endpoint.protocol) && !localHttp) {
				throw new Error('The account database URL must use libsql:// or HTTPS.');
			}
			// Vercel's file tracer needs a literal path for libsql's dynamically loaded binding.
			if (process.env.VERCEL && process.platform === 'linux' && process.arch === 'x64') {
				require.resolve('@libsql/linux-x64-gnu');
			}
			connection = connectRemote(endpoint.href, TURSO_AUTH_TOKEN);
		} else {
			if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
			connection = new DatabaseSync(path);
			connection.exec('PRAGMA busy_timeout = 5000; PRAGMA journal_mode = WAL;');
		}
		initialize(connection);
		return (database = connection);
	} catch (error) {
		connection?.close();
		throw new AccountDatabaseUnavailable(error);
	}
}

function connectRemote(url: string, authToken: string): Database {
	const options = { authToken };
	const connection = new Libsql(url, options as ConstructorParameters<typeof Libsql>[1]);
	return {
		close: () => { connection.close(); },
		exec: (sql) => { connection.exec(sql); },
		prepare(sql) {
			const statement = connection.prepare(sql);
			return {
				get: (...parameters) => {
					const row = statement.get(...parameters) as Row | undefined;
					return row && withoutDriverMetadata(row);
				},
				all: (...parameters) => (statement.all(...parameters) as Row[]).map(withoutDriverMetadata),
				run: (...parameters) => statement.run(...parameters)
			};
		}
	};
}

function withoutDriverMetadata({ _metadata, ...row }: Row) {
	return row;
}

function initialize(connection: Database) {
	connection.exec(`
		PRAGMA foreign_keys = ON;
		CREATE TABLE IF NOT EXISTS accounts (
			id INTEGER PRIMARY KEY, email TEXT UNIQUE NOT NULL, name TEXT, password_hash TEXT
		);
		CREATE TABLE IF NOT EXISTS account_profiles (
			account_id INTEGER PRIMARY KEY REFERENCES accounts(id),
			first_name TEXT NOT NULL,
			last_name TEXT NOT NULL,
			tax_number TEXT NOT NULL,
			phone TEXT NOT NULL,
			province TEXT NOT NULL,
			city TEXT NOT NULL,
			district TEXT NOT NULL,
			address TEXT NOT NULL
		);
		CREATE TABLE IF NOT EXISTS sessions (
			token_hash TEXT PRIMARY KEY, account_id INTEGER NOT NULL REFERENCES accounts(id),
			kind TEXT NOT NULL, expires_at INTEGER NOT NULL
		);
		CREATE INDEX IF NOT EXISTS sessions_account ON sessions(account_id, kind);
		CREATE TABLE IF NOT EXISTS session_devices (
			token_hash TEXT PRIMARY KEY REFERENCES sessions(token_hash) ON DELETE CASCADE,
			user_agent TEXT NOT NULL,
			last_active INTEGER NOT NULL
		);
		CREATE TABLE IF NOT EXISTS email_links (
			token_hash TEXT PRIMARY KEY, email TEXT NOT NULL, purpose TEXT NOT NULL,
			created_at INTEGER NOT NULL, expires_at INTEGER NOT NULL
		);
		CREATE INDEX IF NOT EXISTS email_links_recipient ON email_links(email, purpose, created_at);
		CREATE TABLE IF NOT EXISTS auth_limits (
			bucket TEXT PRIMARY KEY, attempts INTEGER NOT NULL, expires_at INTEGER NOT NULL
		);
		CREATE TABLE IF NOT EXISTS app_server_orders (
			account_id INTEGER NOT NULL REFERENCES accounts(id),
			order_id TEXT NOT NULL,
			package TEXT NOT NULL,
			billing_cycle TEXT NOT NULL,
			created_at INTEGER NOT NULL,
			PRIMARY KEY (account_id, order_id)
		);
		CREATE TABLE IF NOT EXISTS managed_app_orders (
			account_id INTEGER NOT NULL REFERENCES accounts(id),
			order_id TEXT NOT NULL,
			name TEXT NOT NULL,
			app TEXT NOT NULL,
			admin_username TEXT NOT NULL,
			package TEXT NOT NULL,
			billing_cycle TEXT NOT NULL,
			created_at INTEGER NOT NULL,
			PRIMARY KEY (account_id, order_id),
			UNIQUE (account_id, name)
		);
		CREATE TABLE IF NOT EXISTS bare_metal_orders (
			account_id INTEGER NOT NULL REFERENCES accounts(id),
			order_id TEXT NOT NULL,
			name TEXT NOT NULL,
			os TEXT NOT NULL,
			package TEXT NOT NULL,
			billing_cycle TEXT NOT NULL,
			created_at INTEGER NOT NULL,
			PRIMARY KEY (account_id, order_id),
			UNIQUE (account_id, name)
		);
		CREATE TABLE IF NOT EXISTS managed_database_orders (
			account_id INTEGER NOT NULL REFERENCES accounts(id),
			order_id TEXT NOT NULL,
			name TEXT NOT NULL,
			version TEXT NOT NULL,
			package TEXT NOT NULL,
			billing_cycle TEXT NOT NULL,
			created_at INTEGER NOT NULL,
			PRIMARY KEY (account_id, order_id),
			UNIQUE (account_id, name)
		);
		CREATE TABLE IF NOT EXISTS virtual_machine_orders (
			account_id INTEGER NOT NULL REFERENCES accounts(id),
			order_id TEXT NOT NULL,
			name TEXT NOT NULL,
			os TEXT NOT NULL,
			package TEXT NOT NULL,
			billing_cycle TEXT NOT NULL,
			created_at INTEGER NOT NULL,
			PRIMARY KEY (account_id, order_id),
			UNIQUE (account_id, name)
		);
		CREATE TABLE IF NOT EXISTS virtual_machine_details (
			account_id INTEGER NOT NULL REFERENCES accounts(id),
			instance_key TEXT NOT NULL,
			state TEXT NOT NULL,
			PRIMARY KEY (account_id, instance_key)
		);
		CREATE TABLE IF NOT EXISTS vps_nat_orders (
			account_id INTEGER NOT NULL REFERENCES accounts(id),
			order_id TEXT NOT NULL,
			name TEXT NOT NULL,
			os TEXT NOT NULL,
			package TEXT NOT NULL,
			billing_cycle TEXT NOT NULL,
			created_at INTEGER NOT NULL,
			PRIMARY KEY (account_id, order_id),
			UNIQUE (account_id, name)
		);
		CREATE TABLE IF NOT EXISTS vps_windows_orders (
			account_id INTEGER NOT NULL REFERENCES accounts(id),
			order_id TEXT NOT NULL,
			name TEXT NOT NULL,
			os TEXT NOT NULL,
			package TEXT NOT NULL,
			billing_cycle TEXT NOT NULL,
			created_at INTEGER NOT NULL,
			PRIMARY KEY (account_id, order_id),
			UNIQUE (account_id, name)
		);
		CREATE TABLE IF NOT EXISTS virtual_machine_ssh_keys (
			account_id INTEGER NOT NULL REFERENCES accounts(id),
			id TEXT NOT NULL,
			name TEXT NOT NULL COLLATE NOCASE,
			public_key TEXT NOT NULL,
			created_at INTEGER,
			PRIMARY KEY (account_id, id),
			UNIQUE (account_id, name)
		);
		CREATE TABLE IF NOT EXISTS virtual_machine_checkouts (
			account_id INTEGER NOT NULL,
			order_id TEXT NOT NULL,
			ssh_key_id TEXT,
			payment_method TEXT NOT NULL,
			total INTEGER NOT NULL,
			voucher_discount INTEGER NOT NULL,
			PRIMARY KEY (account_id, order_id),
			FOREIGN KEY (account_id, order_id) REFERENCES virtual_machine_orders(account_id, order_id),
			FOREIGN KEY (account_id, ssh_key_id) REFERENCES virtual_machine_ssh_keys(account_id, id)
		);
		CREATE TABLE IF NOT EXISTS vps_nat_checkouts (
			account_id INTEGER NOT NULL,
			order_id TEXT NOT NULL,
			ssh_key_id TEXT,
			payment_method TEXT NOT NULL,
			total INTEGER NOT NULL,
			voucher_discount INTEGER NOT NULL,
			PRIMARY KEY (account_id, order_id),
			FOREIGN KEY (account_id, order_id) REFERENCES vps_nat_orders(account_id, order_id),
			FOREIGN KEY (account_id, ssh_key_id) REFERENCES virtual_machine_ssh_keys(account_id, id)
		);
		CREATE TABLE IF NOT EXISTS vps_windows_checkouts (
			account_id INTEGER NOT NULL,
			order_id TEXT NOT NULL,
			ssh_key_id TEXT,
			payment_method TEXT NOT NULL,
			total INTEGER NOT NULL,
			voucher_discount INTEGER NOT NULL,
			PRIMARY KEY (account_id, order_id),
			FOREIGN KEY (account_id, order_id) REFERENCES vps_windows_orders(account_id, order_id),
			FOREIGN KEY (account_id, ssh_key_id) REFERENCES virtual_machine_ssh_keys(account_id, id)
		);
		CREATE TABLE IF NOT EXISTS object_storage_demo (
			account_id INTEGER PRIMARY KEY REFERENCES accounts(id),
			state TEXT NOT NULL
		);
		CREATE TABLE IF NOT EXISTS mcp_demo_tokens (
			account_id INTEGER NOT NULL REFERENCES accounts(id),
			id TEXT NOT NULL,
			name TEXT NOT NULL,
			permissions TEXT NOT NULL,
			preview_id TEXT NOT NULL,
			created_at INTEGER NOT NULL,
			PRIMARY KEY (account_id, id)
		);
	`);
	const hasSshKeyDate = connection.prepare("SELECT 1 FROM pragma_table_info('virtual_machine_ssh_keys') WHERE name = 'created_at'");
	if (!hasSshKeyDate.get()) {
		connection.exec('BEGIN IMMEDIATE');
		try {
			if (!hasSshKeyDate.get()) connection.exec('ALTER TABLE virtual_machine_ssh_keys ADD COLUMN created_at INTEGER');
			connection.exec('COMMIT');
		} catch (error) {
			connection.exec('ROLLBACK');
			throw error;
		}
	}
}

export function transaction<T>(work: () => T) {
	const connection = db();
	connection.exec('BEGIN IMMEDIATE');
	try {
		const result = work();
		connection.exec('COMMIT');
		return result;
	} catch (error) {
		connection.exec('ROLLBACK');
		throw error;
	}
}
