import { appPlatform } from './app-platform/app-servers';
import { bareMetal } from './bare-metal/servers';
import { managedApp } from './managed-app/apps';
import { managedDatabase } from './managed-database/databases';
import { mcpPath } from './mcp/mcp';
import { storagePath } from './object-storage/storage';
import { vpsNat } from './vps-nat/instances';
import { vpsPremium } from './vps-premium/instances';
import { vpsWindows } from './vps-windows/instances';

export const appCatalogPath = '/dashboard/app-catalog';
export const keystorePath = '/dashboard/keystore';
export const demoUsersPath = '/dashboard/demo-users';

export const serviceLinks = [
	{ name: vpsPremium.title, icon: vpsPremium.icon, href: vpsPremium.path },
	{ name: vpsNat.title, icon: vpsNat.icon, href: vpsNat.path },
	{ name: vpsWindows.title, icon: vpsWindows.icon, href: vpsWindows.path },
	{ name: managedApp.title, icon: managedApp.icon, href: managedApp.path },
	{ name: 'App Catalog', icon: 'catalog', href: appCatalogPath },
	{ name: 'App Platform', icon: 'platform', badge: 'Beta', href: appPlatform.path },
	{ name: 'Managed Database', icon: 'storage', badge: 'Beta', href: managedDatabase.path },
	{ name: 'Object Storage', icon: 'storage', href: storagePath },
	{ name: bareMetal.title, icon: bareMetal.icon, href: bareMetal.path },
	{ name: 'Key Store', icon: 'key', href: keystorePath }
] as const;

export const accountLinks = [
	{ name: 'Billing', icon: 'card' },
	{ name: 'Cloudra Credit', icon: 'credit', href: '/dashboard/cloudra-credit' },
	{ name: 'Helpdesk', icon: 'headset' },
	{ name: 'Announcement', icon: 'bell', badge: '1', href: '/dashboard#announcements' },
	{ name: 'MCP', icon: 'mcp', href: mcpPath },
	{ name: 'Demo Users', icon: 'profile', href: demoUsersPath }
] as const;

export const products = [
	{ name: 'VPS Premium', count: 1 },
	{ name: vpsNat.title, count: 0 },
	{ name: vpsWindows.title, count: 0 },
	{ name: managedApp.title, count: 0 },
	{ name: 'Object Storage', count: 0 },
	{ name: bareMetal.title, count: 0 }
];

export const attention = [
	{ title: 'vm-staging is suspended', copy: 'Pay INV-2026-1120 to turn it back on.', action: 'View invoice', icon: 'warning', tone: 'warning' },
	{ title: 'metal-db is being installed', copy: 'Our team is setting up Proxmox VE 8. You get an email when it is ready.', icon: 'info', tone: 'info' },
	{ title: 'Ticket #10482 needs your reply', copy: 'Billing · updated 29 Nov 2026, 14:20', action: 'Reply', icon: 'headset', tone: 'info' }
] as const;

export const recent = [
	{ name: 'metal-db', product: 'Bare Metal · Proxmox VE 8', status: 'Installing', date: '28 Nov 2026', isoDate: '2026-11-28', icon: 'metal' },
	{ name: 'n8n-otomasi', product: 'Managed App · n8n', status: 'Running', date: '18 Nov 2026', isoDate: '2026-11-18', icon: 'app' },
	{ name: 'mt5-trading', product: 'VPS Windows · Windows Server 2022', status: 'Running', date: '2 Nov 2026', isoDate: '2026-11-02', icon: 'windows' }
] as const;

export const costs = [
	{ name: 'Bare Metal', share: '56%', price: 'Rp429.000', color: '#ff5a00', icon: 'metal', angle: 101, arc: [8, 194] },
	{ name: 'VPS Premium', share: '17%', price: 'Rp130.000', color: '#45afdc', icon: 'server', angle: 231, arc: [210, 255] },
	{ name: 'VPS NAT', share: '13%', price: 'Rp100.000', color: '#ffcb6b', icon: 'network', angle: 286, arc: [271, 308] },
	{ name: 'VPS Windows', share: '11%', price: 'Rp82.000', color: '#6764df', icon: 'windows', angle: 328, arc: [319, 340] },
	{ name: 'Managed App', share: '3%', price: 'Rp25.000', color: '#aeb5b2', arc: [354, 354] }
] as const;

export const announcements = [
	{ title: 'Scheduled maintenance in Jakarta', date: '6 Dec 2026, 01:00–03:00 WIB', isoDate: '2026-12-06T01:00:00+07:00' },
	{ title: 'Object Storage is now in the portal', date: '28 Nov 2026', isoDate: '2026-11-28' },
	{ title: 'New payment method: QRIS for Cloudra Credit', date: '20 Nov 2026', isoDate: '2026-11-20' }
];

export const topUps = [50_000, 100_000, 150_000, 200_000] as const;

export const creditBalance = 200_000;

export const creditTopUps = [50_000, 100_000, 250_000, 500_000, 1_000_000] as const;

export const creditHistory = [
	{ date: '15 Oct 2026', isoDate: '2026-10-15', activity: 'Credit purchase', reference: 'INV-20261015-7A2C91D4', amount: 200_000 },
	{ date: '1 Oct 2026', isoDate: '2026-10-01', activity: 'Renewal paid · vm-staging', reference: 'INV-20261001-51B0E3AA', amount: -50_000 },
	{ date: '12 Sep 2026', isoDate: '2026-09-12', activity: 'Credit purchase', reference: 'INV-20260912-C4F02817', amount: 50_000 }
] as const;
