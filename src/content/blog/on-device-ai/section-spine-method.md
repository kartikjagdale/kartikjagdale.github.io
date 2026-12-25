---
title: "The Section Spine: summarizing long scientific PDFs with a small on-device model"
description: "An engineering report on the section spine method: deterministic sentence extraction, five-facet summaries and extracted key terms for long PDFs on a phone."
date: 2026-09-11
tags: ["on-device-ai", "summarization", "llm"]
series:
  id: small-model-pdf-summaries
  order: 2
---

*An engineering report on replacing model-driven document reading with deterministic extraction, in an offline Android reader. This is the detailed companion to [the shorter post](/blogs/on-device-ai/summarizing-big-pdfs-on-a-small-model).*

## Abstract

Summarizing a 14,000 word research paper with a one-to-four billion parameter model on a phone CPU is bounded by arithmetic, not by prompting. At the measured throughput of the target device, roughly 35 tokens per second to read a prompt and 6 to write an answer, putting a whole paper through the model costs about fourteen minutes before it emits a word. The system described here took about twenty-three minutes per paper and returned a summary that mentioned none of the paper's mechanisms.

We report the diagnosis and the redesign. The diagnosis is that the failure was not model capability but input selection: the bounded single-call path fed the model 6 of 101 paragraphs of the Google File System paper, all of them from the document's first and last pages. The redesign replaces model-driven reading with deterministic extraction. A *section spine* lifts the opening and closing sentence of every section of the paper verbatim, in about 50 milliseconds, and one model call turns that into five named facets. Key-term extraction is likewise moved out of the model: candidates and their defining sentences are found by pattern matching, and one model call selects and phrases them.

On a five-paper corpus, estimated end-to-end cost falls from 15.6 to 32.5 minutes down to 4.3 to 5.0 minutes, while the text reaching the model rises from 3 to 13 paragraphs to 14 to 52 sections. The wall-clock figures are derived from measured throughput and are not yet verified on hardware.

---

## 1. Introduction

On-device language models are attractive for reading applications because they keep documents private and work offline. They are unattractive for summarization because summarization is the one task whose cost scales with the length of the input, and on-device inference is slow in exactly the way that punishes long inputs.

The gap in practice is not the one most discussions assume. Most treatments of "small model, long document" focus on the context window: the document does not fit, therefore chunk it. That framing leads naturally to map-reduce, and map-reduce on a phone is prohibitively slow. But the context window is not actually the binding constraint. Throughput is. Even a model with a large window cannot read 30,000 tokens on a phone CPU in acceptable time, so "make the window bigger" does not help, and "chunk it" only converts one long wait into several.

What has not been examined carefully in this setting is the third option: do not put the document through the model at all. Read it with deterministic text processing, which is effectively free, and spend the model's budget on a small selected input and a structured output. This report occupies that position. We describe the selection algorithm, the output schema, the term extraction, and what each is worth.

Our contributions are:

1. A measurement of where an existing, carefully engineered bounded-excerpt selector actually looks in a real paper, and a demonstration that it systematically misses the body of the document (§3).
2. A *section spine* selector that achieves whole-document coverage at fixed cost by lifting section-boundary sentences verbatim (§4.1).
3. A facet-conditioned output schema, replacing a free-form three-block summary, motivated by a published measurement that free-form generation nearly fails to state a paper's contribution at all (§4.2).
4. An extraction-first key-term pipeline that grounds every definition in a sentence from the source document (§4.3).
5. Estimated cost and coverage on a five-paper corpus, with an explicit statement of what is measured and what is derived (§5, §6).

---

## 2. Background: the device budget

Two throughput figures determine every design decision here. Both were measured on a Dimensity 9400 running arm64, CPU only, through llama.cpp via llama.rn.

| Phase | Rate | What it does |
|---|---|---|
| Prefill | ~35 tokens/sec | reads the prompt |
| Decode | ~6 tokens/sec | writes the answer, one token at a time |

Three consequences follow, and they are not obvious.

