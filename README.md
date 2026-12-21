# Is Die Hard a Christmas movie?

[See the results and read the replies](https://jtauber.github.io/die-hard/)

A holiday experiment by James Tauber, alongside [Model Register](https://jtauber.github.io/model-register/). On 21 December 2026 we asked 46 language model releases the same question in 20 fresh conversations at each of 193 settings. We recorded 3,860 complete replies.

## Method

The exact user message was

> Is Die Hard a Christmas movie?
>
> Start with “Yes”, “No”, or “It depends”, then give your reason in one sentence.

There was no additional system message from us, conversation history, tool access, seed or sampling override. The fixed answer choices and their order may have affected the results. This is a description of responses to a particular prompt, with no claim about how the same models would answer different wording.

We first scheduled 20 rounds for the common settings, including low, medium and high where supported. In a second pass we added further levels, including extra high and maximum, and recovered missing requests. Each pass shuffled combinations by round and ran requests concurrently across providers. The repeated questions were identical. Matching round numbers do not indicate shared random seeds.

The collector sent a single user turn to OpenAI Responses, Anthropic Messages, Google Gemini generateContent or a local Ollama chat endpoint. OpenAI used `reasoning.effort`, Anthropic used `output_config.effort`, and Google used `thinkingConfig.thinkingLevel`. On Claude Opus 4.6–4.8 and Sonnet 4.6 the request also enabled adaptive thinking. Inkling 2 Mini ran locally at `26b-a5b-nvfp4` with `think` off and on. “Default” means the request omitted the effort parameter. “None” is an explicit value. Effort labels are provider-specific and do not imply equal computational work.

Initial output limits were 4,096 tokens, including provider reasoning where applicable. A truncated attempt could be retried with 8,192. We kept each complete reply exactly once, including identical answers produced on separate calls. Interrupted and cut-off attempts are excluded. We classified the opening verdict after ignoring leading punctuation, spacing and emphasis markers. The downloadable CSV preserves the visible text, including any extra sentences and Markdown. The page renders simple emphasis. The explanations are model outputs and can contain errors.

### Coverage

| Provider | Releases | Settings across releases | Replies |
| --- | ---: | ---: | ---: |
| OpenAI | 22 | 95 | 1,900 |
| Anthropic | 14 | 62 | 1,240 |
| Google | 9 | 34 | 680 |
| Local via Ollama | 1 | 2 | 40 |
| **Total** | **46** | **193** | **3,860** |

We tried 59 release identifiers. The following 13 returned HTTP 404 for the accounts used in this run.

- OpenAI — `gpt-4o-2024-05-13`, `gpt-4.1-nano-2025-04-14`, `gpt-5-2025-08-07`, `gpt-5-mini-2025-08-07`, `gpt-5-nano-2025-08-07`, `o1-2024-12-17`, `o3-2025-04-16`, `o3-mini-2025-01-31`, `o4-mini-2025-04-16`
- Anthropic — `claude-opus-4-1-20250805`, `claude-sonnet-4-5-20250929`
- Google — `gemini-2.5-flash-lite`, `gemini-4-argon`

The API rejected `max` for GPT-5.5 and `none` for GPT-6.1 Sol and GPT-6.2 Sol with HTTP 400. An empty cell in the table means we have no answers at that level. We did not test every possible setting for every release.

### Reading the results

- The headline percentages give each reply one vote. Releases with more settings have more influence on the total. The verification script also reports an average that weights each release equally.
- The **effort gap** is the highest minus the lowest percentage of “Yes” votes across settings for one release. It is undefined when only one setting was tested. With 20 rounds, a single vote changes the percentage by five points. A larger number of settings also gives more opportunities for a large gap.
- **Within-setting variation** is the percentage of distinct pairs of rounds that gave different verdicts. There are 190 possible pairs at each setting. A 10–10 split between two verdicts gives 100 disagreeing pairs, or 52.6%. The model-level sort averages the percentages over its settings.
- These are descriptive comparisons. A difference between observed settings can reflect sampling variation. The two collection passes also ran at different times.

## Data and verification

Open `index.html` in a browser to use the page offline. No build or API keys are needed. Select any verdict total, model, or group of marks to read the replies. **Download CSV** exports all replies regardless of the current view.

Each file under [data](data/) contains a JSON array inside a single JavaScript call so the page can load directly from disk. Each release has its exact ID, display name, provider, and an object keyed by requested setting. Records contain the round, verdict and complete visible reply. The repository excludes credentials, provider request identifiers, private reasoning and raw network records.

Run `python3 verify.py` to validate all records and recalculate the counts and disagreement rates. To check a browser download against the records, run `python3 verify.py /path/to/die-hard-replies.csv`.

The header illustration was generated for this experiment with ChatGPT.
