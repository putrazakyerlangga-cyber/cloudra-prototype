import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createServer } from 'vite';

test('an email link unlocks setup once, and password reset revokes the old session', async (t) => {
	process.env.AUTH_DB_PATH = ':memory:';
	process.env.RESEND_API_KEY = '';
	process.env.AUTH_EMAIL_FROM = '';

	const server = await createServer({ mode: 'test', server: { host: '127.0.0.1', port: 0, watch: null } });
	t.after(() => server.close());
	await server.listen();

	const { port } = server.httpServer.address();
	const origin = `http://127.0.0.1:${port}`;

	function browser(userAgent) {
		const cookies = new Map();
		return async (path, fields) => {
			const response = await fetch(origin + path, {
				redirect: 'manual',
				headers: {
					accept: 'text/html', origin, cookie: [...cookies.values()].join('; '),
					...(userAgent && { 'user-agent': userAgent })
				},
				...(fields && { method: 'POST', body: new URLSearchParams(fields) })
			});
			for (const header of response.headers.getSetCookie()) {
				const pair = header.split(';', 1)[0];
				cookies.set(pair.split('=', 1)[0], pair);
			}
			return { status: response.status, location: response.headers.get('location'), body: await response.text() };
		};
	}

	const request = browser();
	const email = 'account@example.test';
	const password = 'CloudraPass12!';
	const replacement = 'NewCloudraPass34!';

	assert.equal((await request('/dashboard/cloudra-credit')).location, '/login');
	assert.equal((await request('/welcome')).location, '/login');
	assert.equal((await request('/dashboard/settings/profile')).status, 401);
	assert.equal((await request('/setup-password')).location, '/register');
	assert.equal((await request('/register', { email })).location, '/check-email');
	const check = await request('/check-email');
	assert.match(check.body, /Check Your Email/);
	const link = check.body.match(/href="(\/verify-email\?token=([\w-]+))"/);
	assert.ok(link);
	const [, verifyPath, token] = link;
	assert.match((await request('/check-email', {})).body, /receive an email shortly/);
	assert.match((await request(verifyPath)).body, /Verify Your Email/);
	assert.equal((await request(verifyPath, { token })).location, '/account-verified');
	assert.match((await request('/account-verified')).body, /Account Verified!/);
	assert.match((await browser()(verifyPath)).body, /invalid or has expired/);
	assert.equal((await request('/setup-profile')).location, '/setup-password');
	assert.equal((await request('/setup-password', { password: 'short', confirmation: 'short' })).status, 400);
	assert.equal((await request('/setup-password', { password, confirmation: 'different' })).status, 400);
	const initialPassword = 'InitialCloudra12!';
	assert.equal((await request('/setup-password', { password: initialPassword, confirmation: initialPassword })).location, '/setup-profile');
	const profilePage = await request('/setup-profile');
	assert.match(profilePage.body, /Complete Your Account Information/);
	assert.match(profilePage.body, /href="\/setup-password\?edit=1"/);
	assert.match((await request('/setup-password?edit=1')).body, /Set Up Your Password/);
	assert.equal((await request('/setup-password?edit=1', { password, confirmation: password })).location, '/setup-profile');
	assert.equal((await request('/welcome')).location, '/login');
	const profile = {
		firstName: 'Nadia', lastName: 'Test', taxNumber: '112288779900', phone: '081234567890',
		province: '31', city: '31.71', district: '31.71.01', address: 'Jalan Cloudra 10'
	};
	assert.equal((await request('/setup-profile', { ...profile, district: '32.73.01' })).status, 400);
	assert.equal((await request('/setup-profile', profile)).location, '/welcome');
	const welcome = await request('/welcome');
	assert.match(welcome.body, /Welcome to Cloudra/);
	assert.match(welcome.body, /href="\/dashboard"[^>]*>Go To Dashboard/);
	assert.equal((await request('/setup-password?edit=1')).location, '/dashboard');
	assert.match((await request('/dashboard')).body, /Welcome back, Nadia/);
	const saved = JSON.parse((await request('/dashboard/settings/profile')).body);
	assert.deepEqual(saved, {
		taxNumber: profile.taxNumber, phone: profile.phone,
		address: 'Jalan Cloudra 10, Gambir, Kota Administrasi Jakarta Pusat, Daerah Khusus Ibukota Jakarta, Indonesia'
	});
	assert.equal((await request('/logout', {})).location, '/login');
	assert.equal((await request('/dashboard')).location, '/login');
	assert.equal((await request('/login', { email, password })).location, '/dashboard');

	const recovery = browser();
	assert.equal((await recovery('/forgot-password', { email })).location, '/check-email');
	const reset = (await recovery('/check-email')).body.match(/href="(\/reset-password\?token=([\w-]+))"/);
	assert.ok(reset);
	const [, resetPath, resetToken] = reset;
	assert.equal((await recovery(resetPath, { token: resetToken })).location, '/reset-password');
	assert.equal((await recovery('/reset-password', { password: replacement, confirmation: replacement })).location, '/login?reset=1');
	assert.equal((await request('/dashboard')).location, '/login');
	assert.equal((await request('/login', { email, password })).status, 400);
	assert.equal((await request('/login', { email, password: replacement })).location, '/dashboard');

	const another = browser();
	await another('/register', { email: 'second@example.test' });
	const otherToken = (await another('/check-email')).body.match(/href="\/verify-email\?token=([\w-]+)"/)?.[1];
	assert.ok(otherToken);
	await another('/verify-email', { token: otherToken });
	await another('/setup-password', { password, confirmation: password });
	assert.equal((await another('/setup-profile', { firstName: 'Second', lastName: 'Account' })).location, '/welcome');
	assert.deepEqual(JSON.parse((await another('/dashboard/settings/profile')).body), {
		taxNumber: '', phone: '', address: ''
	});

	await t.test('App Platform filters examples and stores one order per account and request', async () => {
		const path = '/dashboard/app-platform';
		const empty = await request(path);
		assert.match(empty.body, /Order Your First App Server/);
		assert.match(empty.body, /aria-current="page"[^>]*>.*?App Platform/s);
		const orderId = empty.body.match(/name="orderId" value="([^"]+)"/)?.[1];
		assert.ok(orderId);
		const fields = { orderId, package: 'Platform S2', billingCycle: 'Quarterly' };

		const example = await request(`${path}?view=demo`);
		assert.match(example.body, /company-api/);
		assert.match(example.body, /landing-page/);
		const suspended = await request(`${path}?view=demo&status=suspended`);
		assert.match(suspended.body, /landing-page/);
		assert.doesNotMatch(suspended.body, /company-api/);

		assert.equal((await browser()(path, fields)).location, '/login');
		assert.equal((await request(path, { ...fields, package: 'Invalid' })).status, 400);
		assert.equal((await request(path, fields)).location, path);
		assert.equal((await request(path, fields)).location, path);
		const created = await request(`${path}?status=active`);
		assert.equal((created.body.match(/class="server-id\b/g) ?? []).length, 1);
		assert.match(created.body, /No app yet/);
		assert.match(created.body, /<span class="package-label[^"]*">Platform S2<\/span>/);
		assert.match((await request(`${path}?status=suspended`)).body, /No suspended app servers/);

		assert.match((await another(path)).body, /Order Your First App Server/);
	});

	await t.test('Managed Database validates and saves demo databases per account', async () => {
		const path = '/dashboard/managed-database';
		const empty = await request(path);
		assert.match(empty.body, /Create Your First Database/);
		assert.match(empty.body, /href="\/dashboard\/managed-database" aria-current="page"/);
		const orderId = empty.body.match(/name="orderId" value="([^"]+)"/)?.[1];
		assert.ok(orderId);
		const fields = { orderId, name: 'pg-test', version: 'PostgreSQL 17', package: 'DB S2', billingCycle: 'Yearly' };

		const example = await request(`${path}?view=demo&status=active`);
		assert.match(example.body, /pg-analytics/);
		assert.match(example.body, /Online/);
		assert.match(example.body, /Offline/);
		assert.match((await request(`${path}?view=demo&status=suspended`)).body, /No suspended databases/);
		assert.equal((await browser()(path, fields)).location, '/login');
		assert.equal((await request(path, { ...fields, name: 'Invalid name' })).status, 400);
		assert.equal((await request(path, { ...fields, version: 'Invalid' })).status, 400);
		assert.equal((await request(path, fields)).location, path);
		assert.equal((await request(path, fields)).location, path);

		const created = await request(path);
		assert.equal((created.body.match(/class="server-id\b/g) ?? []).length, 1);
		assert.match(created.body, /pg-test/);
		assert.match(created.body, /PostgreSQL 17/);
		assert.match(created.body, /Offline/);
		assert.match(created.body, /<span class="package-label[^"]*">DB S2<\/span>/);
		const nextOrderId = created.body.match(/name="orderId" value="([^"]+)"/)?.[1];
		assert.ok(nextOrderId);
		const duplicate = await request(path, { ...fields, orderId: nextOrderId });
		assert.equal(duplicate.status, 400);
		assert.match(duplicate.body, /this name already exists/);
		assert.match((await another(path)).body, /Create Your First Database/);
	});

	await t.test('Object Storage persists account changes across tabs', async () => {
		const path = '/dashboard/object-storage';
		const keysPage = `${path}?tab=access-keys`;
		const capacityPage = `${path}?tab=capacity`;
		const buckets = await request(path);
		assert.match(buckets.body, /tes-bucket/);
		assert.match(buckets.body, /580 KB/);
		assert.match(buckets.body, /href="\/dashboard\/object-storage" aria-current="page"/);
		assert.match((await request(keysPage)).body, /DEMO-EXAMPLE-01/);
		assert.match((await request(`${path}?tab=connect`)).body, /aws configure --profile cloudra/);
		assert.match((await request(capacityPage)).body, /Currently 100 GB/);

		assert.equal((await browser()(path, { intent: 'createBucket', name: 'test-images' })).location, '/login');
		assert.equal((await request(path, { intent: 'createBucket', name: 'Invalid bucket' })).status, 400);
		const create = await request(`${path}?tab=connect`, { intent: 'createBucket', name: 'test-images' });
		assert.equal(create.location, path);
		assert.equal((await request(path, { intent: 'createBucket', name: 'test-images' })).status, 400);
		assert.equal((await request(path, { intent: 'editBucket', bucket: 'test-images', access: 'Public' })).status, 200);
		assert.match((await request(path)).body, /test-images[\s\S]*Public/);
		assert.doesNotMatch((await another(path)).body, /test-images/);
		assert.match((await request('/dashboard')).body, /2<\/strong> <small[^>]*>buckets/);

		const keyFields = { intent: 'createKey', name: 'image-reader', scope: 'test-images', permission: 'Read only' };
		assert.equal((await request(keysPage, { ...keyFields, scope: 'unknown' })).status, 400);
		assert.equal((await request(keysPage, keyFields)).status, 200);
		const keyPage = (await request(keysPage)).body;
		const publicId = keyPage.match(/<code[^>]*>(DEMO-[A-F\d]{16})<\/code>/)?.[1];
		const keyId = keyPage.match(/"?id"?:\s*"([a-f\d-]{36})",\s*"?name"?:\s*"image-reader"/)?.[1];
		assert.ok(publicId);
		assert.ok(keyId);
		assert.equal((await request(path, { intent: 'deleteBucket', bucket: 'test-images' })).status, 400);
		assert.equal((await another(keysPage, { intent: 'rotateKey', keyId })).status, 400);
		assert.equal((await request(keysPage, { intent: 'rotateKey', keyId })).status, 200);
		assert.doesNotMatch((await request(keysPage)).body, new RegExp(publicId));
		assert.equal((await request(keysPage, { ...keyFields, intent: 'editKey', keyId, scope: '' })).status, 200);
		assert.equal((await request(path, { intent: 'deleteBucket', bucket: 'test-images' })).status, 200);
		assert.equal((await request(keysPage, { intent: 'deleteKey', keyId })).status, 200);
		assert.doesNotMatch((await request(keysPage)).body, /image-reader/);

		assert.equal((await request(capacityPage, { intent: 'changeCapacity', capacity: '9' })).status, 400);
		assert.equal((await request(capacityPage, { intent: 'changeCapacity', capacity: '150' })).status, 200);
		assert.equal((await request(path, { intent: 'changeCycle', cycle: 'Monthly' })).status, 200);
		const capacity = (await request(capacityPage)).body;
		assert.match(capacity, /Currently 150 GB/);
		assert.match(capacity, /Monthly/);
		assert.match((await another(capacityPage)).body, /Currently 100 GB/);
	});

	await t.test('MCP demo tokens reveal their value once and belong to one account', async () => {
		const path = '/dashboard/mcp';
		const page = await request(path);
		assert.match(page.body, /Connect your AI client/);
		assert.match(page.body, /No connected apps/);
		assert.match(page.body, /No MCP tokens/);
		assert.match(page.body, /href="\/dashboard\/mcp" aria-current="page"/);
		const id = page.body.match(/name="id" value="([a-f\d-]{36})"/)?.[1];
		assert.ok(id);
		const fields = { id, name: 'demo-editor', intent: 'create', permission: 'services' };

		assert.equal((await browser()(path, fields)).location, '/login');
		assert.equal((await request(path, { ...fields, permission: 'unknown' })).status, 400);
		const created = await request(path, fields);
		assert.equal(created.status, 200);
		const token = created.body.match(/cloudra_demo_[a-f\d]{32}/)?.[0];
		assert.ok(token);
		assert.equal((await request(path, fields)).status, 200);
		const saved = (await request(path)).body;
		assert.equal((saved.match(/aria-label="Revoke demo-editor"/g) ?? []).length, 1);
		assert.match(saved, /Read services/);
		assert.doesNotMatch(saved, new RegExp(token));
		assert.doesNotMatch((await another(path)).body, /demo-editor/);
		assert.equal((await another(path, { intent: 'revoke', id })).status, 404);
		assert.equal((await request(path, { intent: 'revoke', id })).status, 200);
		assert.match((await request(path)).body, /No MCP tokens/);
	});

	await t.test('Settings removes only the selected login after password confirmation', async () => {
		const path = '/dashboard/settings/devices';
		const otherDevice = browser('Mozilla/5.0 (Macintosh) Firefox/141.0');
		const thirdDevice = browser('Mozilla/5.0 (Windows NT 10.0) Chrome/144.0');
		assert.equal((await otherDevice('/login', { email, password: replacement })).location, '/dashboard');
		assert.equal((await thirdDevice('/login', { email, password: replacement })).location, '/dashboard');
		assert.equal((await browser()(path)).status, 401);
		assert.equal((await browser()('/forgot-password', { intent: 'accountReset' })).location, '/login');

		const { devices } = JSON.parse((await request(path)).body);
		assert.equal(devices.length, 3);
		const current = devices.find((device) => device.current);
		const remote = devices.find((device) => device.device === 'macOS');
		assert.ok(current);
		assert.equal(remote?.browser, 'Firefox 141');
		assert.ok(remote.lastActive);
		assert.equal(JSON.parse((await another(path)).body).devices.length, 1);
		assert.equal((await another(path, { device: remote.id, password })).status, 404);
		assert.equal((await request(path, { device: remote.id, password: 'incorrect' })).status, 400);
		assert.equal((await otherDevice('/dashboard')).status, 200);
		assert.equal((await request(path, { device: remote.id, password: replacement })).status, 200);
		assert.equal((await otherDevice('/dashboard')).location, '/login');
		assert.equal((await thirdDevice('/dashboard')).status, 200);
		assert.equal(JSON.parse((await request(path, { device: current.id, password: replacement })).body).current, true);
		assert.equal((await request('/dashboard')).location, '/login');
		assert.equal((await thirdDevice('/dashboard')).status, 200);
		const remaining = JSON.parse((await thirdDevice(path)).body).devices;
		assert.equal(remaining.length, 1);
		assert.equal((await thirdDevice(path, { device: remaining[0].id, password: replacement })).status, 409);
		assert.equal((await thirdDevice('/dashboard')).status, 200);

		assert.equal((await another('/forgot-password', { intent: 'accountReset', email })).location, '/check-email');
		const reset = (await another('/check-email')).body;
		assert.match(reset, /second@example.test/);
		assert.match(reset, /\/reset-password\?token=/);
	});

	await t.test('Profile password change verifies the current password and revokes old sessions', async () => {
		const path = '/dashboard/settings/password';
		const changing = browser();
		const peer = browser();
		const next = 'New-SettingsPassword56!';
		const fields = { password: next, confirmation: next, currentPassword: replacement };
		assert.equal((await changing('/login', { email, password: replacement })).location, '/dashboard');
		assert.equal((await peer('/login', { email, password: replacement })).location, '/dashboard');
		assert.equal((await browser()(path, fields)).status, 401);
		assert.equal((await changing(path, { ...fields, password: 'weak', confirmation: 'weak' })).status, 400);
		assert.equal((await changing(path, { ...fields, confirmation: 'wrong' })).status, 400);
		assert.equal((await changing(path, { ...fields, currentPassword: '' })).status, 400);
		assert.equal((await changing(path, { ...fields, currentPassword: 'incorrect' })).status, 400);
		assert.equal((await peer('/dashboard')).status, 200);
		assert.equal(JSON.parse((await changing(path, fields)).body).changed, true);
		assert.equal((await changing('/dashboard')).location, '/login');
		assert.equal((await peer('/dashboard')).location, '/login');
		assert.equal((await another('/dashboard')).status, 200);
		assert.equal((await changing('/login', { email, password: replacement })).status, 400);
		assert.equal((await changing('/login', { email, password: next })).location, '/dashboard');
	});

	await t.test('App Catalog and the VM-ready email preview open for signed-in accounts', async () => {
		const catalogPath = '/dashboard/app-catalog';
		const emailPath = '/dashboard/email-preview/vm-ready';
		assert.equal((await browser()(catalogPath)).location, '/login');
		assert.equal((await browser()(emailPath)).location, '/login');
		const catalog = await another(catalogPath);
		assert.equal(catalog.status, 200);
		assert.match(catalog.body, /href="\/dashboard\/app-catalog" aria-current="page"/);
		assert.match(catalog.body, /Something New Is Coming/);
		assert.equal((await another('/cloudra-app-catalog.png')).status, 200);

		const emailPreview = await another(emailPath);
		assert.equal(emailPreview.status, 200);
		assert.match(emailPreview.body, /Your Cloudra VM is Ready/);
		assert.match(emailPreview.body, /Hi Second,/);
		assert.match(emailPreview.body, /VM Details/);
		assert.match(emailPreview.body, /vm-production/);
		assert.match(emailPreview.body, /\/dashboard#products-heading/);
		assert.match(emailPreview.body, /\/dashboard\?panel=helpdesk/);
		assert.equal((await another('/cloudra-email-mark.png')).status, 200);
	});

	await t.test('Unknown public and dashboard routes render the Cloudra 404', async () => {
		for (const path of ['/404-preview', '/dashboard/unknown-page']) {
			const response = await browser()(path);
			assert.equal(response.status, 404);
			assert.match(response.body, /Page Not Found/);
			assert.match(response.body, /href="\/dashboard"[^>]*>Back to Dashboard<\/a>/);
			assert.doesNotMatch(response.body, /id="dashboard-navigation"/);
		}
		assert.equal((await another('/cloudra-404.png')).status, 200);
	});
});
