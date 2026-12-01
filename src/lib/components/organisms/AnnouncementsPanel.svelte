<script lang="ts">
	let { announcements }: {
		announcements: readonly { title: string; date: string; isoDate: string }[];
	} = $props();
</script>

<section class="panel announcements-panel" id="announcements" aria-labelledby="announcements-heading">
	<div class="panel-title"><h2 id="announcements-heading">Announcements</h2><span class="new-badge">3 new</span></div>
	<ul class="announcement-list">
		{#each announcements as entry (entry.title)}
			<li><h3>{entry.title}</h3><time datetime={entry.isoDate}>{entry.date}</time></li>
		{/each}
	</ul>
</section>
