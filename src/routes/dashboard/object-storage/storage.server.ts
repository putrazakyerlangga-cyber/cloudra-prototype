import { randomBytes, randomUUID } from 'node:crypto';
import { db, transaction } from '#lib/server/database.js';
import {
	activeSince, accessKeyLimit, billingCycles, bucketAccess, bucketLimit, bucketNamePattern,
	capacityFloor, maximumCapacity, permissions, totalUsage, type ObjectStorage
} from './storage';

const example: ObjectStorage = {
	capacity: 100,
	cycle: 'Yearly',
	billingStartedAt: activeSince,
	updatedAt: activeSince,
	buckets: [{
		name: 'tes-bucket', access: 'Private', createdAt: activeSince,
		objects: [{ name: 'assets/banner.png', bytes: 420_000 }, { name: 'readme.pdf', bytes: 160_000 }]
	}],
	keys: [{
		id: 'sample-key', name: 'test', publicId: 'DEMO-EXAMPLE-01',
		permission: 'Full access', bucket: null, createdAt: activeSince
	}]
};

export function getObjectStorage(accountId: number): ObjectStorage {
	const saved = db().prepare('SELECT state FROM object_storage_demo WHERE account_id = ?')
		.get(accountId) as { state: string } | undefined;
	return saved ? JSON.parse(saved.state) : structuredClone(example);
}

function field(fields: FormData, name: string) {
	const value = fields.get(name);
	return typeof value === 'string' ? value : '';
}

type Change = { notice: string; error?: never } | { error: string; notice?: never };

function changeStorage(storage: ObjectStorage, fields: FormData, now: number): Change {
	const intent = field(fields, 'intent');

	switch (intent) {
		case 'createBucket': {
			const name = field(fields, 'name').trim();
			if (!bucketNamePattern.test(name)) {
				return { error: 'Use 3–63 lowercase letters, digits, or hyphens. Start and end with a letter or digit.' };
			}
			if (storage.buckets.some((bucket) => bucket.name === name)) return { error: 'This bucket name is already in use.' };
			if (storage.buckets.length >= bucketLimit) return { error: 'Your account has reached its bucket limit.' };
			storage.buckets.push({ name, access: 'Private', createdAt: now, objects: [] });
			return { notice: 'Bucket created.' };
		}

		case 'editBucket':
		case 'deleteBucket': {
			const name = field(fields, 'bucket');
			const index = storage.buckets.findIndex((bucket) => bucket.name === name);
			if (index < 0) return { error: 'This bucket is no longer available.' };
			if (intent === 'deleteBucket') {
				if (storage.keys.some((key) => key.bucket === name)) return { error: 'Remove or update the access keys scoped to this bucket first.' };
				storage.buckets.splice(index, 1);
				return { notice: 'Bucket deleted.' };
			}
			const access = bucketAccess.find((choice) => choice === field(fields, 'access'));
			if (!access) return { error: 'Choose a bucket access level.' };
			storage.buckets[index].access = access;
			return { notice: 'Bucket settings saved.' };
		}

		case 'createKey':
		case 'editKey': {
			const id = field(fields, 'keyId');
			const key = intent === 'editKey' ? storage.keys.find((entry) => entry.id === id) : undefined;
			if (intent === 'editKey' && !key) return { error: 'This access key is no longer available.' };
			const name = field(fields, 'name').trim();
			if (!name || name.length > 60 || /[\x00-\x1f\x7f]/.test(name)) return { error: 'Enter an access key name of up to 60 characters.' };
			const permission = permissions.find((choice) => choice === field(fields, 'permission'));
			const bucket = field(fields, 'scope') || null;
			if (!permission || (bucket && !storage.buckets.some((entry) => entry.name === bucket))) {
				return { error: 'Choose a valid permission and bucket scope.' };
			}
			if (storage.keys.some((entry) => entry.name === name && entry.id !== key?.id)) return { error: 'This access key name is already in use.' };
			if (key) {
				Object.assign(key, { name, permission, bucket });
				return { notice: 'Access key settings saved.' };
			}
			if (storage.keys.length >= accessKeyLimit) return { error: 'Your account has reached its access key limit.' };
			storage.keys.push({ id: randomUUID(), name, permission, bucket, publicId: demoKeyId(), createdAt: now });
			return { notice: 'Demo access key created.' };
		}

		case 'rotateKey':
		case 'deleteKey': {
			const index = storage.keys.findIndex((key) => key.id === field(fields, 'keyId'));
			if (index < 0) return { error: 'This access key is no longer available.' };
			if (intent === 'deleteKey') {
				storage.keys.splice(index, 1);
				return { notice: 'Access key deleted.' };
			}
			storage.keys[index].publicId = demoKeyId();
			return { notice: 'Demo access key rotated.' };
		}

		case 'changeCapacity': {
			const capacity = Number(field(fields, 'capacity'));
			const minimum = capacityFloor(totalUsage(storage.buckets).bytes);
			if (!Number.isInteger(capacity) || capacity < minimum || capacity > maximumCapacity) {
				return { error: `Enter a capacity from ${minimum} to ${maximumCapacity} GB.` };
			}
			storage.capacity = capacity;
			return { notice: 'Storage capacity updated.' };
		}

		case 'changeCycle': {
			const cycle = billingCycles.find((choice) => choice === field(fields, 'cycle'));
			if (!cycle) return { error: 'Choose a billing cycle.' };
			if (cycle !== storage.cycle) {
				storage.cycle = cycle;
				storage.billingStartedAt = now;
			}
			return { notice: 'Billing cycle updated.' };
		}

		default:
			return { error: 'This storage action is unavailable.' };
	}
}

function demoKeyId() {
	return `DEMO-${randomBytes(8).toString('hex').toUpperCase()}`;
}

export function saveObjectStorage(accountId: number, fields: FormData) {
	return transaction(() => {
		const storage = getObjectStorage(accountId);
		const now = Date.now();
		const result = changeStorage(storage, fields, now);
		if (result.error !== undefined) return result;

		storage.updatedAt = now;
		db().prepare(`
			INSERT INTO object_storage_demo (account_id, state) VALUES (?, ?)
			ON CONFLICT(account_id) DO UPDATE SET state = excluded.state
		`).run(accountId, JSON.stringify(storage));
		return result;
	});
}
