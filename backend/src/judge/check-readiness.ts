import { setTimeout } from 'node:timers/promises';
import { JUDGE_LANGUAGE_IDS } from './judge-languages.js';

const readinessTimeoutMs = 90_000;
const requestTimeoutMs = 5_000;
const pollIntervalMs = 1_000;
const expectedOutput = 'judge-ready';

async function checkJudgeReadiness() {
	const baseUrl = process.env.JUDGE0_URL?.replace(/\/+$/, '');
	if (!baseUrl) throw new Error('JUDGE0_URL is required.');

	const headers = {
		'Content-Type': 'application/json',
		'X-Auth-Token': process.env.JUDGE0_AUTH_TOKEN ?? '',
	};
	const submission = JSON.stringify({
		language_id: JUDGE_LANGUAGE_IDS.javascript,
		source_code: `console.log(${JSON.stringify(expectedOutput)});`,
		expected_output: `${expectedOutput}\n`,
	});
	const deadline = performance.now() + readinessTimeoutMs;
	let submissionToken: string | undefined;
	let lastCheck = 'waiting for the API';

	while (performance.now() < deadline) {
		const path = submissionToken
			? `/submissions/${encodeURIComponent(submissionToken)}?fields=status,stdout,message`
			: '/submissions?wait=false';
		const timeLeftMs = Math.max(1, Math.ceil(deadline - performance.now()));
		const response = await fetch(`${baseUrl}${path}`, {
			method: submissionToken ? 'GET' : 'POST',
			headers,
			body: submissionToken ? undefined : submission,
			redirect: 'error',
			signal: AbortSignal.timeout(Math.min(requestTimeoutMs, timeLeftMs)),
		}).catch(() => undefined);

		if (!response || response.status === 429 || response.status >= 500) {
			lastCheck = response ? `Judge0 returned HTTP ${response.status}` : 'could not reach JUDGE0_URL';
			await response?.body?.cancel().catch(() => undefined);
		} else {
			if (response.status === 401 || response.status === 403) {
				throw new Error(`Judge0 rejected the request (HTTP ${response.status}). Check JUDGE0_AUTH_TOKEN.`);
			}
			if (!response.ok) {
				throw new Error(`Judge0 returned HTTP ${response.status} for the readiness submission.`);
			}

			const result = await response.json().catch(() => null);
			if (!submissionToken) {
				if (typeof result?.token !== 'string' || !result.token) {
					throw new Error('Judge0 did not return a submission token.');
				}
				submissionToken = result.token;
				lastCheck = 'waiting for the worker to process the submission';
			} else {
				const status = result?.status?.id;
				if (status === 3 && typeof result.stdout === 'string' && result.stdout.trim() === expectedOutput) {
					return;
				}
				if (status !== 1 && status !== 2) {
					const description = result?.status?.description;
					const verdict = typeof status === 'number'
						? ` (status ${status}${typeof description === 'string' ? `, ${description}` : ''})`
						: '';
					const message = typeof result?.message === 'string' ? result.message.trim() : '';
					throw new Error(`The worker did not return the expected verdict and output${verdict}.${message ? ` Worker message: ${message}` : ''}`);
				}
				lastCheck = 'the submission is still queued or processing';
			}
		}

		const remainingMs = deadline - performance.now();
		if (remainingMs > 0) await setTimeout(Math.min(pollIntervalMs, remainingMs));
	}

	throw new Error(`No worker verdict within ${readinessTimeoutMs / 1000}s: ${lastCheck}.`);
}

try {
	await checkJudgeReadiness();
	console.log('Judge0 worker is ready: JavaScript submission accepted.');
} catch (error) {
	console.error(`Judge0 readiness failed: ${(error as Error).message}`);
	console.error(
		'For bundled Judge0 logs, run `docker compose -p judge0 -f judge0/docker-compose.yml logs server workers`.',
	);
	process.exitCode = 1;
}
