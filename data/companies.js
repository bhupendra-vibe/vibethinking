// ─────────────────────────────────────────────────────────────
// Companies / labs behind the models.
// Each model in models.js points here with `company: "<id>"`.
// country: where the company is headquartered / originated.
// code:    ISO country code, shown as a small tag.
// url:     the company's own official website.
// ─────────────────────────────────────────────────────────────

module.exports = {
  anthropic: {
    name: "Anthropic", country: "United States", code: "US", hq: "San Francisco",
    url: "https://www.anthropic.com",
    about: "AI safety company founded in 2021 by former OpenAI researchers. Makes the Claude family of models.",
  },
  openai: {
    name: "OpenAI", country: "United States", code: "US", hq: "San Francisco",
    url: "https://openai.com",
    about: "Research lab founded in 2015. Makes the GPT models and ChatGPT, and released the open-weight gpt-oss models in 2025.",
  },
  google: {
    name: "Google DeepMind", country: "United Kingdom / United States", code: "UK · US", hq: "London (lab), Mountain View (parent: Google)",
    url: "https://deepmind.google",
    about: "Google's AI lab, formed in 2023 by merging London-based DeepMind with Google Brain. Makes the Gemini (closed) and Gemma (open-weight) models.",
  },
  xai: {
    name: "xAI", country: "United States", code: "US", hq: "Palo Alto / Memphis",
    url: "https://x.ai",
    about: "AI company founded by Elon Musk in 2023. Makes the Grok models, built into X (Twitter).",
  },
  meta: {
    name: "Meta", country: "United States", code: "US", hq: "Menlo Park",
    url: "https://ai.meta.com",
    about: "Parent company of Facebook, Instagram and WhatsApp. Makes the open-weight Llama models.",
  },
  amazon: {
    name: "Amazon", country: "United States", code: "US", hq: "Seattle",
    url: "https://aws.amazon.com/ai/generative-ai/nova/",
    about: "Builds the Nova family of models, sold through its AWS cloud (Amazon Bedrock).",
  },
  microsoft: {
    name: "Microsoft", country: "United States", code: "US", hq: "Redmond",
    url: "https://www.microsoft.com/en-us/ai",
    about: "Major OpenAI partner that also builds its own models, including the small open-weight Phi family.",
  },
  mistral: {
    name: "Mistral AI", country: "France", code: "FR", hq: "Paris",
    url: "https://mistral.ai",
    about: "Europe's best-known AI lab, founded in 2023. Releases both open-weight models and closed commercial ones.",
  },
  deepseek: {
    name: "DeepSeek", country: "China", code: "CN", hq: "Hangzhou",
    url: "https://www.deepseek.com",
    about: "Chinese lab backed by the hedge fund High-Flyer. Known for efficient, MIT-licensed open-weight models.",
  },
  alibaba: {
    name: "Alibaba (Qwen)", country: "China", code: "CN", hq: "Hangzhou",
    url: "https://qwenlm.github.io",
    about: "Alibaba Cloud's Qwen team releases one of the largest families of open-weight models, plus closed Qwen-Max models.",
  },
  moonshot: {
    name: "Moonshot AI", country: "China", code: "CN", hq: "Beijing",
    url: "https://www.moonshot.ai",
    about: "Chinese start-up behind the Kimi assistant and the open-weight Kimi K2 models.",
  },
  zai: {
    name: "Z.ai (Zhipu AI)", country: "China", code: "CN", hq: "Beijing",
    url: "https://z.ai",
    about: "Spun out of Tsinghua University research. Makes the GLM family of models.",
  },
  ai2: {
    name: "Allen Institute for AI (Ai2)", country: "United States", code: "US", hq: "Seattle",
    url: "https://allenai.org",
    about: "Non-profit research institute founded by Microsoft co-founder Paul Allen. Releases fully open models (OLMo) with their data and code.",
  },
  huggingface: {
    name: "Hugging Face", country: "United States / France", code: "US · FR", hq: "New York (founded by French entrepreneurs)",
    url: "https://huggingface.co",
    about: "The main hub for sharing open models and datasets. Also trains fully open small models (SmolLM).",
  },
  sarvam: {
    name: "Sarvam AI", country: "India", code: "IN", hq: "Bengaluru",
    url: "https://www.sarvam.ai",
    about: "Bengaluru start-up building AI for Indian languages. Trains its models from scratch in India on compute from the government's IndiaAI Mission.",
  },
  eleutherai: {
    name: "EleutherAI", country: "United States", code: "US", hq: "Non-profit research collective",
    url: "https://www.eleuther.ai",
    about: "Grassroots non-profit research group that pioneered openly released language models and datasets (The Pile).",
  },
};
