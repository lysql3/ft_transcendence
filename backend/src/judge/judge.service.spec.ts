import { JudgeService } from './judge.service.js';

describe('JudgeService', () => {
	afterEach(() => {
		vi.unstubAllEnvs();
		vi.unstubAllGlobals();
	});

	it.each([
		{ nodeEnv: 'development', mockFlag: '1', output: 'odd\n', expected: 'b2RkCg==' },
		{ nodeEnv: 'development', mockFlag: '1', output: '', expected: '' },
		{ nodeEnv: 'development', mockFlag: undefined, output: 'odd\n', expected: undefined },
		{ nodeEnv: 'production', mockFlag: '1', output: 'odd\n', expected: undefined },
	])('handles expected output with $nodeEnv and mock flag $mockFlag', async ({
		nodeEnv,
		mockFlag,
		output,
		expected,
	}) => {
		vi.stubEnv('NODE_ENV', nodeEnv);
		vi.stubEnv('JUDGE0_MOCK_EXPECTED_OUTPUT', mockFlag);
		const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
			Response.json({ status: { id: 3, description: 'Accepted' } }),
		);
		vi.stubGlobal('fetch', fetchMock);

		await new JudgeService().execute({
			sourceCode: 'print(input())',
			languageId: 71,
			stdin: '7\n',
			expectedOutput: output,
		});

		const request = fetchMock.mock.calls[0]?.[1];
		const body = JSON.parse(String(request?.body));
		expect(body.expected_output).toBe(expected);
	});
});
