---
title: "Summarizing a 15-page paper on a phone, without the 20 minute wait"
description: "How an offline Android reader summarizes long papers on a small model by selecting section boundary sentences in code instead of having the model read the whole document."
date: 2026-09-11
tags: ["on-device-ai", "summarization", "llm"]
series:
  id: small-model-pdf-summaries
  order: 1
---

I have been building Kapila, an offline reader for arXiv papers and saved articles. Everything runs on the phone. No server, no API key, no network call once the paper is downloaded. The model is a small one, somewhere between one and four billion parameters depending on what the phone can hold, quantized to four bits, running on the CPU.

The reading part worked fine. The summarizing part did not.

If you gave it something like the [Google File System paper](https://static.googleusercontent.com/media/research.google.com/en//archive/gfs-sosp2003.pdf), a 15 page, 14,000 word systems paper, you would tap Summarize and wait about twenty minutes. At the end you would get three short paragraphs that could have been written by someone who read only the abstract. No mention of 64 MB chunks, no master and chunkservers, no leases, no atomic record append. All the things GFS is actually famous for were simply absent.

Twenty minutes for that is not a slow feature. It is a broken one.

This post is about what was actually wrong, and the strategy we used to fix it. The short version: we stopped asking the model to read the paper.

### First, the arithmetic that makes this hard

Two numbers govern everything on a phone.

Reading the prompt happens at roughly 35 tokens per second. Writing the answer happens at roughly 6 tokens per second. Both measured on a mid-range Android chip, CPU only.

That second number is the one people miss. Writing is about six times more expensive per token than reading. An output token costs about as much as six input tokens.

Now put the GFS paper against that. It is about 30,000 tokens. Pushing all of it through the model once costs roughly fourteen minutes of reading, before the model produces a single word of output.

![Cost of reading a paper with the model versus reading a chosen slice](/public/images/slm-cost-model.svg)

There is no clever prompt that beats this. If your design says "the model reads the document", you have already bought the twenty minutes. So the design has to say something else.

### What the old approach did, and why it failed twice

The old system had two paths and both were wrong in different directions.

**Path one: read everything.** Chop the paper into eleven chunks, send each to the model, get four bullet points back per chunk, then send all forty-four bullets back to the model and ask for a summary. That is the classic map-reduce summarization pattern. It genuinely covers the whole paper. It also costs eleven model calls plus a reduce, which is where the twenty minutes came from. And then it compresses forty-four bullets into three paragraphs of sixty words, so most of what it paid for is thrown away at the last step.

**Path two: read a bounded excerpt.** Pick a smart slice of the paper that fits one prompt: the abstract, the introduction, the section headings, the conclusion. One model call, about two minutes. Much better on time.

I measured what path two actually selected on GFS. It read six paragraphs out of 101.

![What the model actually read of the GFS paper, before and after](/public/images/slm-problem-coverage.svg)

Specifically: the whole abstract, the first paragraph of the introduction cut off mid-sentence, a list of forty heading names that was itself cut off mid-heading, and the first paragraph of the conclusion.

Look at what is missing. The entire body of the paper. The architecture section, the consistency model, leases, record append, the operation log, every measurement. The model was being asked to explain GFS while being shown the front cover and the back cover.

That is the whole bug. It was never that the model was too small to understand the paper. It was that the paper was never shown to it.

### The idea: read all of it, but not with the model

Here is the reframe that fixed it.

A paper is not an undifferentiated blob of text. It is written in sections, and each section opens by telling you what it is about. "A GFS cluster consists of a single master and multiple chunkservers." "GFS provides an atomic append operation called record append." "The operation log contains a historical record of critical metadata changes."

Those sentences are already summaries. The author wrote them. We do not need a language model to produce them, we just need to find them and pick them up.

So: read the entire document with plain string processing, which is free, and spend the expensive model on a small, carefully chosen slice.

### Strategy 1: the section spine

For every section of the paper, take its first sentence and its last sentence, verbatim. Nothing else.

![The first and last sentence of a section](/public/images/slm-boundary-rule.svg)

Why first and last, rather than the first two, or the most "important-looking" ones? Because there is a paper that measured exactly this question.

HipoRank ([Dong, Mircea and Cheung, EACL 2021](https://aclanthology.org/2021.eacl-main.93/)) tested sentence selection on long scientific documents. Their ablation, on the PubMed validation set, compares three ways of using position:

| How position is used | ROUGE-1 |
|---|---|
| Naive lead bias, favour the start of the document | 37.43 |
| No position at all, pure centrality | 40.66 |
| Section boundaries, first and last of each section | **43.42** |

The bottom row is the winner. But the interesting row is the top one. Favouring the beginning of the *document* scores worse than ignoring position entirely. That is exactly what the old excerpt builder was doing, and it is measurably worse than doing nothing.

Position matters, but only *within* a section. No sentence gets preferred for being early in the paper.

On GFS this turns 14,000 words into about 8,700 characters covering 52 sections. It runs in about 50 milliseconds. It fits in one prompt with room to spare.

### Strategy 2: ask for named slots, not a summary

The second problem was the output shape. The old prompt asked for three blocks: "What this paper says", "Key point", "Why it matters". A model can fill all three by paraphrasing the abstract and never once say what the paper contributed.

This is also measured. FacetSum ([Meng et al., ACL 2021](https://arxiv.org/abs/2106.00130)) compared generating a free-form summary against generating one named facet at a time. Same model, same input, ROUGE-L:

| What is being written | Free-form | Facet-conditioned |
|---|---|---|
| Purpose | 41.21 | 42.55 |
| Method | 20.53 | 28.07 |
| Findings | 14.33 | 28.98 |
| **Value, the contribution** | **5.07** | **28.70** |

Read the last row twice. Asked for an unstructured summary, the model scores 5.07 on the paper's contribution. It does not merely describe the contribution badly. It very nearly does not describe it at all.

So we replaced three vague headings with five specific ones:

- The problem
- The contribution
- How it works
- What they measured
- Limits and assumptions

Five slots instead of three costs nothing extra, because the cost is the total number of words written, not the number of headings you split them across. Five slots at 45 words each is the same amount of writing as three at 60.

The model is also told it may leave a slot out. A paper that states no limitations should produce four blocks, not an invented fifth.

### Strategy 3: get the glossary by extraction, not recall

The app also has a key terms view. It used to cost three more model calls, about seven and a half minutes, and it asked the model to define terms out of its own memory.

That is the worst possible job for a small model. SciDef, a 2026 benchmark, threw sixteen models and automated prompt optimization at extracting definitions from academic papers and topped out at 0.397. If large models do that badly, a 1.7B model on a phone will do worse.

So we flipped it. Classic term extraction finds candidate phrases across the whole paper: abbreviation pairs using the Schwartz-Hearst algorithm (`Mixture of Experts (MoE)`), plus repeated noun phrases scored with C-value. Then, for each candidate, we find the sentence *in the paper* that defines it, using patterns like "X is a", "which we call X", "each X".

The model gets sixteen candidates, each with its own evidence sentence, and one instruction: pick the eight that matter and write each definition from the sentence given.

The division of labour is the point. Searching and recalling are what small models are bad at. Choosing among sixteen offered phrases is a judgement, and they hold up fine at that.

![The full pipeline, free work in green and model work in blue](/public/images/slm-pipeline.svg)

### What it costs now

Same five papers, same measured throughput. Skim plus Terms, end to end:

| Paper | Before | After |
|---|---|---|
| Google File System | 30.4 min | 5.0 min |
| Raft | 32.5 min | 4.9 min |
| ResNet | 21.9 min | 4.4 min |
| Attention Is All You Need | 19.8 min | 5.0 min |
| Bitcoin | 15.6 min | 4.3 min |

And the summary is now built from 52 sections of GFS instead of 6 paragraphs.

One honest caveat on that table. The "before" number is corroborated by a real device measurement, a whole-paper sweep that took 23 minutes on a Dimensity 9400. The "after" numbers are projected from measured prefill and decode rates, not yet stopwatched on hardware. That verification is still pending.

### Two things that came free

While reading the research I found two changes that cost nothing and are worth stealing.

**Set the temperature to zero.** Peters and Chin-Yee measured ten models across 4,900 summaries of scientific research ([arXiv 2504.00025](https://arxiv.org/abs/2504.00025)). At temperature 0, summaries containing overgeneralized conclusions were 76% less likely than at 0.7. Overgeneralization is the specific failure mode here: turning "improved throughput 12% on our benchmark" into "improves performance". Every word of the broader claim is plausible, which is what makes it dangerous.

**Do not tell the model to be accurate.** The same study tested a prompt that explicitly asked models to avoid inaccuracies. It made things worse, consistently, in every model. Their own recommendation section warns about "potential backfire effects of accuracy prompts". We removed any such phrasing.

### What we gave up

This is a trade, not a free win, and it is worth naming what is on the other side.

The old notes were *written* about each chunk, so they could say what a chunk meant. The spine can only quote what a section said. Where a section's opening sentence is vague, the spine carries that vagueness forward. A model summarizing that chunk might have done better.

We took the trade because a sentence lifted verbatim cannot be unfaithful, and because a 1B-class model writes unfaithful summaries of ordinary news 64 to 83 percent of the time. A systems paper is harder than news. Removing the model from the reading step removes the pass's largest source of error, not just its cost.

There is a second, smaller loss. The old approach worked on any document. The spine needs recoverable section headings. When a PDF does not have them, we fall back to the old bounded excerpt, which is still the weaker path. It just is not the default any more.

### The one-line version

If a model is expensive, do not spend it on work that counting can do.

Reading the whole document is counting work. Choosing which eight of sixteen phrases matter is model work. Getting that split right was worth more than any amount of prompt tuning.

If you want the detailed version, with the full method, the measurements and the failure cases, it is in [the next post](/blogs/on-device-ai/section-spine-method).