**An output token costs about six input tokens.** Prefill processes the prompt in parallel batches and is compute-bound. Decode emits one token at a time and is memory-bandwidth-bound. So the length of the answer is a first-class cost, comparable to the length of the question. A 400 token summary costs about 57 seconds of pure writing.

**Reading the document once is the dominant cost, and it is irreducible.** The Google File System paper is roughly 30,000 tokens under the app's deliberately pessimistic 3 characters per token estimate. At 35 tokens per second that is about fourteen minutes of prefill. No prompt, schema or sampling change affects this number. The only lever is how many document tokens reach the model at all.

**Sustained load makes it worse than linear.** The device throttles. Measured during a real sweep, prefill degraded to roughly half its initial rate once the phone reached Android thermal status 3. A design with eleven sequential model calls spends most of its time in the throttled regime; a design with one call does not enter it.

The chat model is loaded with a 4096 token context window by default, auto-sized up to a ceiling of 8192. After reserving 512 tokens for the answer and a few hundred for instructions, a single call can hold roughly 2,900 tokens of document text.

---

## 3. Diagnosis of the existing system

The system had two paths for producing a paper summary.

**Path A, full coverage.** Segment the document into context-sized pieces, run one model call per segment producing up to four one-sentence notes, persist them, then run one final call over all the notes to produce the summary. On the GFS paper this segments into eleven pieces.

**Path B, bounded excerpt.** Build one reading set that fits a single prompt, then make one call. The selector implemented Keshav's three-pass heuristic: title, abstract, introduction, a list of section headings, and the conclusion.

### 3.1 Method of diagnosis

Rather than reason about the selectors, we ran them. We reconstructed the app's real ingestion path outside the app: the PDF geometry segmenter, the clean-text builder, the block parser and the reading-set builder, all imported directly from the codebase, over five canonical papers downloaded as PDFs. This measures what the shipped code actually selects, not what its documentation claims.

### 3.2 Result: the bounded path reads the document's two ends

| Paper | Paragraphs selected | Total paragraphs | Share of characters |
|---|---|---|---|
| Google File System | 6 | 101 | 8.9% |
| Raft | 3 | 108 | 7.5% |
| Attention Is All You Need | 11 | 135 | 12.9% |
| ResNet | 13 | 92 | 15.0% |
| Bitcoin | 4 | 34 | 21.8% |

On GFS the selection was: the abstract in full; the first paragraph of the introduction, truncated mid-sentence; a list of 40 heading strings, itself truncated mid-heading; and the first paragraph of the conclusion.

The failure is now visible. Every mechanism the paper is known for lives in the body, and the body was not selected. The model never saw the 64 MB chunk size, the single-master architecture, leases, atomic record append, the consistency model, the operation log, or any measurement. It could only paraphrase the abstract, which is what it did.

Two structural reasons compound this. Papers with long single-paragraph introductions, like GFS and Raft, fare worst, because "the first paragraph of the introduction" consumes the whole introduction budget. And the heading list, which consumed about 18% of the budget, spent it on strings like "Categories and Subject Descriptors" and "Table 1", then ran out before reaching the interesting later sections.

### 3.3 Result: the full-coverage path is correct and unaffordable

On GFS, Path A segments into eleven calls. Each costs roughly 2,800 tokens of prefill plus 192 tokens of decode, about 110 seconds. The total, with the final reduce, is about 23 minutes. A whole-document sweep was separately measured at 23 minutes on the target device, which corroborates the estimate.

Worse, the final step compresses eleven segments of notes into three blocks of at most 60 words. Most of what those eleven calls produced is discarded at the last step.

### 3.4 The real defect

The output contract was smaller than the paper's information content, and the input selection was positional rather than distributed. Neither is a model capability problem. Both are selection problems, and selection is free.

---

## 4. Method

The redesign has one organizing rule: **anything that can be decided by counting, matching or slicing happens before the model is loaded, and never inside a loop.**

![The pipeline, free work in green and model work in blue](/public/images/slm-pipeline.svg)

### 4.1 The section spine

Given the paper's clean text, the spine is built as follows.

**Step 1, recover sections.** Parse the clean text into blocks, classifying short standalone lines with no terminal punctuation as headings. Group into sections, each being a heading plus the prose beneath it.

