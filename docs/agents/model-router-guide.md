# Model Router Guide

A global agent skill that recommends the best OpenRouter model for a given task based on project configuration.

**Philosophy**: **Free/cheap first** → Expensive models (Google/Anthropic/OpenAI) only as last resort.

## Quick Start

1. **Config**: Project config at `.agent/model-router.yaml` (version-controlled, IDE-agnostic)
2. **Skill**: Global at `~/.agents/skills/model-router/` (available in any agent)
3. **Invoke**: `@model-router` in chat, optionally with prompt

## Configuration (Dec 2026 - Free/Cheap First)

### Tier Philosophy

| Tier                                                                              | Strategy              | Primary Model                           | Cost         |
| --------------------------------------------------------------------------------- | --------------------- | --------------------------------------- | ------------ |
| `simple` / `quick_qa`                                                             | **FREE first**        | `recursive/flint-latest:free`           | $0           |
| `medium_coding` / `debugging` / `testing` / `writing_docs`                        | **Cheap paid**        | `deepseek/deepseek-v4.1-flash-20261017` | ~$0.10/M in  |
| `complex_coding` / `refactoring` / `code_review` / `planning_design` / `research` | **Mid-cost**          | `z-ai/glm-5.3-20260826`                 | ~$0.70/M in  |
| `architect_organize`                                                              | **Frontier (opt-in)** | `anthropic/claude-opus-5.5`             | ~$15-75/M in |

### Detailed Tiers

#### FREE TIER (simple, quick_qa)

| Model                                   | Context | Best For                                        |
| --------------------------------------- | ------- | ----------------------------------------------- |
| `recursive/flint-latest:free`           | 262K    | **Primary** - Coding agent, multi-turn tool use |
| `recursive/flint-1.1:free`              | 262K    | Coding agent, bug fixes, features, tests        |
| `nvidia/nemotron-3-ultra:free`          | 128K    | General purpose, current model                  |
| `deepseek/deepseek-v4.1-flash-20261017` | 200K+   | Cheap paid fallback (~$0.10/M)                  |
| `z-ai/glm-5.3-flash-20260826`           | 1M      | Cheap paid fallback (~$0.10/M)                  |
| `minimax/minimax-m3.1-flash`            | 1M      | Cheap paid fallback (~$0.15/M)                  |

#### LOW-COST TIER (medium_coding, debugging, testing, writing_docs)

| Model                                   | Cost (in/out)   | Notes                                       |
| --------------------------------------- | --------------- | ------------------------------------------- |
| `deepseek/deepseek-v4.1-flash-20261017` | ~$0.10 / ~$0.60 | **Primary** - #1 by usage, excellent coding |
| `z-ai/glm-5.3-20260826`                 | ~$0.70 / ~$2.20 | Strong reasoning, 1M ctx                    |
| `minimax/minimax-m3.1-flash`            | ~$0.15 / ~$0.80 | Very cheap                                  |
| `qwen/qwen3.6-35b-a3b-20260415`         | ~$0.30 / ~$0.60 | MoE, good coding                            |
| `google/gemini-4-neon`                  | ~$3 / ~$15      | **EXPENSIVE** - last resort                 |
| `anthropic/claude-sonnet-5.5`           | ~$3 / ~$15      | **EXPENSIVE** - last resort                 |

#### MID-COST TIER (complex_coding, refactoring, code_review, planning_design, research)

| Model                                   | Cost (in/out)   | Notes                          |
| --------------------------------------- | --------------- | ------------------------------ |
| `z-ai/glm-5.3-20260826`                 | ~$0.70 / ~$2.20 | **Primary** - Strong reasoning |
| `stepfun/step-5`                        | ~$1 / ~$2.70    | Agentic, 27B active, 1M ctx    |
| `amazon/amazon-ergo`                    | ~$0.85 / ~$2.65 | Enterprise coding, 55B active  |
| `deepseek/deepseek-v4.1-flash-20261017` | ~$0.10 / ~$0.60 | Cheaper option                 |
| `google/gemini-4-carbon`                | ~$4 / ~$20      | **EXPENSIVE**                  |
| `anthropic/claude-fable-5.2`            | ~$3 / ~$15      | **EXPENSIVE**                  |
| `openai/gpt-6.1-sol` / `gpt-6.2-astra`  | ~$10 / ~$50     | **EXPENSIVE**                  |

