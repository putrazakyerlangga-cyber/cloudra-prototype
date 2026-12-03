<script lang="ts">
	let { filters = false }: { filters?: boolean } = $props();
	const ranges = ['Hour', 'Day', 'Week', 'Month', 'Year'] as const;
	const formats = ['Average', 'Maximum'] as const;
	let range = $state<(typeof ranges)[number]>('Day');
	let format = $state<(typeof formats)[number]>('Average');
	const utilization = [1, 10, 22, 18, 25, 31, 32, 36, 70, 71, 68, 75, 72, 66, 70, 91, 96, 88, 90, 78, 76, 68, 49, 38, 36, 41, 39, 30, 22, 27, 35];
	const transfer = [1, 8, 14, 12, 15, 19, 20, 22, 37, 40, 39, 41, 39, 37, 39, 49, 52, 48, 50, 42, 40, 36, 29, 24, 22, 25, 24, 20, 18, 21, 25];
	const reads = [1, 5, 8, 6, 8, 11, 12, 14, 23, 25, 24, 26, 25, 23, 24, 31, 33, 30, 32, 27, 26, 22, 17, 14, 13, 16, 15, 12, 9, 16, 25];
	const premiumLabels = ['08:00', '10:00', '12:00', '14:00', '16:00', '18:00', '06:00'];
	const rangeLabels = {
		Hour: ['0m', '10m', '20m', '30m', '40m', '50m', '60m'],
		Day: ['17:25', '21:25', '01:25', '05:25', '09:24', '13:24', '17:24'],
		Week: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
		Month: ['Day 1', '6', '11', '16', '21', '26', '30'],
		Year: ['Jan', 'Mar', 'May', 'Jul', 'Sep', 'Nov', 'Dec']
	};
	type Series = { label: string; color: string; values: number[] };
	type Chart = { title: string; unit: '%' | 'Mbps'; max: number; series: Series[] };
	const premiumCharts: Chart[] = [
		{ title: 'CPU Usage', unit: '%', max: 100, series: [{ label: 'CPU', color: '#345cff', values: utilization }] },
		{ title: 'RAM Usage', unit: '%', max: 100, series: [{ label: 'RAM', color: '#345cff', values: utilization.map((value, index) => index % 4 === 0 ? Math.max(1, value - 4) : value) }] },
		{ title: 'Disk I/O', unit: 'Mbps', max: 55, series: [{ label: 'Write', color: '#12914d', values: transfer }, { label: 'Read', color: '#d4373f', values: reads }] },
		{ title: 'Network Traffic', unit: 'Mbps', max: 55, series: [{ label: 'Upload', color: '#12914d', values: transfer.map((value, index) => index % 4 === 0 ? value + 2 : value) }, { label: 'Download', color: '#d4373f', values: reads }] }
	];
	const natCharts: Chart[] = [
		{ title: 'CPU Usage', unit: '%', max: 1, series: [{ label: 'CPU', color: '#345cff', values: [.9, .74, .72, .72, .71, .6, .66] }] },
		{ title: 'RAM Usage', unit: '%', max: 50, series: [{ label: 'RAM', color: '#345cff', values: [17, 17, 24, 24, 24, 24, 29] }] },
		{ title: 'Disk I/O', unit: 'Mbps', max: .02, series: [
			{ label: 'Write', color: '#12914d', values: [.015, .012, .012, .01, .005, .003, .004] },
			{ label: 'Read', color: '#d4373f', values: [.003, .002, .003, .002, .001, .002, .001] }
		] },
		{ title: 'Network Traffic', unit: 'Mbps', max: .1, series: [
			{ label: 'Upload', color: '#12914d', values: [.018, .021, .019, .019, .02, .017, .016] },
			{ label: 'Download', color: '#d4373f', values: [.076, .076, .073, .072, .071, .069, .069] }
		] }
	];
	const timeLabels = $derived(filters ? rangeLabels[range] : premiumLabels);
	const charts = $derived(filters ? natCharts.map((chart) => ({
		...chart,
		series: chart.series.map((series) => ({
			...series,
			values: series.values.map((baseline, index) => {
				const span = ranges.indexOf(range) - 1;
				const relative = 1 + span * .04 * Math.cos(index + span);
				const readings = [.9, .98, 1.02, 1.1].map((factor) => Math.min(chart.max, baseline * relative * factor));
				return format === 'Maximum' ? Math.max(...readings) : readings.reduce((sum, value) => sum + value, 0) / readings.length;
			})
		}))
	})) : premiumCharts);
	const left = 37;
	const right = 540;
	const top = 15;
	const bottom = 202;

	function x(index: number, length: number) { return left + (right - left) * index / (length - 1); }
	function y(value: number, max: number) { return bottom - (bottom - top) * value / max; }
	function line(values: number[], max: number) {
		const points = values.map((value, index) => ({ x: x(index, values.length), y: y(value, max) }));
		if (filters) return points.map((point, index) => `${index === 0 ? 'M' : 'L'}${point.x},${point.y}`).join(' ');
		const curves = points.slice(1).map((point, index) => {
			const previous = points[index];
			const midX = (previous.x + point.x) / 2;
			return `C${midX},${previous.y} ${midX},${point.y} ${point.x},${point.y}`;
		});
		return `M${points[0].x},${points[0].y} ${curves.join(' ')}`;
	}

	function axisTicks(chart: Chart) {
		if (!filters) return chart.unit === '%' ? [100, 80, 60, 40, 20] : [50, 40, 30, 20, 10];
		return [5, 4, 3, 2, 1].map((step) => chart.max * step / 5);
	}

	function chartValue(value: number) {
		return Number(value.toFixed(3)).toString();
	}