**Step 2, drop apparatus.** Remove sections whose heading matches back matter (references, bibliography, acknowledgements, appendix, funding, author information) and sections whose heading is an apparatus label rather than an argument (figure and table captions, "Categories and Subject Descriptors", "Keywords"). Both matter: on GFS, 12 of the 70 recovered "headings" are captions or front-matter labels. Also drop the pre-first-heading preamble when an explicit "Abstract" heading exists elsewhere, because in that case the preamble is the title and author block.

**Step 3, split into sentences.** A hand-written scanner, deliberately avoiding lookbehind assertions because the JavaScript engine on device does not reliably support them. A terminator ends a sentence only when followed by whitespace and then a character that can open one, and only when the preceding token is not an abbreviation, an initial, or the leading digits of a decimal. This keeps `1 MB or more.` whole and does not split `e.g. the master` or `64.5 MB`.

**Step 4, reject debris.** PDF extraction leaves figure legends, table rows and author lines inside section bodies. The discriminating test is terminal punctuation, not word-shape ratios: a GFS figure legend scores 0.78 on any "looks like words" measure and a table row scores 1.00, because table cells are words. What none of them have is a full stop. A secondary floor on the count of ordinary lowercase tokens catches title-cased runs that happen to end in a period.

**Step 5, select.** Per section, by role:

| Role | Sentences taken |
|---|---|
| Abstract | first 4 |
| Introduction | first 3 and last 2 |
| Conclusion | first 4 |
| Every other section | first 1 and last 1 |

The three anchors get more because that is where a paper states its own claim. Every other section gets the boundary pair, following HipoRank's boundary function (§7).

**Step 6, fit the budget.** The spine must fit the reduce call's prompt. It is trimmed in a fixed order, each stage running only while the rendered output still exceeds the budget:

1. Drop closing sentences from unanchored sections, deepest heading level first, then latest in the document. A sub-subsection's last line is the most dispensable thing in a spine.
2. Clip every sentence to 280, then 220, then 170 characters, on a word boundary.
3. Drop whole unanchored sections, again deepest and latest first.
4. Clip to 130, then 100 characters. A backstop that an ordinary paper should never reach.

The three anchors are never dropped at any stage. The budget is measured against the *rendered* output using the same renderer that will build the prompt, so it is exact rather than an estimate of punctuation overhead.

The whole procedure is pure string work and runs in about 50 milliseconds on a 14,000 word paper.

**Fallback.** The spine returns nothing when the document has fewer than two recoverable headings, when neither an introduction nor a conclusion is identifiable, or when fewer than four sections carry usable prose. The caller then uses the old bounded excerpt. On the five-paper corpus this fallback never fired, but a scanned or single-column PDF will trigger it.

### 4.2 Facet-conditioned output

The summary prompt asks for five named slots rather than a free-form synthesis:

- *The problem*: what the paper says was wrong or missing before this work
- *The contribution*: what this paper introduces that did not exist before
- *How it works*: the mechanism, concretely
- *What they measured*: the results and numbers reported
- *Limits and assumptions*: what the paper says it assumes or does not handle

Each body is capped at 45 words. Five slots at 45 words is approximately the same decode cost as the three slots at 60 words it replaces, because the cost is total words written, not the number of headings.

The output is constrained by a JSON schema compiled to a sampler grammar, with the slot names as an enum, so the model physically cannot emit a name outside the set. Minimum items is 1, not 5: a paper that states no limitations should render four blocks rather than an invented fifth, and the instructions say so explicitly.

The instructions deliberately contain no request to be accurate. See §7.

### 4.3 Extraction-first key terms

The glossary pass previously made three model calls over salience-selected excerpts, asking the model to both find and define terms. It now makes one call over extracted candidates.

**Candidate generation** runs over the same body sections the spine uses, which is what keeps bibliography and acknowledgement phrases out.

