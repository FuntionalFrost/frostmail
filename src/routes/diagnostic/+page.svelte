<!-- src/routes/diagnostic/+page.svelte -->
<script lang="ts">
	import {
		Button,
		Badge,
		Input,
		Seo,
		MetricCard,
		Skeleton,
		DonutChart,
		useClipboard,
		toast,
		Markdown
	} from 'yaxa-svelte';
	import ThemeToggle from '#lib/components/ThemeToggle.svelte';
	import { Wrench, Globe, Search, Check, Copy } from '@lucide/svelte';

	interface DnsCheckResult {
		domain: string;
		mx: { status: 'pass' | 'fail'; records: string[]; message: string };
		spf: { status: 'pass' | 'warn' | 'fail'; record: string | null; message: string };
		dmarc: { status: 'pass' | 'warn' | 'fail'; record: string | null; message: string };
		dkim: {
			status: 'pass' | 'warn' | 'fail';
			selector: string | null;
			record: string | null;
			message: string;
		};
		score: number;
	}

	let domainInput = $state('');
	let isScanning = $state(false);
	let scanError = $state<string | null>(null);
	let scanResult = $state<DnsCheckResult | null>(null);
	const clipboard = useClipboard({ timeout: 2000 });

	const sampleDomains = ['resend.com', 'stripe.com', 'github.com', 'google.com', 'postmarkapp.com'];

	const donutData = $derived.by(() => {
		if (!scanResult) return [];
		const statuses = [
			scanResult.mx.status,
			scanResult.spf.status,
			scanResult.dkim.status,
			scanResult.dmarc.status
		];
		const passCount = statuses.filter((s) => s === 'pass').length;
		const warnCount = statuses.filter((s) => s === 'warn').length;
		const failCount = statuses.filter((s) => s === 'fail').length;
		return [
			{ label: 'Pass', value: passCount, color: '#10b981' },
			{ label: 'Warning', value: warnCount, color: '#f59e0b' },
			{ label: 'Fail', value: failCount, color: '#ef4444' }
		].filter((d) => d.value > 0);
	});

	async function runDiagnostic() {
		const cleanDomain =
			domainInput
				.trim()
				.replace(/^https?:\/\//, '')
				.split('/')[0] || '';

		if (!cleanDomain) {
			scanError = 'Please enter a valid domain name.';
			return;
		}

		scanError = null;
		isScanning = true;
		scanResult = null;

		try {
			const res = await fetch('/api/diagnostic/dns', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ domain: cleanDomain })
			});

			const data = (await res.json()) as DnsCheckResult & { message?: string };

			if (!res.ok) {
				scanError = data.message || 'Failed to inspect domain DNS records.';
				return;
			}

			scanResult = data;
		} catch (err: unknown) {
			const e = err as Error;
			scanError = e.message || 'Failed to inspect domain DNS records.';
		} finally {
			isScanning = false;
		}
	}

	function selectSampleDomain(domain: string) {
		domainInput = domain;
		runDiagnostic();
	}

	async function copyAuditReport() {
		if (!scanResult) return;
		const text = `FrostMail Deliverability Audit Report for ${scanResult.domain}:
• Deliverability Score: ${scanResult.score}/100
• MX Routing: ${scanResult.mx.status.toUpperCase()} - ${scanResult.mx.message}
• SPF Alignment: ${scanResult.spf.status.toUpperCase()} - ${scanResult.spf.message}
• DKIM Signatures: ${scanResult.dkim.status.toUpperCase()} - ${scanResult.dkim.message}
• DMARC Policy: ${scanResult.dmarc.status.toUpperCase()} - ${scanResult.dmarc.message}

Audited with FrostMail: https://frostmail-sepia.vercel.app/diagnostic`;

		const ok = await clipboard.copy(text);
		if (ok) {
			toast.success('Audit report copied to clipboard!');
		} else {
			toast.error('Failed to copy report to clipboard.');
		}
	}

	function getBadgeColor(status: 'pass' | 'warn' | 'fail'): 'success' | 'warning' | 'error' {
		if (status === 'pass') return 'success';
		if (status === 'warn') return 'warning';
		return 'error';
	}
</script>

<Seo
	title="DNS & Deliverability Auditor"
	description="Scan your domain's SPF, DKIM, DMARC, and MX records in real time using Cloudflare DNS-over-HTTPS."
	ogImage={{
		title: 'Domain Deliverability Auditor',
		description: 'Real-time SPF, DKIM, DMARC & MX validator.',
		badge: 'DNS Auditor'
	}}
/>

<div
	class="flex min-h-screen flex-col bg-neutral-50 text-neutral-900 transition-colors duration-200 dark:bg-neutral-950 dark:text-neutral-100"