#### FRONTIER TIER (architect_organize only)

| Model                        | Cost (in/out)   | Warning             |
| ---------------------------- | --------------- | ------------------- |
| `anthropic/claude-opus-5.5`  | ~$15 / ~$75     | ⚠ FRONTIER          |
| `google/gemini-4-carbon`     | ~$4 / ~$20      | ⚠ FRONTIER          |
| `openai/gpt-6.2-astra`       | ~$10 / ~$50     | ⚠ FRONTIER          |
| `anthropic/claude-fable-5.2` | ~$3 / ~$15      | ⚠ FRONTIER          |
| `z-ai/glm-5.3-20260826`      | ~$0.70 / ~$2.20 | Cheaper alternative |

### Category → Tier Mapping

Detected via: 1) Skill invocation → 2) AI classifier (`nemotron-3-ultra:free`) → 3) Keywords

### Frontier Models (Cost Warning)

All Google/Anthropic/OpenAI flagships trigger ⚠ warning:

- `anthropic/claude-opus-5.5`, `anthropic/claude-fable-5.2`, `anthropic/claude-sonnet-5.5`
- `openai/gpt-6-luna`, `openai/gpt-6.1-sol`, `openai/gpt-6.2-astra`, `openai/gpt-6.2-sol`
- `google/gemini-4-carbon`, `google/gemini-4-neon`

### Classifier Model

`nvidia/nemotron-3-ultra:free` - FREE, fast, current model.

## Usage Examples

```
@model-router "how to center a div?"           # FREE: recursive/flint-latest:free
@model-router "write a test for auth"          # CHEAP: deepseek/deepseek-v4.1-flash-20261017
@code-review                                   # MID: z-ai/glm-5.3-20260826
@model-router "design a distributed system"    # MID: z-ai/glm-5.3-20260826 (planning_design)
@codebase-design                               # FRONTIER: anthropic/claude-opus-5.5 (with ⚠ warning)
```

## Updating Config

Edit `.agent/model-router.yaml`:

- **Add free models** to top of fallbacks in `simple`/`quick_qa`
- **Reorder fallbacks** by cost (cheapest first)
- **Add `model_overrides`** for project-specific preferences
- **Update `frontier_models`** as new flagships release

## Cost Summary (Dec 2026 OpenRouter)

| Category      | Model                                   | Input $/1M | Output $/1M |
| ------------- | --------------------------------------- | ---------- | ----------- |
| **FREE**      | `recursive/flint-latest:free`           | $0         | $0          |
| **FREE**      | `nvidia/nemotron-3-ultra:free`          | $0         | $0          |
| **CHEAP**     | `deepseek/deepseek-v4.1-flash-20261017` | ~$0.10     | ~$0.60      |
| **CHEAP**     | `z-ai/glm-5.3-flash-20260826`           | ~$0.10     | ~$0.50      |
| **CHEAP**     | `minimax/minimax-m3.1-flash`            | ~$0.15     | ~$0.80      |
| **MID**       | `z-ai/glm-5.3-20260826`                 | ~$0.70     | ~$2.20      |
| **MID**       | `stepfun/step-5`                        | ~$1.00     | ~$2.70      |
| **MID**       | `amazon/amazon-ergo`                    | ~$0.85     | ~$2.65      |
| **EXPENSIVE** | `google/gemini-4-neon`                  | ~$3        | ~$15        |
| **EXPENSIVE** | `anthropic/claude-sonnet-5.5`           | ~$3        | ~$15        |
| **FRONTIER**  | `anthropic/claude-opus-5.5`             | ~$15       | ~$75        |
| **FRONTIER**  | `openai/gpt-6-luna`                     | ~$10       | ~$50        |

_Prices vary by provider. Free models have rate limits._

## Troubleshooting

**Config not found**: Ensure `.agent/model-router.yaml` in project root.

**Want different model**: Add `model_overrides` in config.

**Free model rate limited**: Falls back to next in list (cheap paid → expensive).