*Abbreviation pairs* are extracted with the Schwartz-Hearst algorithm. For each parenthesised short form, take a window of preceding words bounded by the shorter of `|SF| + 5` and `|SF| * 2`, then find the **shortest** suffix of that window whose characters match the short form in order, with the short form's first character beginning a word. Taking the longest window instead returns "trained on the Wall Street Journal" for `(WSJ)`, which is a sentence tail rather than a noun phrase. Function words and stray tokens are trimmed from both ends. A pair is kept only if the short form is used at least three times, which drops abbreviations introduced once as a citation aside.

*Phrase candidates* are all runs of one to four content words occurring at least four times, scored with C-value: `log2(length + 1) × (frequency − mean frequency of longer candidates containing it)`, multiplied by a length bonus. The length bonus is necessary and the reason is concrete: "chunk" occurs 177 times in GFS and "chunk handle" eight, so raw frequency buries the specific term the glossary is for.

**Evidence** is then found for each candidate: the shortest sentence in the document matching a definitional pattern ("we call X", "X is a", "each X", "X, which"), falling back to the shortest sentence merely containing the term. Author lines, identified by an address marker or a footnote dagger, are excluded from evidence entirely, because a definition drawn from a byline is confidently wrong rather than merely unhelpful.

**Selection** is the model's job. Sixteen candidates and their evidence sentences, about 600 to 900 prompt tokens, with one instruction: choose at most eight, write each definition from its evidence sentence, and leave out any term whose sentence does not explain it. The prompt states that several candidates are not real terms, so dropping them reads as the task rather than as failure.

The division of labour is the design. Extraction is tuned for recall and has only fair precision. The model is the precision stage. Choosing among sixteen offered phrases is a judgement, which small models do adequately; recalling what a term means is a retrieval task, which they do badly.

If extraction yields fewer than eight candidates, or the model returns an empty selection, the system falls back to the old three-call sweep.

### 4.4 Two sampling changes

Temperature is set to 0, down from 0.3. Any instruction asking the model to be accurate was removed. Both are justified in §7.

---

## 5. Evaluation

### 5.1 Setup

Five widely-read papers as PDFs: Google File System, Raft, Attention Is All You Need, ResNet, Bitcoin. Each processed through the app's real extraction and selection code. Wall-clock figures are computed from the measured device rates in §2, at 3.5 characters per token.

This is not a summarization benchmark. There is no reference summary, no ROUGE score of our own output and no human evaluation. What is measured is coverage and cost, which is what the redesign targets.

### 5.2 Coverage

| Paper | Before, paragraphs read | After, sections reached |
|---|---|---|
| Google File System | 6 of 101 | 52 |
| Raft | 3 of 108 | 21 |
| Attention Is All You Need | 11 of 135 | 24 |
| ResNet | 13 of 92 | 20 |
| Bitcoin | 4 of 34 | 14 |

The share of characters is similar in both columns, between 6% and 22%. The redesign does not read more of the paper. It reads a comparable amount, distributed across every section rather than concentrated at the two ends.

### 5.3 Cost

| Paper | Skim before | Skim after | Terms before | Terms after | Total before | Total after |
|---|---|---|---|---|---|---|
| Google File System | 22.8 min | 3.1 min | 7.6 min | 1.9 min | 30.4 min | 5.0 min |
| Raft | 24.9 min | 2.9 min | 7.6 min | 1.9 min | 32.5 min | 4.9 min |
| ResNet | 14.3 min | 2.5 min | 7.6 min | 1.8 min | 21.9 min | 4.4 min |
| Attention Is All You Need | 12.2 min | 3.1 min | 7.6 min | 1.9 min | 19.8 min | 5.0 min |
| Bitcoin | 8.0 min | 2.4 min | 7.6 min | 1.9 min | 15.6 min | 4.3 min |

Model calls per paper fall from 14 to 21, down to exactly 2.

### 5.4 Qualitative check

The spine's output on GFS, read directly, names: the single master and chunkserver architecture; the chunk size as a key design parameter; the three types of metadata; the operation log; the relaxed consistency model; leases and mutation order; the decoupling of data flow from control flow; atomic record append; snapshots; namespace locking; replica placement; garbage collection; stale replica detection; fast recovery; master replication; checksums; and the measurement sections. The previous selection named none of these.

