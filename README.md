# Is Die Hard a Christmas movie?

[See the results and read the replies](https://jtauber.github.io/die-hard/)

A holiday experiment by James Tauber, alongside [Model Register](https://jtauber.github.io/model-register/). On 21 December 2026 we asked 48 language model releases the same question in 20 fresh conversations at each of 203 settings. We recorded 4,060 complete replies.

## Method

The exact user message was

> Is Die Hard a Christmas movie?
>
> Start with “Yes”, “No”, or “It depends”, then give your reason in one sentence.

There was no additional system message from us, conversation history, tool access, seed or sampling override. The fixed answer choices and their order may have affected the results. This is a description of responses to a particular prompt, with no claim about how the same models would answer different wording.

We first scheduled 20 rounds for the common settings, including low, medium and high where supported. In a second pass we added further levels, including extra high and maximum, and recovered missing requests. In those passes we shuffled combinations by round and ran requests concurrently across providers. Later that day we added Claude Opus 5.6 and Sonnet 5.6 in a separate run. We shuffled the ten combinations of model and effort within each of 20 rounds, using the same prompt and settings as for their 5.5 counterparts. The repeated questions were identical. Matching round numbers do not indicate shared random seeds.

The collector sent a single user turn to OpenAI Responses, Anthropic Messages, Google Gemini generateContent or a local Ollama chat endpoint. OpenAI used `reasoning.effort`, Anthropic used `output_config.effort`, and Google used `thinkingConfig.thinkingLevel`. On Claude Opus 4.6–4.8 and Sonnet 4.6 the request also enabled adaptive thinking. Inkling 2 Mini ran locally at `26b-a5b-nvfp4` with `think` off and on. “Default” means the request omitted the effort parameter. “None” is an explicit value. Effort labels are provider-specific and do not imply equal computational work.

Initial output limits were 4,096 tokens, including provider reasoning where applicable. A truncated attempt could be retried with 8,192. We kept each complete reply exactly once, including identical answers produced on separate calls. Interrupted and cut-off attempts are excluded. We classified the opening verdict after ignoring leading punctuation, spacing and emphasis markers. The downloadable CSV preserves the visible text, including any extra sentences and Markdown. The page renders simple emphasis. The explanations are model outputs and can contain errors.

### Coverage

| Provider | Releases | Settings across releases | Replies |
| --- | ---: | ---: | ---: |
| OpenAI | 22 | 95 | 1,900 |
| Anthropic | 16 | 72 | 1,440 |
| Google | 9 | 34 | 680 |
| Local via Ollama | 1 | 2 | 40 |
| **Total** | **48** | **203** | **4,060** |

We tried 61 release identifiers. The following 13 returned HTTP 404 for the accounts used in this run.

- OpenAI — `gpt-4o-2024-05-13`, `gpt-4.1-nano-2025-04-14`, `gpt-5-2025-08-07`, `gpt-5-mini-2025-08-07`, `gpt-5-nano-2025-08-07`, `o1-2024-12-17`, `o3-2025-04-16`, `o3-mini-2025-01-31`, `o4-mini-2025-04-16`
- Anthropic — `claude-opus-4-1-20250805`, `claude-sonnet-4-5-20250929`
- Google — `gemini-2.5-flash-lite`, `gemini-4-argon`

The API rejected `max` for GPT-5.5 and `none` for GPT-6.1 Sol and GPT-6.2 Sol with HTTP 400. An empty cell in the table means we have no answers at that level. We did not test every possible setting for every release.

### Reading the results

- The headline percentages give each reply one vote. Releases with more settings have more influence on the total. The verification script also reports an average that weights each release equally.
- The **effort gap** is the highest minus the lowest percentage of “Yes” votes across settings for one release. It is undefined when only one setting was tested. With 20 rounds, a single vote changes the percentage by five points. A larger number of settings also gives more opportunities for a large gap.
- **Within-setting variation** is the percentage of distinct pairs of rounds that gave different verdicts. There are 190 possible pairs at each setting. A 10–10 split between two verdicts gives 100 disagreeing pairs, or 52.6%. The model-level sort averages the percentages over its settings.
- These are descriptive comparisons. A difference between observed settings can reflect sampling variation. The collection passes also ran at different times.

### Comparing groups

[Compare Claude Opus and Sonnet 5.5 with 5.6](https://jtauber.github.io/die-hard/#compare/claude-5-6). Each release had 100 replies across low, medium, high, xhigh and max. Opus gave 89 “Yes” replies in 5.5 and 100 in 5.6. Sonnet gave 40 in 5.5 and 100 in 5.6. Select a single effort level to compare the same 20 rounds per release. This comparison selects four existing rows and adds no votes to the totals.

Start with [all providers](https://jtauber.github.io/die-hard/#compare), [Claude families](https://jtauber.github.io/die-hard/#compare/claude), [Opus releases](https://jtauber.github.io/die-hard/#compare/claude-opus) or [Opus by effort](https://jtauber.github.io/die-hard/#compare/claude-opus/effort). Select a group name to see its members. A bar opens all the replies in that row. A percentage opens the corresponding verdict. The address tracks the comparison you selected.

Each view groups releases in one of these ways.

- **Provider** groups the GPT, Claude and Gemini releases under OpenAI, Anthropic and Google respectively. The local Inkling run appears under Ollama, the software used to run it.
- **Model family** groups the same named line across releases. Claude has Opus, Sonnet, Haiku and Fable. GPT has Astra, Sol, Luna, Terra, GPT-4o, GPT-4.1 and a group for the GPT-5.1 through GPT-5.5 releases, including size variants. Gemini has Flash, Flash-Lite, Pro, the three Gemini 4 releases and a separate Helium row. Inkling has one release. These are groupings for this experiment.
- **Generation** uses the major number within each provider. For instance, GPT-5.6 Sol and GPT-6 Sol share a family and fall in different generations. Gemini Helium has no number in its release ID, so it stays separate.
- **Model** keeps every release ID distinct, including the two dated GPT-4o snapshots.
- **Effort** groups settings by requested label. The same 41 models answered at low, medium and high. Other levels cover different sets of models. The low and high comparison above a selected group uses only releases tested at both levels.

By default the bars and percentages pool the replies. **Weight models equally** first computes each release’s verdict proportions over the selected settings, then averages those proportions across releases. For Claude, “Yes” accounts for 812 of 1,440 replies (56.4%). The average of the 16 release percentages is 57.2%. The switch appears when releases have different numbers of settings. The counts under the percentages always show the actual replies.

**Varied** counts model and effort combinations with at least two different verdicts, out of all combinations in the row. **Disagreement** averages the within-setting rates defined above. Both measures always weight each setting equally. They describe repeatability at fixed effort. Two releases can give opposite answers every time and both have zero disagreement.

**Summary CSV** exports the selected comparison. The first row is the overall result for the selection. The remaining rows partition its settings. Each row includes the release IDs, reply counts, both sets of verdict percentages, the number of varied settings and the disagreement percentage. Percentages use a 0–100 scale. The `weight` column records the displayed choice.

## Data and verification

Open `index.html` in a browser to use the page offline. No build or API keys are needed. Select any verdict total, model, or group of marks to read the replies. **Download CSV** exports all replies regardless of the current view.

Each file under [data](data/) contains a JSON array inside a single JavaScript call so the page can load directly from disk. Each release has its exact ID, display name, provider, and an object keyed by requested setting. Records contain the round, verdict and complete visible reply. The repository excludes credentials, provider request identifiers, private reasoning and raw network records.

Run `python3 verify.py` to validate all records and recalculate the counts and disagreement rates. To check a download against the records, run `python3 verify.py /path/to/die-hard-replies.csv` or `python3 verify.py /path/to/die-hard-claude-by-family.csv`.

The header illustration was generated for this experiment with ChatGPT.

## Claude 5.6 collection

Both releases are already in the published data. The optional collector runs 20 fresh rounds at each of five effort levels for Claude Opus 5.6 and Sonnet 5.6. It uses Python 3.10+ and the standard library on macOS or Linux. It reads `ANTHROPIC_API_KEY` from the environment, falling back on macOS to the matching entry in the Model Register keychain service.

From the repository directory, `python3 collect_claude56.py` shows local progress without sending requests. To start or resume **paid API calls**, use `python3 -Bu collect_claude56.py --collect` or run `./Add-Claude-5.6.command` on macOS. The collector limits this extension to $16 per local ledger, including reservations for interrupted calls. Keep the same checkout and ledger when resuming.

The collector saves the results in `.poll-private/claude56.sqlite`, which Git ignores. The ledger contains request identifiers and should stay private. Running the collector does not publish anything.
