import { natPlans, type NatPlan } from './instances';

export const domainBackends = ['HTTP', 'HTTPS'] as const;

export type NatForward = { id: string; publicPort: number; port: number; description: string };
export type NatDomain = { id: string; name: string; port: number; backend: (typeof domainBackends)[number]; active: boolean };
export type NatNetwork = { forwards: NatForward[]; domains: NatDomain[] };

export function natNetworkLimits(plan: string) {
	return natPlans[plan as NatPlan] ?? natPlans['NAT S1'];
}
