<script lang="ts">
	let { status }: { status: string } = $props();
</script>

<span class="status" class:installing={status === 'Installing'}>{status}</span>
