import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import { createServer } from 'vite';
import demoUserSnapshot from '../src/lib/demo-users.json' with { type: 'json' };

test('an email link unlocks setup once, and password reset revokes the old session', async (t) => {
	process.env.AUTH_DB_PATH = ':memory:';
	process.env.TURSO_DATABASE_URL = '';
	process.env.TURSO_AUTH_TOKEN = '';
	process.env.VERCEL = '';
	process.env.RESEND_API_KEY = '';
	process.env.AUTH_EMAIL_FROM = '';

	const server = await createServer({ mode: 'test', server: { host: '127.0.0.1', port: 0, watch: null } });
	t.after(() => server.close());
	await server.listen();

	const { port } = server.httpServer.address();
	const origin = `http://127.0.0.1:${port}`;

	function browser(userAgent) {
		const cookies = new Map();
		return async (path, fields, action = false) => {
			const response = await fetch(origin + path, {
				redirect: 'manual',
				headers: {
					accept: action ? 'application/json' : 'text/html', origin, cookie: [...cookies.values()].join('; '),
					...(action && { 'x-sveltekit-action': 'true' }),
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

	await t.test('VPS Premium filters example instances and saves demo instances per account', async () => {
		const path = '/dashboard/vps-premium';
		const empty = await request(path);
		assert.match(empty.body, /<h1[^>]*>VPS Premium<\/h1>/);
		assert.match(empty.body, /Launch Your First VPS/);
		assert.match(empty.body, /href="\/dashboard\/vps-premium" aria-current="page"/);
		assert.equal((empty.body.match(/class="nav-text">VPS Premium<\/span>/g) ?? []).length, 1);
		const oldPreview = await request('/dashboard/virtual-machine?view=demo&status=terminated');
		assert.equal(oldPreview.status, 308);
		assert.equal(oldPreview.location, `${path}?view=demo&status=terminated`);
		const orderId = empty.body.match(/name="orderId" value="([^"]+)"/)?.[1];
		assert.ok(orderId);
		const fields = { orderId, name: 'web-test', os: 'Ubuntu 24.04 LTS', package: 'Max Package', billingCycle: 'Monthly' };

		const example = (await request(`${path}?view=demo`)).body;
		assert.match(example, /IP Address/);
		assert.match(example, /href="\/dashboard\/vps-premium\/production-vm\?view=demo"/);
		assert.match(example, /popovertarget="package-production-vm"/);
		assert.match(example, /256 GB/);
		const terminated = (await request(`${path}?view=demo&status=terminated`)).body;
		assert.match(terminated, /staging-app/);
		assert.doesNotMatch(terminated, /production-vm/);

		assert.equal((await browser()(path, fields)).location, '/login');
		assert.equal((await request(path, { ...fields, name: 'Invalid name' })).status, 400);
		assert.equal((await request(path, { ...fields, os: 'Invalid OS' })).status, 400);
		assert.equal((await request(path, fields)).location, path);
		assert.equal((await request(path, fields)).location, path);
		const created = (await request(`${path}?status=active`)).body;
		assert.equal((created.match(/class="server-id\b/g) ?? []).length, 1);
		assert.match(created, /web-test/);
		assert.match(created, /Ubuntu 24\.04 LTS/);
		assert.match(created, /512 GB/);
		const nextOrderId = created.match(/name="orderId" value="([^"]+)"/)?.[1];
		assert.ok(nextOrderId);
		assert.equal((await request(path, { ...fields, orderId: nextOrderId })).status, 400);
		assert.match((await another(path)).body, /Launch Your First VPS/);
	});

	await t.test('VPS detail shows performance and lifecycle states and persists actions per account', async () => {
		const path = '/dashboard/vps-premium';
		const owned = path + '/web-test';
		const populated = path + '/production-vm?view=demo';
		const suspended = path + '/prod-db?view=demo';
		const terminated = path + '/staging-app?view=demo';

		const empty = (await request(owned)).body;
		assert.match(empty, /No Backup Created/);
		assert.match(empty, /No Snapshot Created/);
		assert.match(empty, /No Add-on Yet/);
		assert.equal((await another(owned)).status, 404);
		assert.equal((await another(owned, { intent: 'start' })).status, 404);
		assert.equal((await browser()(owned, { intent: 'start' })).location, '/login');

		const overview = (await request(populated)).body;
		assert.match(overview, /snapshot-v1\.0/);
		assert.match(overview, /Additional Backup \(S\)/);
		assert.match(overview, /10\.10\.1\.30/);
		const performance = (await request(populated + '&tab=performance')).body;
		for (const chart of ['CPU Usage', 'RAM Usage', 'Disk I/O', 'Network Traffic']) assert.ok(performance.includes(chart));
		assert.equal((performance.match(/<path\b[^>]*class="[^"]*\bvm-series\b/g) ?? []).length, 6);
		assert.match((await request(suspended)).body, /Your VM package has expired/);
		assert.equal((await request(suspended, { intent: 'reboot' })).status, 400);
		assert.match((await request(suspended, { intent: 'renew' })).body, /Demo package renewed/);
		assert.doesNotMatch((await request(suspended)).body, /Your VM package has expired/);
		assert.match((await another(suspended)).body, /Your VM package has expired/);
		assert.match((await request(terminated)).body, /This VM has been terminated/);
		assert.match((await request(terminated)).body, /href="\/dashboard\/vps-premium\?create=1"/);
		assert.equal((await request(terminated, { intent: 'cancelTermination' })).status, 400);

		assert.match((await request(populated, { intent: 'terminate' })).body, /Termination request scheduled/);
		assert.match((await request(populated)).body, />Cancel Termination<\/button>/);
		assert.doesNotMatch((await another(populated)).body, /Termination request scheduled/);
		assert.equal((await request(populated, { intent: 'cancelTermination' })).status, 200);
		assert.doesNotMatch((await request(populated)).body, /Termination request scheduled/);

		assert.match((await request(owned, { intent: 'start' })).body, /Demo VM started/);
		assert.match((await request(path + '?status=active')).body, />Running<\/span>/);
		assert.equal((await request(owned, { intent: 'backup', requestId: randomUUID(), frequency: 'Daily', time: '25:00', retention: '3' })).status, 400);
		const backupId = randomUUID();
		const backup = { intent: 'backup', requestId: backupId, frequency: 'Weekly', time: '02:00', retention: '2' };
		assert.equal((await request(owned, backup)).status, 200);
		assert.equal((await request(owned, backup)).status, 200);
		assert.equal(((await request(owned)).body.match(/Delete Weekly backup schedule/g) ?? []).length, 1);
		assert.match((await request(owned, { intent: 'toggleBackup', resourceId: backupId, enabled: 'false' })).body, /Backup schedule paused/);

		const snapshotId = randomUUID();
		assert.equal((await request(owned, { intent: 'snapshot', requestId: snapshotId, name: 'before-reinstall' })).status, 200);
		assert.equal((await request(owned, { intent: 'reinstall', os: 'Debian 13' })).status, 200);
		assert.match((await request(owned)).body, /Debian 13/);
		assert.equal((await request(owned, { intent: 'rollback', resourceId: snapshotId })).status, 200);
		assert.match((await request(owned)).body, /Ubuntu 24\.04 LTS/);
		const addOnId = randomUUID();
		assert.equal((await request(owned, { intent: 'addOn', requestId: addOnId })).status, 200);
		assert.match((await request(owned, { intent: 'terminateAddOn', resourceId: addOnId })).body, />Ending<\/span>/);
	});

	await t.test('Create VM checkout validates credentials, vouchers, and account SSH keys', async () => {
		const path = '/dashboard/vps-premium';
		const initial = (await request(`${path}?create=1`)).body;
		assert.match(initial, /Select Image/);
		assert.match(initial, /Create Virtual Machine/);
		assert.match(initial, /Operating System/);
		const orderId = initial.match(/name="orderId" value="([^"]+)"/)?.[1];
		assert.ok(orderId);

		const publicKey = `ssh-ed25519 ${Buffer.concat([
			Buffer.from([0, 0, 0, 11]), Buffer.from('ssh-ed25519'), Buffer.from([0, 0, 0, 32]), Buffer.alloc(32, 1)
		]).toString('base64')} example@test.invalid`;
		const keyFields = { intent: 'sshKey', keyName: 'qa-vm-key', publicKey };
		const invalidKey = await request(path, { ...keyFields, publicKey: 'ssh-ed25519 invalid' }, true);
		assert.equal(JSON.parse(invalidKey.body).type, 'failure');
		const added = await request(path, keyFields, true);
		assert.equal(JSON.parse(added.body).type, 'success');
		const keyId = added.body.match(/[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}/)?.[0];
		assert.ok(keyId);
		assert.match((await request(path, keyFields, true)).body, new RegExp(keyId));
		assert.doesNotMatch((await another(path)).body, /qa-vm-key/);

		const vm = {
			intent: 'checkout', orderId, name: 'checkout-test', os: 'Docker on Ubuntu 24.04 LTS',
			package: 'Premium Package', billingCycle: 'Biennially', password: 'ExampleRoot42!', confirmation: 'ExampleRoot42!',
			sshKeyId: keyId, paymentMethod: 'GoPay', voucher: 'NEWCLOUDRA'
		};
		const foreignKey = await another(path, vm);
		assert.equal(foreignKey.status, 400);
		assert.match(foreignKey.body, /Choose an SSH key from your account/);
		for (const overrides of [{ confirmation: 'mismatch' }, { voucher: 'UNKNOWN' }, { paymentMethod: 'invalid' }]) {
			const rejected = await request(path, { ...vm, ...overrides });
			assert.equal(rejected.status, 400);
			assert.doesNotMatch(rejected.body, /ExampleRoot42!/);
		}
		assert.equal((await request(path, vm)).location, path);
		assert.equal((await request(path, vm)).location, path);
		const created = (await request(path + '/checkout-test')).body;
		assert.match(created, /Docker on Ubuntu 24\.04 LTS/);
		assert.match(created, />ubuntu</);
		assert.equal((await another(path + '/checkout-test')).status, 404);
	});

	await t.test('VPS NAT renders both catalog states and stores orders per account', async () => {
		const path = '/dashboard/vps-nat';
		assert.equal((await browser()(path)).location, '/login');
		const empty = await request(path);
		assert.match(empty.body, /href="\/dashboard\/vps-nat" aria-current="page"/);
		assert.match(empty.body, /Launch Your First VPS NAT/);
		assert.match(empty.body, /src="\/cloudra-vps-nat\.png"/);
		assert.equal((await fetch(origin + '/cloudra-vps-nat.png', { method: 'HEAD' })).headers.get('content-type'), 'image/png');
		assert.match((await request(`${path}?create=1`)).body, /startOrder:\s*true/);
		const orderId = empty.body.match(/name="orderId" value="([^"]+)"/)?.[1];
		assert.ok(orderId);

		const sample = (await request(`${path}?view=demo`)).body;
		assert.match(sample, /nat-demo/);
		assert.match(sample, /203\.0\.113\.24:2201/);
		assert.match(sample, /10\.11\.1\.40/);
		assert.match(sample, /class="address-tag\b[^"]*">NAT</);
		const suspended = (await request(`${path}?view=demo&status=suspended`)).body;
		assert.match(suspended, /nat-worker/);
		assert.doesNotMatch(suspended, /nat-testing-vm/);
		assert.match((await request(`${path}?view=demo&status=terminated`)).body, /No terminated instances/);

		const fields = { orderId, name: 'nat-new-vm', os: 'Debian 13', package: 'NAT S2', billingCycle: 'Monthly' };
		assert.equal((await browser()(path, fields)).location, '/login');
		for (const invalid of [{ name: 'Invalid name' }, { os: 'Windows' }, { package: 'NAT S9' }, { billingCycle: 'Daily' }]) {
			assert.equal((await request(path, { ...fields, ...invalid })).status, 400);
		}
		assert.equal((await request(path, fields)).location, path);
		assert.equal((await request(path, fields)).location, path);
		const created = (await request(`${path}?status=active`)).body;
		assert.equal((created.match(/class="server-id\b/g) ?? []).length, 1);
		assert.match(created, /href="\/dashboard\/vps-nat\/nat-new-vm">nat-new-vm<\/a>/);
		assert.doesNotMatch(created, />nat-demo<\/a>/);
		assert.equal((await request(path, { ...fields, orderId: randomUUID() })).status, 400);
		assert.match((await another(path)).body, /Launch Your First VPS NAT/);
	});

	await t.test('Create VPS NAT checkout shares account keys and saves the server-calculated total', async () => {
		const path = '/dashboard/vps-nat';
		const initial = (await request(`${path}?create=1`)).body;
		assert.match(initial, /Select Image/);
		for (const family of ['AlmaLinux', 'CentOS', 'Debian', 'FreeBSD', 'RHEL', 'Ubuntu']) assert.ok(initial.includes(family));
		const orderId = initial.match(/name="orderId" value="([^"]+)"/)?.[1];
		assert.ok(orderId);

		const publicKey = `ssh-ed25519 ${Buffer.concat([
			Buffer.from([0, 0, 0, 11]), Buffer.from('ssh-ed25519'), Buffer.from([0, 0, 0, 32]), Buffer.alloc(32, 2)
		]).toString('base64')}`;
		const keyAction = await request(path, { intent: 'sshKey', keyName: 'nat-test-key', publicKey }, true);
		assert.equal(JSON.parse(keyAction.body).type, 'success');
		const keyId = keyAction.body.match(/[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}/)?.[0];
		assert.ok(keyId);
		assert.match((await request('/dashboard/vps-premium')).body, /nat-test-key/);
		assert.doesNotMatch((await another(path)).body, /nat-test-key/);

		const order = {
			intent: 'checkout', orderId, name: 'nat-annual-qa', os: 'AlmaLinux 8', package: 'NAT S1', billingCycle: 'Annually',
			password: 'ExampleRoot42!', confirmation: 'ExampleRoot42!', sshKeyId: keyId, paymentMethod: 'GoPay', voucher: ''
		};
		assert.equal((await request(path, { ...order, confirmation: 'incorrect' })).status, 400);
		assert.equal((await another(path, order)).status, 400);
		assert.equal((await request(path, order)).location, path);
		assert.equal((await request(path, order)).location, path);
		const discounted = { ...order, orderId: randomUUID(), name: 'nat-monthly-qa', billingCycle: 'Monthly', voucher: 'NEWCLOUDRA' };
		assert.equal((await request(path, discounted)).location, path);

		const { db } = await server.environments.ssr.runner.import('/src/lib/server/database.ts');
		const checkout = db().prepare('SELECT ssh_key_id, payment_method, total, voucher_discount FROM vps_nat_checkouts WHERE order_id = ?');
		assert.deepEqual({ ...checkout.get(orderId) }, { ssh_key_id: keyId, payment_method: 'GoPay', total: 120_000, voucher_discount: 0 });
		assert.deepEqual({ ...checkout.get(discounted.orderId) }, { ssh_key_id: keyId, payment_method: 'GoPay', total: 0, voucher_discount: 30_000 });
		const catalog = (await request(path)).body;
		assert.match(catalog, /nat-annual-qa/);
		assert.match(catalog, /AlmaLinux 8/);
		assert.doesNotMatch(catalog, /ExampleRoot42!/);
	});

	await t.test('VPS NAT details show network states and persist per-account changes', async () => {
		const catalog = '/dashboard/vps-nat';
		const owned = `${catalog}/nat-new-vm`;
		const demo = `${catalog}/nat-demo?view=demo`;
		const network = `${demo}&tab=network`;
		const filled = `${catalog}/nat-testing-vm?view=demo&tab=network`;
		const samples = (await request(`${catalog}?view=demo`)).body;
		assert.match(samples, /href="\/dashboard\/vps-nat\/nat-demo\?view=demo"/);
		assert.equal((await browser()(owned)).location, '/login');
		assert.equal((await another(owned)).status, 404);
		assert.equal((await another(owned, { intent: 'start' })).status, 404);

		const overview = (await request(demo)).body;
		for (const text of ['Access Address', 'Private IPv4', 'Remote Access', 'Next Invoice', 'Billing Cycle', 'Backup Lite', 'Pending Payment', 'No Snapshot Created']) {
			assert.ok(overview.includes(text), text);
		}
		const performance = (await request(`${demo}&tab=performance`)).body;
		for (const text of ['CPU Usage', 'RAM Usage', 'Disk I/O', 'Network Traffic', 'Maximum', 'Average']) assert.ok(performance.includes(text), text);
		const empty = (await request(network)).body;
		assert.match(empty, /1 \/ 20 ports/);
		assert.match(empty, /0 \/ 10 domains/);
		assert.match(empty, /No domains yet/);
		assert.match(empty, /Outbound Ports/);
		const preview = (await request(filled)).body;
		assert.match(preview, /3 \/ 10 ports/);
		assert.match(preview, /VPS:8080/);
		assert.match(preview, /app\.example\.com/);
		assert.match(preview, /Waiting for DNS/);
		const suspended = `${catalog}/nat-worker?view=demo&tab=network`;
		assert.match((await request(suspended)).body, /Renew the package to manage ports and domains/);
		assert.equal((await request(suspended, { intent: 'addPort' })).status, 400);

		const portId = randomUUID();
		const port = { intent: 'addPort', requestId: portId, port: '8080', description: 'QA web server' };
		assert.equal((await request(network, { ...port, port: '65536' })).status, 400);
		assert.equal((await request(network, { ...port, port: '22' })).status, 400);
		assert.match((await request(network, port)).body, /2 \/ 20 ports/);
		assert.match((await request(network, port)).body, /2 \/ 20 ports/);
		assert.equal((await request(network, { ...port, requestId: randomUUID() })).status, 400);
		assert.doesNotMatch((await another(network)).body, /QA web server/);
		assert.equal((await request(network, { intent: 'removePort', resourceId: 'remote' })).status, 400);
		assert.match((await request(network, { intent: 'removePort', resourceId: portId })).body, /1 \/ 20 ports/);

		const domainId = randomUUID();
		const domain = { intent: 'addDomain', requestId: domainId, domain: 'QA.EXAMPLE.COM.', backend: 'HTTPS', port: '8443' };
		assert.equal((await request(network, { ...domain, domain: 'https://qa.example.com' })).status, 400);
		assert.match((await request(network, domain)).body, /qa\.example\.com/);
		assert.match((await request(network)).body, /1 \/ 10 domains/);
		assert.equal((await request(network, { ...domain, requestId: randomUUID(), domain: 'qa.example.com' })).status, 400);
		assert.match((await request(network, { intent: 'removeDomain', resourceId: domainId })).body, /No domains yet/);
		for (let index = 0; index < 2; index += 1) {
			assert.equal((await request(filled, { ...domain, requestId: randomUUID(), domain: `cap-${index}.example.com` })).status, index === 0 ? 200 : 400);
		}

		assert.match((await request(owned, { intent: 'start' })).body, /Demo VM started/);
		assert.match((await request(owned, { intent: 'billingCycle', billingCycle: 'Annually' })).body, /Demo billing cycle updated/);
		assert.match((await request(catalog)).body, /nat-new-vm<\/a>(?:(?!<\/tr>).)*Annually/s);
		assert.match((await request(owned, { intent: 'terminate' })).body, /Termination request scheduled/);
		assert.equal((await request(owned, { intent: 'cancelTermination' })).status, 200);
		assert.doesNotMatch((await request(owned)).body, /Termination request scheduled/);
	});

	await t.test('VPS Windows renders both catalog states and stores orders per account', async () => {
		const path = '/dashboard/vps-windows';
		assert.equal((await browser()(path)).location, '/login');
		const empty = (await request(path)).body;
		assert.match(empty, /href="\/dashboard\/vps-windows" aria-current="page"/);
		assert.match(empty, /Launch Your First VPS Windows/);
		assert.match(empty, /src="\/cloudra-vps-windows\.png"/);
		assert.equal((await fetch(`${origin}/cloudra-vps-windows.png`, { method: 'HEAD' })).headers.get('content-type'), 'image/png');
		assert.match((await request(`${path}?create=1`)).body, /startOrder:\s*true/);
		const orderId = empty.match(/name="orderId" value="([^"]+)"/)?.[1];
		assert.ok(orderId);

		const examples = (await request(`${path}?view=demo`)).body;
		assert.equal((examples.match(/class="server-id\b/g) ?? []).length, 3);
		assert.match(examples, /IP Addresses/);
		assert.match(examples, /IPv4<\/span>\s*203\.0\.113\.121/);
		assert.match(examples, /IPv6<\/span>\s*2001:db8:1::351/);
		const suspended = (await request(`${path}?view=demo&status=suspended`)).body;
		assert.match(suspended, />rdp-office<\/button>/);
		assert.doesNotMatch(suspended, />mt5-trading<\/button>/);
		assert.match((await request(`${path}?view=demo&status=terminated`)).body, /No terminated instances/);

		const fields = { orderId, name: 'windows-qa', os: 'Windows Server 2022', package: 'Cloudra W2', billingCycle: 'Quarterly' };
		assert.equal((await browser()(path, fields)).location, '/login');
		for (const invalid of [{ name: 'Invalid name' }, { os: 'Ubuntu' }, { package: 'Cloudra W9' }, { billingCycle: 'Daily' }]) {
			assert.equal((await request(path, { ...fields, ...invalid })).status, 400);
		}
		assert.equal((await request(path, fields)).location, path);
		assert.equal((await request(path, fields)).location, path);
		const created = (await request(`${path}?status=active`)).body;
		assert.equal((created.match(/class="server-id\b/g) ?? []).length, 1);
		assert.match(created, />windows-qa<\/button>/);
		assert.doesNotMatch(created, />mt5-trading<\/button>/);
		assert.equal((await request(path, { ...fields, orderId: randomUUID() })).status, 400);
		assert.match((await another(path)).body, /Launch Your First VPS Windows/);
		assert.match((await request('/dashboard')).body, /windowsCount:\s*1/);
	});

	await t.test('Create VPS Windows checkout validates credentials and saves the quoted amount', async () => {
		const path = '/dashboard/vps-windows';
		const initial = (await request(`${path}?create=1`)).body;
		assert.match(initial, /Select Image/);
		assert.match(initial, /<button[^>]*disabled[^>]*>Application<\/button>/);
		assert.match(initial, /value="Windows Server 2022">2022<\/option>/);
		const orderId = initial.match(/name="orderId" value="([^"]+)"/)?.[1];
		assert.ok(orderId);

		const publicKey = `ssh-ed25519 ${Buffer.concat([
			Buffer.from([0, 0, 0, 11]), Buffer.from('ssh-ed25519'), Buffer.from([0, 0, 0, 32]), Buffer.alloc(32, 3)
		]).toString('base64')}`;
		const added = await request(path, { intent: 'sshKey', keyName: 'windows-test-key', publicKey }, true);
		assert.equal(JSON.parse(added.body).type, 'success');
		const keyId = added.body.match(/[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}/)?.[0];
		assert.ok(keyId);
		assert.match((await request('/dashboard/vps-nat')).body, /windows-test-key/);
		assert.doesNotMatch((await another(path)).body, /windows-test-key/);

		const order = {
			intent: 'checkout', orderId, name: 'win-annual-qa', os: 'Windows Server 2019', package: 'Cloudra W1', billingCycle: 'Annually',
			password: 'ExampleAdmin42!', confirmation: 'ExampleAdmin42!', sshKeyId: keyId, paymentMethod: 'GoPay', voucher: ''
		};
		for (const overrides of [{ confirmation: 'wrong' }, { os: 'Docker on Ubuntu 24.04 LTS' }, { voucher: 'UNKNOWN' }]) {
			const rejected = await request(path, { ...order, ...overrides });
			assert.equal(rejected.status, 400);
			assert.doesNotMatch(rejected.body, /ExampleAdmin42!/);
		}
		assert.equal((await another(path, order)).status, 400);
		assert.equal((await request(path, order)).location, path);
		assert.equal((await request(path, order)).location, path);
		const upgraded = { ...order, orderId: randomUUID(), name: 'win-w4-qa', package: 'Cloudra W4', sshKeyId: '', voucher: 'NEWCLOUDRA' };
		assert.equal((await request(path, upgraded)).location, path);

		const { db } = await server.environments.ssr.runner.import('/src/lib/server/database.ts');
		const checkout = db().prepare('SELECT ssh_key_id, total, voucher_discount FROM vps_windows_checkouts WHERE order_id = ?');
		assert.deepEqual({ ...checkout.get(orderId) }, { ssh_key_id: keyId, total: 588_000, voucher_discount: 0 });
		assert.deepEqual({ ...checkout.get(upgraded.orderId) }, { ssh_key_id: null, total: 1_738_000, voucher_discount: 50_000 });
		const { quoteWindows } = await server.environments.ssr.runner.import('/src/routes/dashboard/vps-windows/instances.ts');
		assert.deepEqual(['Annually', 'Semi-annually', 'Quarterly', 'Monthly'].map((cycle) => quoteWindows('Cloudra W1', cycle).total),
			[588_000, 349_000, 199_000, 75_000]);
	});

	await t.test('Managed App renders the catalog and deploys demo apps per account', async () => {
		const path = '/dashboard/managed-app';
		assert.equal((await browser()(path)).location, '/login');
		const empty = (await request(path)).body;
		assert.match(empty, /href="\/dashboard\/managed-app" aria-current="page"/);
		assert.match(empty, /Deploy Your First App/);
		assert.match(empty, /src="\/cloudra-managed-app\.png"/);
		assert.equal((await fetch(`${origin}/cloudra-managed-app.png`, { method: 'HEAD' })).headers.get('content-type'), 'image/png');
		assert.match((await request(`${path}?create=1`)).body, /startOrder:\s*true/);
		const orderId = empty.match(/name="orderId" value="([^"]+)"/)?.[1];
		assert.ok(orderId);

		const examples = (await request(`${path}?view=demo`)).body;
		assert.match(examples, /n8n-otomasi\.n1\.cloudra\.example/);
		assert.equal((examples.match(/class="server-id\b/g) ?? []).length, 3);
		assert.match((await request(`${path}?view=demo&status=active`)).body, />wp-company<\/button>/);
		const suspended = (await request(`${path}?view=demo&status=suspended`)).body;
		assert.match(suspended, />uptime-kuma<\/button>/);
		assert.doesNotMatch(suspended, />wp-company<\/button>/);
		assert.match((await request(`${path}?view=demo&status=terminated`)).body, /No terminated apps/);

		const fields = {
			orderId, name: 'managed-qa', app: 'WordPress', username: 'AppAdmin', password: 'AppDemoPass42!',
			confirmation: 'AppDemoPass42!', package: 'App S2', billingCycle: 'Yearly'
		};
		assert.equal((await browser()(path, fields)).location, '/login');
		for (const invalid of [
			{ name: 'Invalid name' }, { app: 'unknown' }, { username: 'bad user!' }, { password: 'short' },
			{ confirmation: 'mismatch' }, { package: 'App S9' }, { billingCycle: 'Daily' }
		]) {
			const rejected = await request(path, { ...fields, ...invalid });
			assert.equal(rejected.status, 400);
			assert.doesNotMatch(rejected.body, /AppDemoPass42!/);
		}
		assert.equal((await request(path, fields)).location, path);
		assert.equal((await request(path, fields)).location, path);
		const created = (await request(path)).body;
		assert.equal((created.match(/class="server-id\b/g) ?? []).length, 1);
		assert.match(created, /managed-qa\.n1\.cloudra\.example/);
		assert.doesNotMatch(created, /AppDemoPass42!/);
		assert.equal((await request(path, { ...fields, orderId: randomUUID() })).status, 400);
		assert.match((await another(path)).body, /Deploy Your First App/);
		assert.match((await request('/dashboard')).body, /managedAppCount:\s*1/);
	});

	await t.test('Bare Metal renders both catalog states and stores demo orders per account', async () => {
		const path = '/dashboard/bare-metal';
		assert.equal((await browser()(path)).location, '/login');
		const empty = (await request(path)).body;
		assert.match(empty, /href="\/dashboard\/bare-metal" aria-current="page"/);
		assert.match(empty, /Launch Your First Bare Metal Server/);
		assert.match(empty, /src="\/cloudra-bare-metal\.png"/);
		assert.equal((await fetch(`${origin}/cloudra-bare-metal.png`, { method: 'HEAD' })).headers.get('content-type'), 'image/png');
		assert.match((await request(`${path}?create=1`)).body, /startOrder:\s*true/);
		const orderId = empty.match(/name="orderId" value="([^"]+)"/)?.[1];
		assert.ok(orderId);

		const examples = (await request(`${path}?view=demo`)).body;
		assert.equal((examples.match(/class="server-id\b/g) ?? []).length, 3);
		assert.match(examples, /class="server-badge\b[^"]*\binstalling\b[^"]*">Installing</);
		assert.match(examples, /IPv4<\/span>\s*203\.0\.113\.14/);
		const suspended = (await request(`${path}?view=demo&status=suspended`)).body;
		assert.match(suspended, />metal-backup<\/button>/);
		assert.doesNotMatch(suspended, />metal-db<\/button>/);
		assert.match((await request(`${path}?view=demo&status=terminated`)).body, /No terminated servers/);

		const fields = { orderId, name: 'metal-qa', os: 'Proxmox VE 8', package: 'Metal M2', billingCycle: 'Quarterly' };
		assert.equal((await browser()(path, fields)).location, '/login');
		for (const invalid of [{ name: 'Invalid name' }, { os: 'Unknown' }, { package: 'Metal M9' }, { billingCycle: 'Daily' }]) {
			assert.equal((await request(path, { ...fields, ...invalid })).status, 400);
		}
		assert.equal((await request(path, fields)).location, path);
		assert.equal((await request(path, fields)).location, path);
		const created = (await request(`${path}?status=active`)).body;
		assert.equal((created.match(/class="server-id\b/g) ?? []).length, 1);
		assert.match(created, />metal-qa<\/button>/);
		assert.match(created, />Installing<\/span>/);
		assert.equal((await request(path, { ...fields, orderId: randomUUID() })).status, 400);
		assert.match((await another(path)).body, /Launch Your First Bare Metal Server/);
		assert.match((await request('/dashboard')).body, /bareMetalCount:\s*1/);
	});

	await t.test('Keystore uses account public keys and removes their demo checkout references', async () => {
		const path = '/dashboard/keystore';
		assert.equal((await browser()(path)).location, '/login');
		const empty = (await another(path)).body;
		assert.match(empty, /href="\/dashboard\/keystore" aria-current="page"/);
		assert.match(empty, /Add Your Key/);
		assert.match(empty, /src="\/cloudra-keystore\.png"/);
		assert.equal((await fetch(`${origin}/cloudra-keystore.png`, { method: 'HEAD' })).headers.get('content-type'), 'image/png');
		const examples = (await request(`${path}?view=demo`)).body;
		assert.equal((examples.match(/class="key-card\b/g) ?? []).length, 9);
		assert.match(examples, /Created at 10 March 2026/);
		assert.match(examples, /aria-label="Copy production-ssh"/);

		const publicKey = `ssh-ed25519 ${Buffer.concat([
			Buffer.from([0, 0, 0, 11]), Buffer.from('ssh-ed25519'), Buffer.from([0, 0, 0, 32]), Buffer.alloc(32, 4)
		]).toString('base64')}`;
		const key = { intent: 'add', keyName: 'keystore-qa-key', publicKey };
		assert.equal((await browser()(path, key)).location, '/login');
		assert.equal((await request(path, { ...key, publicKey: '-----BEGIN OPENSSH PRIVATE KEY-----' })).status, 400);
		assert.equal((await request(path, key)).location, path);
		assert.equal((await request(path, key)).location, path);
		const saved = (await request(path)).body;
		assert.equal((saved.match(/aria-label="Copy keystore-qa-key"/g) ?? []).length, 1);
		assert.ok(saved.includes(publicKey));
		assert.doesNotMatch((await another(path)).body, /keystore-qa-key/);

		const { db } = await server.environments.ssr.runner.import('/src/lib/server/database.ts');
		const { account_id: accountId, id: keyId, created_at: createdAt } = db()
			.prepare('SELECT account_id, id, created_at FROM virtual_machine_ssh_keys WHERE name = ?').get(key.keyName);
		assert.ok(createdAt > 0);
		const orders = [
			['vps-premium', 'virtual_machine_checkouts', 'Ubuntu 24.04 LTS', 'Premium Package'],
			['vps-nat', 'vps_nat_checkouts', 'AlmaLinux 8', 'NAT S1'],
			['vps-windows', 'vps_windows_checkouts', 'Windows Server 2022', 'Cloudra W1']
		];
		const checks = [];
		for (const [route, table, os, plan] of orders) {
			const routePath = `/dashboard/${route}`;
			assert.match((await request(routePath)).body, /keystore-qa-key/);
			const orderId = randomUUID();
			const fields = { intent: 'checkout', orderId, name: 'keystore-link-qa', os, package: plan, billingCycle: 'Monthly',
				password: 'ExampleAdmin42!', confirmation: 'ExampleAdmin42!', sshKeyId: keyId, paymentMethod: 'GoPay', voucher: '' };
			assert.equal((await request(routePath, fields)).location, routePath);
			const checkoutKey = db().prepare(`SELECT ssh_key_id FROM ${table} WHERE account_id = ? AND order_id = ?`);
			assert.equal(checkoutKey.get(accountId, orderId).ssh_key_id, keyId);
			checks.push(() => assert.equal(checkoutKey.get(accountId, orderId).ssh_key_id, null));
		}
		assert.equal((await another(path, { intent: 'remove', keyId })).status, 404);
		assert.equal((await request(path, { intent: 'remove', keyId })).location, path);
		for (const check of checks) check();
		assert.doesNotMatch((await request(path)).body, /keystore-qa-key/);
		assert.doesNotMatch((await request('/dashboard/vps-nat')).body, /keystore-qa-key/);
		assert.equal((await request(path, key)).location, path);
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

	await t.test('Demo Users displays the route and returns only the intended JSON fields', async (test) => {
		const page = await another('/dashboard/demo-users');
		assert.equal(page.status, 200);
		assert.match(page.body, /href="\/dashboard\/demo-users" aria-current="page"/);
		assert.match(page.body, /href="\/api\/demo-users"/);
		assert.equal((await browser()('/dashboard/demo-users')).location, '/login');

		const originalFetch = globalThis.fetch;
		let upstream = Response.json([{
			id: 1, username: 'demo', email: 'demo@example.test', password: 'example-only',
			name: { firstname: 'Demo', lastname: 'User' }, phone: '555-0101'
		}]);
		test.mock.method(globalThis, 'fetch', (request, options) => {
			if ((request.url ?? request) === 'https://fakestoreapi.com/users') return Promise.resolve(upstream);
			return originalFetch(request, options);
		});

		const response = await fetch(origin + '/api/demo-users');
		assert.equal(response.status, 200);
		assert.match(response.headers.get('content-type'), /^application\/json/);
		assert.equal(response.headers.get('x-demo-users-source'), 'live');
		assert.deepEqual(await response.json(), [{
			id: 1, username: 'demo', email: 'demo@example.test', name: 'Demo User'
		}]);

		upstream = Response.json([{ id: 2 }]);
		const invalid = await fetch(origin + '/api/demo-users');
		assert.equal(invalid.status, 200);
		assert.equal(invalid.headers.get('x-demo-users-source'), 'snapshot');
		assert.deepEqual(await invalid.json(), demoUserSnapshot);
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