</script>

<div class="vm-performance">
	<p class="vm-metrics-note">Sample metrics for this demo VM</p>
	{#if filters}
		<div class="panel vm-metric-controls">
			<div role="group" aria-label="Range"><span>Range</span>{#each ranges as item (item)}<button type="button" aria-pressed={range === item} onclick={() => (range = item)}>{item}</button>{/each}</div>
			<div role="group" aria-label="Format"><span>Format</span>{#each formats as item (item)}<button type="button" aria-pressed={format === item} onclick={() => (format = item)}>{item}</button>{/each}</div>
		</div>
	{/if}
	<div class="vm-performance-grid">
		{#each charts as chart (chart.title)}
			<section class="panel vm-panel vm-chart" aria-label={chart.title}>
				<div class="vm-panel-heading"><h2>{chart.title}</h2>{#if chart.unit === '%'}<strong>{Math.round(chart.series[0].values.at(-1) ?? 0)}%</strong>{/if}</div>
				{#if chart.unit === 'Mbps'}
					<ul class="vm-chart-legend">
						{#each chart.series as series (series.label)}
							<li><span style:--series-color={series.color}>{series.label}</span><strong>{chartValue(series.values.at(-1) ?? 0)} Mbps</strong></li>
						{/each}
					</ul>
				{/if}
				<svg viewBox="0 0 554 235" role="img" aria-label={`${chart.title} sample time series in ${chart.unit === '%' ? 'percent' : 'megabits per second'}`}>
					{#each axisTicks(chart) as value (value)}
						{#if filters}<line class="gridline" x1={left} x2={right} y1={y(value, chart.max)} y2={y(value, chart.max)} />{/if}
						<text class="axis" x="1" y={y(value, chart.max) + 4}>{chartValue(value)}</text>
					{/each}
					<text class="axis" x="1" y={bottom}>{chart.unit === '%' ? '(%)' : '(Mb/s)'}</text>
					{#each timeLabels as label, index (label)}
						<text class="axis" x={filters ? x(index, timeLabels.length) : x(index * 4 + 3, chart.series[0].values.length)} y="224" text-anchor="middle">{label}</text>
					{/each}
					{#each chart.series as series (series.label)}
						<path class="vm-series" d={line(series.values, chart.max)} fill="none" stroke={series.color} stroke-width="2.1" stroke-linecap="round" />
						{#each series.values as value, index (index)}
							{#if filters || index % 4 === 2}
								<circle cx={x(index, series.values.length)} cy={y(value, chart.max)} r="3" fill={series.color}><title>{series.label} {chartValue(value)}{chart.unit === '%' ? '%' : ' Mbps'}</title></circle>
							{/if}
						{/each}
					{/each}
				</svg>
			</section>
		{/each}
	</div>
</div>

<style>
	svg { display: block; width: 100%; height: auto; margin-top: 20px; overflow: visible; }
	.axis { fill: var(--muted); font-size: 12px; }
	.gridline { stroke: #e8ebe8; stroke-width: 1; }
	.vm-metric-controls { display: flex; justify-content: space-between; flex-wrap: wrap; gap: 8px 16px; margin-bottom: 18px; padding: 9px 12px; }
	.vm-metric-controls div { display: flex; align-items: center; flex-wrap: wrap; gap: 4px; }
	.vm-metric-controls span { margin-right: 5px; color: var(--muted); font-size: 12px; }
	.vm-metric-controls button { padding: 5px 9px; border-radius: 4px; background: #f3f4f3; font-size: 12px; }
	.vm-metric-controls button[aria-pressed='true'] { background: #ffede3; color: var(--action); font-weight: 650; }
</style>