>
	<header
		class="flex h-16 items-center justify-between gap-2 border-b border-neutral-200 bg-white/90 px-4 backdrop-blur-md sm:px-6 dark:border-neutral-800 dark:bg-neutral-900/90"
	>
		<div class="flex min-w-0 items-center gap-2 sm:gap-3">
			<a href="/" class="shrink-0 text-base font-bold tracking-tight hover:opacity-80 sm:text-lg">
				FrostMail
			</a>
			<span
				class="truncate rounded bg-primary-100 px-2 py-0.5 text-xs font-semibold whitespace-nowrap text-primary-800 sm:px-2.5 sm:text-sm dark:bg-primary-950 dark:text-primary-300"
			>
				DNS Auditor
			</span>
		</div>
		<div class="flex shrink-0 items-center gap-2 sm:gap-3">
			<ThemeToggle />
			<a
				href="/editor"
				class="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-neutral-300 bg-transparent px-2.5 text-xs font-medium whitespace-nowrap text-neutral-800 shadow-2xs transition-colors hover:bg-neutral-100 sm:px-3 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800"
			>
				<Wrench class="h-3.5 w-3.5" />
				<span class="hidden sm:inline">Open Email Studio</span>
				<span class="sm:hidden">Studio</span>
			</a>
		</div>
	</header>

	<main class="mx-auto flex w-full max-w-5xl flex-1 flex-col space-y-8 p-6 md:py-12">
		<div class="space-y-3 text-center">
			<h1 class="text-3xl font-extrabold tracking-tight sm:text-4xl">
				Domain Deliverability Auditor
			</h1>
			<p class="mx-auto max-w-lg text-base leading-relaxed text-neutral-700 dark:text-neutral-300">
				Scan your domain's SPF, DKIM, DMARC, and MX records in real time using Cloudflare
				DNS-over-HTTPS.
			</p>

			<form
				class="mx-auto flex max-w-md gap-2 pt-4"
				onsubmit={(e) => {
					e.preventDefault();
					runDiagnostic();
				}}
			>
				<Input bind:value={domainInput} placeholder="e.g. yourcompany.com" size="md" class="flex-1">
					{#snippet leading()}
						<Globe class="h-4 w-4" />
					{/snippet}
				</Input>
				<Button type="submit" color="primary" size="md" loading={isScanning}>
					<Search class="mr-1.5 h-4 w-4" />
					Audit Domain
				</Button>
			</form>

			<!-- Quick 1-Click Domain Chips -->
			<div class="flex flex-wrap items-center justify-center gap-2 pt-2">
				<span class="mr-1 text-sm font-medium text-neutral-600 dark:text-neutral-400">
					Try example:
				</span>
				{#each sampleDomains as domain (domain)}
					<Button
						size="sm"
						color="neutral"
						variant="subtle"
						onclick={() => selectSampleDomain(domain)}
					>
						{domain}
					</Button>
				{/each}
			</div>

			{#if scanError}
				<p class="pt-1 text-sm font-medium text-rose-500">{scanError}</p>
			{/if}
		</div>

		{#if isScanning}
			<div class="space-y-6">
				<div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
					<Skeleton recipe="metric" />
					<Skeleton recipe="metric" />
					<Skeleton recipe="metric" />
				</div>
				<div class="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
					<Skeleton recipe="card" />
					<Skeleton recipe="card" />
					<Skeleton recipe="card" />
					<Skeleton recipe="card" />
				</div>
			</div>
		{:else if scanResult}
			<div class="space-y-6">
				<div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
					<MetricCard
						title="Deliverability Score"
						value={`${scanResult.score} / 100`}
						change={scanResult.score >= 80 ? 100 : scanResult.score >= 50 ? 50 : 0}
						changeType="percent"
						changePeriod={scanResult.score >= 80 ? 'Optimal Inbox Placement' : 'Action Recommended'}
						sparkline={[40, 60, 75, scanResult.score]}
						sparklineColor={scanResult.score >= 80
							? 'success'
							: scanResult.score >= 50
								? 'warning'
								: 'error'}
						variant="elevated"
					/>
					<MetricCard
						title="Audit Target Domain"
						value={scanResult.domain}
						changePeriod="Cloudflare DNS-over-HTTPS"
						variant="outline"
					>
						<Button size="sm" block color="neutral" variant="outline" onclick={copyAuditReport}>
							{#if clipboard.copied}
								<Check class="mr-1.5 h-4 w-4" />
								Report Copied!
							{:else}
								<Copy class="mr-1.5 h-4 w-4" />
								Copy Audit Report
							{/if}
						</Button>
					</MetricCard>
					<MetricCard
						title="Protocol Health"
						value={`${[scanResult.mx.status, scanResult.spf.status, scanResult.dkim.status, scanResult.dmarc.status].filter((s) => s === 'pass').length} / 4 Passed`}
						changePeriod="SPF • DKIM • DMARC • MX"
						variant="outline"
					>
						<div class="flex items-center justify-center pt-2">
							<DonutChart
								data={donutData}
								size={105}
								strokeWidth={12}
								centerValue={`${[scanResult.mx.status, scanResult.spf.status, scanResult.dkim.status, scanResult.dmarc.status].filter((s) => s === 'pass').length}/4`}
								centerLabel="Passed"
							/>
						</div>
					</MetricCard>
				</div>

				<div class="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
					<!-- MX -->
					<div
						class="space-y-2.5 rounded-xl border border-neutral-200 bg-white p-5 shadow-xs dark:border-neutral-800 dark:bg-neutral-900"
					>
						<div class="flex items-center justify-between">
							<span class="text-base font-semibold text-neutral-900 dark:text-neutral-100">
								MX Routing
							</span>
							<Badge color={getBadgeColor(scanResult.mx.status)} size="sm" variant="subtle">
								{scanResult.mx.status.toUpperCase()}
							</Badge>
						</div>
						<div class="text-sm leading-relaxed text-neutral-600 dark:text-neutral-300">
							<Markdown content={scanResult.mx.message} size="sm" />
						</div>
						{#if scanResult.mx.records.length > 0}
							<div class="mt-2 space-y-1">
								{#each scanResult.mx.records.slice(0, 2) as mx (mx)}
									<div
										class="rounded bg-neutral-100 px-2 py-1 font-mono text-[11px] text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300"
									>
										{mx}
									</div>
								{/each}
							</div>
						{/if}
					</div>

					<!-- SPF -->
					<div
						class="space-y-2.5 rounded-xl border border-neutral-200 bg-white p-5 shadow-xs dark:border-neutral-800 dark:bg-neutral-900"
					>
						<div class="flex items-center justify-between">
							<span class="text-base font-semibold text-neutral-900 dark:text-neutral-100">
								SPF Alignment
							</span>
							<Badge color={getBadgeColor(scanResult.spf.status)} size="sm" variant="subtle">
								{scanResult.spf.status.toUpperCase()}
							</Badge>
						</div>
						<div class="text-sm leading-relaxed text-neutral-600 dark:text-neutral-300">
							<Markdown content={scanResult.spf.message} size="sm" />
						</div>
						{#if scanResult.spf.record}
							<div
								class="mt-2 rounded bg-neutral-100 px-2 py-1 font-mono text-[11px] break-all text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300"
							>
								{scanResult.spf.record}
							</div>
						{/if}
					</div>

					<!-- DKIM -->
					<div
						class="space-y-2.5 rounded-xl border border-neutral-200 bg-white p-5 shadow-xs dark:border-neutral-800 dark:bg-neutral-900"
					>
						<div class="flex items-center justify-between">
							<span class="text-base font-semibold text-neutral-900 dark:text-neutral-100">
								DKIM Signatures
							</span>
							<Badge color={getBadgeColor(scanResult.dkim.status)} size="sm" variant="subtle">
								{scanResult.dkim.status.toUpperCase()}
							</Badge>
						</div>
						<div class="text-sm leading-relaxed text-neutral-600 dark:text-neutral-300">
							<Markdown content={scanResult.dkim.message} size="sm" />
						</div>
						{#if scanResult.dkim.record}
							<div
								class="mt-2 rounded bg-neutral-100 px-2 py-1 font-mono text-[11px] break-all text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300"
							>
								{scanResult.dkim.record}
							</div>
						{/if}
					</div>

					<!-- DMARC -->
					<div
						class="space-y-2.5 rounded-xl border border-neutral-200 bg-white p-5 shadow-xs dark:border-neutral-800 dark:bg-neutral-900"
					>
						<div class="flex items-center justify-between">
							<span class="text-base font-semibold text-neutral-900 dark:text-neutral-100">
								DMARC Policy
							</span>
							<Badge color={getBadgeColor(scanResult.dmarc.status)} size="sm" variant="subtle">
								{scanResult.dmarc.status.toUpperCase()}
							</Badge>
						</div>
						<div class="text-sm leading-relaxed text-neutral-600 dark:text-neutral-300">
							<Markdown content={scanResult.dmarc.message} size="sm" />
						</div>
						{#if scanResult.dmarc.record}
							<div
								class="mt-2 rounded bg-neutral-100 px-2 py-1 font-mono text-[11px] break-all text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300"
							>
								{scanResult.dmarc.record}
							</div>
						{/if}
					</div>
				</div>
			</div>
		{/if}
	</main>
</div>
