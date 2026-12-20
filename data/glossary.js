// ─────────────────────────────────────────────────────────────
// Glossary. These terms are linked automatically in page text
// (first mention per page) and explained on hover / tap.
// match: the phrases to look for, longest first is not required.
// short: one or two sentences, shown in the pop-up.
// long:  optional extra paragraph for the glossary page.
// ─────────────────────────────────────────────────────────────

module.exports = [
  {
    id: "frontier",
    term: "Frontier model",
    match: ["frontier models", "frontier model", "frontier"],
    short: "The most capable closed models from the four labs leading general-purpose AI: Anthropic (Claude), Google (Gemini), OpenAI (GPT) and xAI (Grok). Used through an app or paid API; the weights stay private.",
    long: "There is no single official definition. Laws use training compute: the EU AI Act presumes 'systemic risk' above 10²⁵ operations, and California's SB 53 defines frontier models above 10²⁶. On this site, Frontier is an editorial category for the four leading labs' flagship lines, reviewed as the field changes.",
  },
  {
    id: "proprietary",
    term: "Proprietary model",
    match: ["proprietary models", "proprietary model", "proprietary"],
    short: "A closed model from a company outside the four frontier labs, for example Amazon Nova or Mistral Medium. Available only through the company's app or API.",
  },
  {
    id: "closed",
    term: "Closed model",
    match: ["closed models", "closed model", "closed-source", "closed"],
    short: "A model whose weights are not released. You can use it only through the company's app or API, and you can't run, inspect or modify it yourself.",
  },
  {
    id: "open-weight",
    term: "Open-weight model",
    match: ["open-weight models", "open-weight model", "open weights", "open-weight"],
    short: "A model whose trained weights you can download, run on your own hardware and fine-tune. The training data and full recipe are usually NOT released, so it isn't fully open-source.",
  },
  {
    id: "open-source",
    term: "Open-source model",
    match: ["open-source models", "open-source model", "open source", "open-source", "fully open"],
    short: "A model released with everything needed to study and rebuild it: weights, training data, training code and usually checkpoints, under an open licence.",
    long: "The Open Source Initiative's Open Source AI Definition (2024) asks for enough information about the training data for a skilled person to build a substantially equivalent system.",
  },
  {
    id: "weights",
    term: "Weights",
    match: ["weights"],
    short: "The billions of numbers a model learns during training. They are the model: whoever has the weights can run it. 'Releasing the weights' means publishing these files for download.",
  },
  {
    id: "parameters",
    term: "Parameters",
    match: ["parameters", "parameter"],
    short: "The individual numbers (weights) inside a model, counted in billions (B) or trillions (T). More parameters usually means more capable, but also more memory and compute to run.",
  },
  {
    id: "active-parameters",
    term: "Active parameters",
    match: ["active parameters", "active"],
    short: "In a mixture-of-experts model, the subset of parameters actually used for each word (token). '400B total, 17B active' means it stores 400B numbers but only computes with 17B at a time, so it runs fast for its size.",
  },
  {
    id: "moe",
    term: "Mixture-of-Experts (MoE)",
    match: ["mixture-of-experts", "mixture of experts", "MoE"],
    short: "A design where the model is split into many 'expert' sub-networks and only a few are used for each token. It gives big-model quality at small-model speed, though all experts must still fit in memory.",
  },
  {
    id: "dense",
    term: "Dense model",
    match: ["dense transformer", "dense"],
    short: "A model where every parameter is used for every token: the traditional design, as opposed to mixture-of-experts.",
  },
  {
    id: "context-window",
    term: "Context window",
    match: ["context windows", "context window", "context"],
    short: "How much text a model can take in at once, including your prompt, any documents and its own reply. Measured in tokens: 1M tokens is roughly 700,000 words.",
  },
  {
    id: "tokens",
    term: "Token",
    match: ["tokens", "token"],
    short: "The chunks of text a model reads and writes, roughly three-quarters of an English word on average. Prices and context windows are measured in tokens.",
  },
  {
    id: "licence",
    term: "Licence",
    match: ["licences", "licence", "license"],
    short: "The legal terms for using a model. Apache 2.0 and MIT are permissive (commercial use allowed). Custom licences like Llama's or Gemma's add conditions. Closed models have terms of service instead.",
  },
  {
    id: "apache",
    term: "Apache 2.0",
    match: ["Apache 2.0"],
    short: "A permissive open licence: you may use, modify and sell products built on the model, as long as you keep the licence notice. Includes a patent grant.",
  },
  {
    id: "mit",
    term: "MIT licence",
    match: ["MIT"],
    short: "One of the shortest, most permissive licences: do almost anything, including commercial use, as long as you keep the copyright notice.",
  },
  {
    id: "api",
    term: "API",
    match: ["API"],
    short: "Application Programming Interface: the way developers send requests to a model over the internet and get answers back, usually paying per token.",
  },
  {
    id: "fine-tuning",
    term: "Fine-tuning",
    match: ["fine-tuning", "fine-tune", "fine-tuned"],
    short: "Extra training on your own examples so a model gets better at a specific task or style. You need the weights (open-weight or open-source) to do it freely.",
  },
  {
    id: "quantisation",
    term: "Quantisation",
    match: ["quantisation", "quantised", "quantization", "Int4", "4-bit"],
    short: "Storing a model's weights with fewer bits (e.g. 4-bit instead of 16-bit) so it needs far less memory and runs on smaller hardware, at a small cost in quality.",
  },
  {
    id: "reasoning-model",
    term: "Reasoning model",
    match: ["reasoning models", "reasoning model", "thinking mode", "adaptive thinking"],
    short: "A model that works through a problem step by step ('thinks') before answering. Slower and costlier per answer, but much better at maths, code and multi-step tasks.",
  },
  {
    id: "multimodal",
    term: "Multimodal",
    match: ["multimodal", "modalities"],
    short: "Able to handle more than text, for example reading images, audio or video, or producing images.",
  },
  {
    id: "training-data",
    term: "Training data",
    match: ["training data"],
    short: "The text, code and other material a model learned from. Open-source models publish it; most others keep it private.",
  },
  {
    id: "checkpoints",
    term: "Checkpoints",
    match: ["checkpoints", "checkpoint"],
    short: "Saved snapshots of a model at points during training. Releasing them lets researchers study how a model learns.",
  },
  {
    id: "distillation",
    term: "Distillation",
    match: ["distilled", "distillation"],
    short: "Training a smaller model to imitate a bigger one, so you keep much of the quality in a model that's cheaper and faster to run.",
  },
  {
    id: "agent",
    term: "AI agent",
    match: ["agentic", "agents", "agent"],
    short: "An AI that carries out multi-step tasks on its own (calling tools, browsing, writing and running code) rather than just answering one question.",
  },
  {
    id: "llm",
    term: "Large language model (LLM)",
    match: ["large language models", "large language model", "LLMs", "LLM"],
    short: "An AI model trained on huge amounts of text to read and write language: answering questions, writing, coding, reasoning. ChatGPT, Claude and Gemini run on LLMs. Some also accept images or audio.",
    long: "Other kinds of AI model do different jobs: speech-to-text, text-to-speech, voice, image and video models. This site currently covers LLMs.",
  },
];
