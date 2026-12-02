export const storagePath = '/dashboard/object-storage';
export const endpoint = 'https://s3.cloudra.work';
export const region = 'default';
export const storageTabs = [
	{ id: 'buckets', label: 'Buckets' },
	{ id: 'access-keys', label: 'Access Keys' },
	{ id: 'connect', label: 'Connect' },
	{ id: 'capacity', label: 'Capacity' }
] as const;

export const bucketLimit = 10;
export const accessKeyLimit = 10;
export const minimumCapacity = 10;
export const maximumCapacity = 410;
export const billingCycles = ['Monthly', 'Yearly'] as const;
export const bucketAccess = ['Private', 'Public'] as const;
export const permissions = ['Full access', 'Read only'] as const;
export const bucketNamePattern = /^[a-z0-9][a-z0-9\-]{1,61}[a-z0-9]$/;
const gb = 1_000_000_000;

export type StorageTab = (typeof storageTabs)[number]['id'];
export type BucketAccess = (typeof bucketAccess)[number];
export type Permission = (typeof permissions)[number];
export type BillingCycle = (typeof billingCycles)[number];
export type DemoObject = { name: string; bytes: number };
export type Bucket = { name: string; access: BucketAccess; createdAt: number; objects: DemoObject[] };
export type AccessKey = {
	id: string;
	name: string;
	publicId: string;
	permission: Permission;
	bucket: string | null;
	createdAt: number;
};
export type ObjectStorage = {
	capacity: number;
	cycle: BillingCycle;
	billingStartedAt: number;
	updatedAt: number;
	buckets: Bucket[];
	keys: AccessKey[];
};
export type StorageDialogRequest =
	| { intent: 'createBucket' | 'createKey' | 'changeCycle' }
	| { intent: 'browseBucket' | 'editBucket' | 'deleteBucket'; bucket: Bucket }
	| { intent: 'editKey' | 'rotateKey' | 'deleteKey'; key: AccessKey };

export function storageTab(url: URL): StorageTab {
	return storageTabs.find(({ id }) => id === url.searchParams.get('tab'))?.id ?? 'buckets';
}

export function storageHref(tab: StorageTab) {
	return tab === 'buckets' ? storagePath : `${storagePath}?tab=${tab}`;
}

export function bucketUrl(name: string) {
	return `${endpoint}/${name}`;
}

export function bucketBytes(bucket: Bucket) {
	return bucket.objects.reduce((total, object) => total + object.bytes, 0);
}

export function totalUsage(buckets: Bucket[]) {
	const bytes = buckets.reduce((total, bucket) => total + bucketBytes(bucket), 0);
	const count = buckets.reduce((total, bucket) => total + bucket.objects.length, 0);
	return { bytes, count };
}

export function capacityFloor(bytes: number) {
	return Math.max(minimumCapacity, Math.ceil(bytes / gb));
}

export function usagePercent(bytes: number, capacity: number) {
	return Math.min(100, (bytes / (capacity * gb)) * 100);
}

export function formatStorageSize(bytes: number) {
	if (bytes < 1_000) return `${bytes} B`;
	if (bytes < 1_000_000) return `${+(bytes / 1_000).toFixed(2)} KB`;
	if (bytes < gb) return `${+(bytes / 1_000_000).toFixed(2)} MB`;
	return `${+(bytes / gb).toFixed(2)} GB`;
}

const dateFormat = new Intl.DateTimeFormat('en-GB', {
	day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Jakarta'
});
const timeFormat = new Intl.DateTimeFormat('en-GB', {
	hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: 'Asia/Jakarta'
});

export const activeSince = Date.parse('2026-11-30T16:56:00+07:00');
export const formatStorageDate = (value: number) => dateFormat.format(value);
export const formatStorageUpdate = (value: number) => `${dateFormat.format(value)}, ${timeFormat.format(value)}`;

export function nextInvoice(startedAt: number, cycle: BillingCycle) {
	const jakartaOffset = 7 * 60 * 60 * 1000;
	const date = new Date(startedAt + jakartaOffset);
	const month = date.getUTCMonth() + (cycle === 'Yearly' ? 12 : 1);
	const year = date.getUTCFullYear();
	const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
	return Date.UTC(year, month, Math.min(date.getUTCDate(), lastDay)) - jakartaOffset;
}

export function storagePrice(capacity: number, cycle: BillingCycle) {
	return capacity * (cycle === 'Yearly' ? 2_800 : 250);
}