### 5.5 Regression testing

Each behavioural claim has a test that was verified to fail when the corresponding implementation is reverted, rather than merely to pass. Checked this way: the boundary rule (reverting to first-sentence-only fails the test), verbatim lifting (introducing a paraphrase fails it), and budget sizing (substituting the smaller reading cap changes the section count from 43 to 37 and fails it).

An earlier version of the budget test did not discriminate: it compared prompt lengths at a 4096 token window, where the two candidate budgets differ by only 6% and instruction overhead swamps the difference. It was rewritten to compare section counts at 8192 tokens, where the budgets genuinely diverge.

---

## 6. Limitations and threats to validity

**The wall-clock numbers are derived, not stopwatched.** They are computed from measured prefill and decode rates. The "before" column is corroborated by an independent 23 minute device measurement of a whole-paper sweep; the "after" column has no such corroboration yet. Device verification is pending.

**The corpus is five papers, all well-known CS papers in two-column conference format.** Selection behaviour on a single-column preprint, a mathematics paper dense with displayed equations, or a scanned document is untested. A 253 page anthology we examined separately exceeds the PDF geometry extraction page limit entirely and recovers no headings at all, which would force the fallback path.

**No output quality measurement.** We measure what reaches the model, not what comes out. The claim that better input produces a better summary rests on the cited literature and on reading the selected text, not on scoring our own summaries.

**Extraction precision is only fair.** Without a background corpus to compute inverse document frequency against, the top sixteen candidates on GFS include "disk space", "write rate" and "read". The design absorbs this by making the model the selection stage, but a shipped frequency table would raise precision and has not been built.

**The spine inherits the source's vagueness.** Where a section opens with a weak sentence, the spine carries that weakness forward. A model summarizing the full section might have done better. This is the central trade and it is not free.

**The fallback path is untested at scale.** It never fired on the corpus, which means it is also the least exercised code in the change.

---

## 7. Related work and what we took from it

**Keshav's three-pass reading method** frames the first pass as title, abstract, introduction, section headings and conclusion. The previous selector implemented this faithfully. Our finding is not that the framing is wrong but that it is incomplete for a machine: a human doing Keshav's first pass also *skims the section bodies*, which the heading list does not substitute for.

