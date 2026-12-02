<script lang="ts">
	import CopyButton from '#lib/components/atoms/CopyButton.svelte';
	import { endpoint, region, storageHref } from './storage';

	const examples = {
		'AWS CLI': [
			'# Configure a profile with credentials from your S3 provider.',
			'aws configure --profile cloudra',
			'aws configure set s3.addressing_style path --profile cloudra',
			`aws s3 ls --endpoint-url ${endpoint} --region ${region} --profile cloudra`,
			`aws s3 cp ./file.txt s3://my-bucket/ --endpoint-url ${endpoint} --region ${region} --profile cloudra`
		].join('\n'),
		rclone: [
			'# Use rclone config to create an S3 remote named cloudra.',
			'# Choose Other as the provider and enter your S3 credentials.',
			`rclone lsf cloudra:my-bucket --s3-endpoint ${endpoint} --s3-region ${region} --s3-force-path-style`
		].join('\n'),
		'JavaScript SDK': [
			'import { S3Client, ListObjectsV2Command } from "@aws-sdk/client-s3";',
			'',
			'const client = new S3Client({',
			`  endpoint: "${endpoint}",`,
			`  region: "${region}",`,
			'  forcePathStyle: true,',
			'});',
			'',
			'// Set AWS_ACCESS_KEY_ID and AWS_SECRET_ACCESS_KEY in the Node.js environment.',
			'const result = await client.send(new ListObjectsV2Command({ Bucket: "my-bucket" }));',
			'console.log(result.Contents ?? []);'
		].join('\n')
	};
	const clients = ['AWS CLI', 'rclone', 'JavaScript SDK'] as const;
	let client = $state<(typeof clients)[number]>('AWS CLI');
</script>

<section class="panel storage-content" aria-labelledby="storage-connect-heading">
	<h2 id="storage-connect-heading">Connect</h2>
	<p>Use path-style URLs (endpoint/bucket/key). See <a class="text-action" href={storageHref('access-keys')}>Access Keys</a> for the demo. An actual connection requires credentials from your S3 provider.</p>
	<div class="storage-connection-fields">
		<div><span>Endpoint</span><code>{endpoint}</code><CopyButton value={endpoint} label="Copy connection endpoint" /></div>
		<div><span>Region</span><code>{region}</code><CopyButton value={region} label="Copy connection region" /></div>
	</div>

	<div class="storage-tools" role="group" aria-label="Connection examples">
		{#each clients as tool (tool)}
			<button type="button" aria-pressed={tool === client} onclick={() => (client = tool)}>{tool}</button>
		{/each}
	</div>
	<div class="storage-code">
		<CopyButton value={examples[client]} label={`Copy ${client} example`} />
		<pre><code>{examples[client]}</code></pre>
	</div>
</section>
