---
title: "How does AI know when to stop generating?"
description: "Explains next-token prediction, sampling, and the four conditions that make an LLM stop generating: the EOS token, stop sequences, token limits and prompt constraints."
date: 2026-06-03
tags: ["ai", "llm"]
---

A few weeks back I was giving a workshop on AI fundamentals. We were working through how an LLM predicts the next token and all of it. I was asked a question: "how does it (the LLM) know when to *stop*?"

I didn't have a clean answer. Afterwards I went and actually dug into it, and it turns out the answer is more interesting than I expected: a combination of learned probability, special tokens, and system-level rules all working together.

So before going ahead, let's first understand it step by step: the core mechanism of how the next token is predicted. Then we'll understand how sampling works, and finally we'll answer our main question: <b>How does an LLM know when to stop generating tokens or stop generating a sentence?</b>


### The core mechanism: next-token prediction

At its most fundamental level, a Large Language Model (LLM) is a next-token prediction engine. It doesn't write a sentence; it predicts the most statistically likely next token based on all the tokens that came before it.

You may ask what is a Token? A token is a chunk of text, sometimes a whole word, sometimes a subword piece. "Unforgettable" might be split into "un", "forget", "table": three tokens for one word. When we say "next token," think of it as the next piece of text, not necessarily the next word. 

You can check the OpenAI's tokenizer site to see example of how tokenization in a model work.

Link: [Tokenizer](https://platform.openai.com/tokenizer)

The loop:

1. You give the model a prompt: "The cat sat on the..."
2. The model calculates a probability distribution over its entire vocabulary (tens of thousands of tokens).
3. It picks one token, not always the most probable one (more on that below).
4. It appends that token to the sequence and repeats from step 2.

This loop continues until a stopping condition is met.


### Visualizing the prediction loop

![LLM prediction loop diagram](/public/images/llm_prediction_loop.png)

### How sampling actually works

In practice, most systems don't just pick the single most likely token every time. That's called greedy decoding, and it tends to produce repetitive, flat output.

Instead, most inference systems sample from the top candidates using methods like:

1. top-k (i.e only consider the top 50 most probable tokens, then sample among them) or 
2. top-p / nucleus sampling (i.e consider the smallest set of tokens whose combined probability exceeds 0.9, then sample from that set).

A setting called temperature controls how spread out the sampling is. Low temperature (e.g., 0.2) keeps the model close to the highest-probability tokens (safer, more predictable). High temperature (e.g., 0.9) flattens the distribution, letting less probable tokens get picked more often (more varied, sometimes surprising).

Remember, Temperature doesn't affect *when* generation stops, only *what* gets generated along the way. The stopping mechanisms are completely separate.

### Stopping condition 1: the end-of-sequence (EOS) token

So, During training, the model sees thousands of examples of complete responses. At the end of each one, a special invisible token called the EOS token is placed. The model learns that after a complete thought, the statistically likely next token is `<EOS>`.

When the model generates this token during output inference, the system immediately halts generation. 

Also Remember, The `<EOS>` token is never shown to you; it's an internal signal. This is why the AI tends to stop at natural-sounding boundaries: it learned from training data where responses typically end.

### Stopping condition 2: stop sequences

Developers can configure stop sequences: specific strings that tell the inference engine to halt when they appear in the output.

In a chat system, the stop sequence might be `\nUser:`. If the model starts generating text as if the user is speaking next, the system cuts it off. API providers like OpenAI and Anthropic expose this as a parameter so developers can customize halting behavior for their specific use case.

### Stopping condition 3: maximum token limit

Every inference call has a hard cap on how many tokens it can produce (e.g., 4,096 tokens). If the model hasn't generated an EOS token and hasn't hit a stop sequence, the system forcibly stops at this limit.

This is a safety net against runaway generation. Sometimes you'll notice an AI response ending mid-sentence. That's usually the max token limit kicking in before the model found a natural stopping point.

### Stopping condition 4: prompt constraints

You can tell the AI when to stop through your prompt: "Summarize this in two sentences" or "Give me a one-word answer."

The model approximates these constraints through pattern matching learned during training, not by literally counting with a counter. Ask for "exactly 3 bullet points" and you'll usually get 3, but occasionally 4. It's best-effort, not a deterministic rule.

### One more thing to remember: RLHF and instruction tuning

[Raw base models](https://cloud.google.com/discover/what-are-foundation-models) are actually bad at knowing when to stop. They'll ramble, repeat themselves, or generate text until hitting the token limit.

What makes modern chat AI stop at appropriate lengths is <b>RLHF</b> (Reinforcement Learning from Human Feedback) and instruction tuning. During fine-tuning, human raters score responses, preferring concise answers for simple questions and longer answers for complex ones. 

The model learns to calibrate response length to the question and to generate the `<EOS>` token at appropriate points rather than continuing past usefulness.

This is why ChatGPT gives you a one-liner for "What's 2+2?" but a multi-paragraph explanation for "Explain quantum entanglement." The stopping behavior isn't just the `<EOS>` token's raw probability; it's shaped by human preference data.

### Lets Put it all together and Conclude this:

When the AI stops generating, one of these things happened:

| Mechanism | What triggers it | Who controls it |
|-----------|-----------------|-----------------|
| EOS token | Model predicts "end" as most likely next token | Learned from training data + RLHF |
| Stop sequences | Output contains a developer-defined string | Developer via API config |
| Max token limit | Output reaches the hard cap | Developer/platform setting |
| Prompt constraints | Model approximates user instructions | User (best-effort, not guaranteed) |

These are all mechanical signals, not understanding. The interesting part is that through enough training, they produce responses that feel complete anyway.