**HipoRank** ([Dong, Mircea and Cheung, EACL 2021](https://aclanthology.org/2021.eacl-main.93/)) is the direct source of §4.1's selection rule. Their Table 6, on the PubMed validation set, ablates the positional function: lead bias scores 37.43 ROUGE-1, no positional function 40.66, and their section-boundary function 43.42. The paper states plainly that "using the wrong positional function hurts the model's performance when comparing no positional function with lead bias function". We take two things: prefer section boundaries, and never weight by absolute document position.

**FacetSum** ([Meng et al., ACL 2021](https://arxiv.org/abs/2106.00130)) motivates §4.2. Their Table 3, full-paper source, ROUGE-L, compares unstructured generation against facet-conditioned generation: Purpose 41.21 against 42.55, Method 20.53 against 28.07, Findings 14.33 against 28.98, and the contribution facet 5.07 against 28.70. The last figure is the argument. An unstructured prompt does not describe a paper's contribution poorly; it very nearly does not describe it at all. Their density analysis also supports the §4.1 quota table: purpose content is skewed to the opening, findings to the close, method roughly uniform.

**Schwartz and Hearst** (PSB 2003) is the abbreviation matcher, reported at 96% precision and 82% recall with no training data. It is the highest precision per line of code in the whole pipeline.

**C-value** (Frantzi, Ananiadou and Mima, 2000) is the phrase ranking, with the modification described in §4.3.

**Boudin, Mougard and Cram** (COLING WNUT 2016) measured that restricting keyphrase extraction input to title, headings, abstract, introduction, background and conclusion *improves* F1 over using the full text, across every extractor tested. This is independent support for the general shape of the approach.

**Peters and Chin-Yee** ([arXiv 2504.00025](https://arxiv.org/abs/2504.00025)) is the source of both sampling changes in §4.4. Across ten models and 4,900 summaries of scientific research, summaries generated at temperature 0 were 76% less likely to contain generalized conclusions than at 0.7. Separately, prompts that explicitly asked models to avoid inaccuracy *increased* overgeneralization in every tested model, and their recommendations section warns about "potential backfire effects of accuracy prompts". We set temperature to 0 and removed accuracy instructions accordingly.

**On small-model faithfulness**, reported unfaithfulness rates for 1B-class models on news summarization sit in the 64 to 83 percent range, against 17 to 30 percent for 8B models. Scientific text is harder than news. This is the strongest argument for making the notes verbatim rather than generated.

**On definition extraction**, the SciDef benchmark reports a best score of 0.397 with sixteen models and automated prompt optimization over definitions from 75 academic papers. If large models do that poorly, asking a model this size to define terms from memory is the wrong assignment.

---

## 8. Discussion and conclusion

The result generalizes past this app in one specific way. The instinct when a document does not fit a model is to make the model read it in pieces. On hardware where inference is expensive, that instinct is backwards. The question to ask first is not "how do I feed the whole document to the model" but "how much of this document does the model actually need to see, and what can I compute without it".

For scientific papers the answer turns out to be unusually favourable, because the genre is written to be skimmed. Sections open by stating their subject and close by stating their result. That structure is machine-detectable and the sentences carrying it are already written. A summarizer that finds them is doing recognition, which is cheap, rather than generation, which is not.

The cost of the redesign is honest and worth restating: quoted sentences cannot interpret, and where a paper's own sentences are weak the summary inherits that weakness. We judged that acceptable because verbatim text cannot be unfaithful, and because the measured unfaithfulness of small models on this kind of text is high enough that removing them from the reading step is a quality improvement rather than only a cost saving.

What remains is verification. Every number in §5.3 is derived from throughput measurements rather than observed end to end, and the redesign has not yet run on a phone. Until it does, the honest claim is narrower than the table suggests: the model call count falls from fourteen-to-twenty-one to two, the text reaching the model covers every section of the paper rather than its first and last pages, and the arithmetic says the wait should fall accordingly.

---

## References

1. Dong, Y., Mircea, A., Cheung, J. C. K. *Discourse-Aware Unsupervised Summarization of Long Scientific Documents.* EACL 2021. [aclanthology.org/2021.eacl-main.93](https://aclanthology.org/2021.eacl-main.93/)
2. Meng, R. et al. *Bringing Structure into Summaries: a Faceted Summarization Dataset for Long Scientific Documents.* ACL 2021. [arXiv:2106.00130](https://arxiv.org/abs/2106.00130)
3. Peters, U., Chin-Yee, B. *Generalization Bias in Large Language Model Summarization of Scientific Research.* Royal Society Open Science. [arXiv:2504.00025](https://arxiv.org/abs/2504.00025)
4. Schwartz, A. S., Hearst, M. A. *A Simple Algorithm for Identifying Abbreviation Definitions in Biomedical Text.* PSB 2003. [psb.stanford.edu](https://psb.stanford.edu/psb-online/proceedings/psb03/schwartz.pdf)
5. Frantzi, K., Ananiadou, S., Mima, H. *Automatic recognition of multi-word terms: the C-value/NC-value method.* International Journal on Digital Libraries, 2000.
6. Boudin, F., Mougard, H., Cram, D. *How Document Pre-processing affects Keyphrase Extraction Performance.* COLING WNUT 2016. [arXiv:1610.07809](https://arxiv.org/abs/1610.07809)
7. Keshav, S. *How to Read a Paper.* ACM SIGCOMM Computer Communication Review, 2007.
8. Ghemawat, S., Gobioff, H., Leung, S.-T. *The Google File System.* SOSP 2003.
9. Zhang, H. et al. *Extractive Summarization via ChatGPT for Faithful Summary Generation.* [arXiv:2304.04193](https://arxiv.org/abs/2304.04193)
10. Chang, Y. et al. *BooookScore: A systematic exploration of book-length summarization in the era of LLMs.* ICLR 2024. [arXiv:2310.00785](https://arxiv.org/abs/2310.00785)
