// Use cases for the "Choose a model" page (Decide section) and the site search.
// Each pick names a model family (slug from models.js) and, optionally, the
// version to use. Picks follow each model's stated strengths and the facts on
// its page (price, size, context, licence): VibeThinking does not run its own
// benchmark tests, so keep "why" to facts a reader can check on the model page.
module.exports = [
  {
    slug: "coding", title: "Coding", ask: "Write, fix and review code",
    picks: [
      { m: "claude", v: "Opus 5.6 or Sonnet 5.6", why: "Coding and agents are what Anthropic lists first; Sonnet costs half as much." },
      { m: "gpt", v: "GPT-6.3 Astra or GPT-6.2 Sol", why: "OpenAI's flagship for complex coding; Sol for everyday work at scale." },
      { m: "grok", v: "Grok 4.7", why: "Coding and agents at a lower price than the other frontier flagships." },
    ],
    open: [
      { m: "deepseek", v: "V4-Pro or V4-Flash", why: "Strong at reasoning and code, MIT licence." },
      { m: "glm", v: "GLM-5.4", why: "Built for agents and coding, MIT licence." },
    ],
  },
  {
    slug: "everyday", title: "Everyday assistant", ask: "Questions, writing, summaries and advice in a chat app",
    picks: [
      { m: "gpt", v: "ChatGPT", why: "The most widely used chat app, with the GPT family behind it." },
      { m: "claude", v: "Claude.ai", why: "Strong at writing and long documents." },
      { m: "gemini", v: "Gemini app", why: "Built into Google's apps, good with files, video and audio." },
    ],
    note: "All three have free plans; the top versions need a paid plan.",
  },
  {
    slug: "cheapest-api", title: "Cheapest API", ask: "High-volume jobs where cost per request matters most",
    picks: [
      { m: "gpt", v: "GPT-6 Luna", why: "$0.10 / $0.50 per million input / output tokens." },
      { m: "claude", v: "Haiku 5.5", why: "From $0.10 / $0.50 per million tokens, built for fast, high-volume jobs." },
      { m: "mistral-medium", v: "Mistral Medium", why: "$0.40 / $2 at launch, a low-cost option from Europe." },
    ],
    open: [
      { m: "deepseek", v: "V4-Flash", why: "Free to download; DeepSeek's own API is also known for low prices." },
    ],
  },
  {
    slug: "long-documents", title: "Long documents", ask: "Read whole reports, contracts, books or codebases at once",
    picks: [
      { m: "claude", v: "any tier", why: "Reads up to 1M tokens, roughly 700,000 words." },
      { m: "gemini", v: "any tier", why: "1M-token context, and it also takes video, audio and documents." },
      { m: "gpt", v: "any tier", why: "1.05M-token context." },
    ],
    open: [
      { m: "llama", v: "Llama 4 Scout", why: "Up to 10M tokens, the longest context on the site, and you can run it yourself." },
    ],
  },
  {
    slug: "hard-reasoning", title: "Hardest reasoning", ask: "Maths, science, strategy and multi-step problems",
    picks: [
      { m: "claude", v: "Fable 5.2", why: "Anthropic's top tier, for the hardest reasoning and long-running agents." },
      { m: "gpt", v: "GPT-6.3 Astra", why: "OpenAI's flagship for complex reasoning." },
      { m: "gemini", v: "Gemini Carbon", why: "Google's most capable reasoning model." },
    ],
    open: [
      { m: "deepseek", v: "V4-Pro", why: "DeepSeek's strongest model, free to download (needs a large GPU cluster)." },
      { m: "phi", v: "Phi-4-reasoning-vision-15B", why: "Step-by-step reasoning small enough for a laptop GPU." },
    ],
  },
  {
    slug: "agents", title: "AI agents and automation", ask: "Let the AI use tools and carry out multi-step tasks on its own",
    picks: [
      { m: "claude", v: "Fable 5.2 or Opus 5.6", why: "Built for long-running agents and coding." },
      { m: "gpt", v: "GPT-6.2 Sol", why: "For coding and agents at scale." },
      { m: "gemini", v: "Gemini Helium", why: "For high-volume work and parallel sub-agents." },
    ],
    open: [
      { m: "kimi", v: "Kimi K3", why: "Built for agentic tool use and long tasks." },
      { m: "glm", v: "GLM-5.4", why: "Agents, coding and reasoning, MIT licence." },
    ],
  },
  {
    slug: "laptop", title: "Run on a laptop", ask: "Use AI offline, on your own computer, for free",
    picks: [
      { m: "gpt-oss", v: "gpt-oss-20b", why: "Runs offline with 16GB of memory." },
      { m: "gemma", v: "Gemma 4 E4B", why: "Made for laptops and small devices; takes images too." },
      { m: "phi", v: "Phi-4", why: "Strong maths and reasoning for its size; laptop GPU or Mac." },
    ],
    note: "Use a free app such as Ollama or LM Studio to download and run them. See the guide to running AI locally.",
  },
  {
    slug: "phone", title: "Phones and small devices", ask: "AI that runs on a phone or small gadget",
    picks: [
      { m: "gemma", v: "Gemma 4 E2B or E4B", why: "About 2B and 4B effective size, made for phones." },
      { m: "smollm", v: "SmolLM3 3B", why: "3B model that runs on a laptop or phone, fully open-source." },
    ],
  },
  {
    slug: "private", title: "Private, self-hosted for a business", ask: "Keep company data on your own servers",
    picks: [
      { m: "gpt-oss", v: "gpt-oss-120b", why: "Runs on one 80GB GPU, Apache 2.0 licence." },
      { m: "mistral-small", v: "Mistral Small 4", why: "Chat, reasoning and coding in one model, Apache 2.0." },
      { m: "qwen", v: "Qwen4-35B-A3B", why: "Fits a single GPU, Apache 2.0, strong in many languages." },
    ],
    note: "Check each licence before commercial use; Llama and Kimi add their own conditions.",
  },
  {
    slug: "images-video", title: "Images, video and audio", ask: "Ask about photos, documents, videos or recordings",
    picks: [
      { m: "gemini", v: "any tier", why: "Takes video, audio and documents as input." },
      { m: "amazon-nova", v: "Nova 2", why: "Document and video understanding on AWS." },
    ],
    open: [
      { m: "qwen", v: "Qwen4-35B-A3B", why: "Text, image and video input, free to download." },
      { m: "gemma", v: "Gemma 4", why: "Multimodal on a single GPU." },
    ],
  },
  {
    slug: "languages", title: "Indian and other languages", ask: "Work in languages other than English",
    picks: [
      { m: "sarvam", v: "Sarvam 105B or 30B", why: "Built for Indian languages; powers the Indus assistant." },
      { m: "mistral-small", v: "Mistral Small 4", why: "Strong in European languages." },
      { m: "qwen", v: "Qwen4", why: "Multilingual, from Alibaba." },
    ],
  },
  {
    slug: "research", title: "Research and learning", ask: "Study how AI models are trained, or teach it",
    picks: [
      { m: "olmo", v: "Olmo 3", why: "Fully open: weights, training data and code, for reproducible research." },
      { m: "pythia", v: "Pythia suite", why: "Models of many sizes trained the same way, for comparisons." },
      { m: "smollm", v: "SmolLM3 3B", why: "Small and fully open, good for learning to train LLMs." },
    ],
  },
];
