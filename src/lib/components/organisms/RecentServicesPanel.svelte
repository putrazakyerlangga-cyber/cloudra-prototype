<script lang="ts">
	import Icon, { type IconName } from '#lib/components/atoms/Icon.svelte';
	import ServiceStatus from '#lib/components/atoms/ServiceStatus.svelte';

	let { recent, showDetails }: {
		recent: readonly { name: string; product: string; status: string; date: string; isoDate: string; icon: IconName }[];
		showDetails: (title: string, copy: string) => void;
	} = $props();
</script>

<section class="panel recent-panel" aria-labelledby="recent-heading">
	<div class="panel-title"><h2 id="recent-heading">Recently created</h2><button class="text-action" onclick={() => showDetails('All services', recent.map((service) => service.name).join(' · '))}>View all services</button></div>
	<ul class="recent-list">
		{#each recent as service (service.name)}
			<li>
				<span class="recent-icon"><Icon name={service.icon} size={14} /></span>
				<div class="recent-description">
					<button class="text-action" onclick={() => showDetails(service.name, `${service.product} · ${service.status}`)}>{service.name}</button>
					<span>{service.product}</span>
				</div>
				<ServiceStatus status={service.status} />
				<time datetime={service.isoDate}>{service.date}</time>
			</li>
		{/each}
	</ul>
</section>
