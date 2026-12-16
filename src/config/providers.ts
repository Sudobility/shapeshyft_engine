/**
 * LLM Provider and Model Configuration
 *
 * This configuration is served via API endpoints so it can be updated
 * without requiring frontend package updates.
 *
 * ## Supported Providers
 *
 * Catalog verified against provider documentation on 2026-08-18; pricing
 * re-verified against each provider's pricing page on 2026-09-14.
 *
 * - **openai**: GPT-5.6 (Sol/Terra/Luna), GPT-5.5, GPT-5.4, GPT-5, GPT-4.1, GPT-4o; GPT Image 2.5 (flare/sunburst), GPT Image 2
 * - **anthropic**: Claude Fable 5, Opus 5, Sonnet 5, Haiku 4.5 (+ Opus 4.8/4.7/4.6, Sonnet 4.6)
 * - **gemini**: Gemini 3.7/3.6/3.5/3.1 and 2.5, Nano Banana image models, Veo 3.1 video
 * - **mistral**: Mistral Large 3, Medium 3.5, Small 4, Ministral 3, Codestral
 * - **cohere**: Command A+, Command A (reasoning/vision/translate), Command R
 * - **groq**: GPT-OSS, Qwen3.6, MiniMax M2.7, Compound, Whisper
 * - **xai**: Grok 4.6, 4.5, 4.3, Grok 4.20 variants, Grok Build
 * - **deepseek**: DeepSeek V4.1 Flash and V4 Pro
 * - **perplexity**: Sonar models with live web search grounding
 * - **lm_studio**: Local LLM server (LM Studio or any OpenAI-compatible endpoint)
 * - **openrouter**: OpenRouter, an OpenAI-compatible router. Model ids are
 *   free-form `vendor/model`; pricing is looked up by the part after the slash
 *   (the vendor's own id), since OpenRouter passes vendor prices through.
 * - **jev**: TypeSafe AI's Jev, a "System One" model. Text-only, no free-form
 *   generation -- see the Jev section below before assuming it behaves like
 *   the providers above.
 *
 * Image-generation providers (output images, not text/structured JSON; an
 * endpoint is compatible only when its output schema declares an image field).
 * Their real API calls live in each product's image-provider wrapper (e.g.
 * shapeshyft_api/src/image-provider.ts), not in the engine adapters; the engine
 * returns an image-only stub from createLLMProvider and prices per generated
 * image via `imageOutput`:
 * - **bytedance**: ByteDance Seedream 4/4.5/5 and SeedEdit (BytePlus ModelArk)
 * - **bfl**: Black Forest Labs FLUX1.1, Kontext, FLUX.2, FLUX 3 (async submit/poll)
 * - **ideogram**: Ideogram 3.0 (text rendering)
 * - **recraft**: Recraft V3 raster and vector (SVG)
 * - **stability**: Stable Image Ultra/Core and Stable Diffusion 3.5
 *
 * ## Keeping this current
 *
 * Model lineups turn over every few weeks and retired IDs fail at the provider,
 * not here -- `MODEL_CAPABILITIES` and `MODEL_PRICING` fall back to permissive
 * defaults for anything unknown, so a stale entry surfaces as a runtime error in
 * a user's endpoint. When updating, work from each provider's own model and
 * pricing pages (linked above each section below), and check the provider's
 * deprecation page for retirements: Groq retired `llama-3.3-70b-versatile` and
 * `llama-3.1-8b-instant` on 2026-08-16, and both were listed here until then.
 *
 * Pricing is in **cents per 1M tokens** (image per image, audio/video per minute).
 * `estimateUsageCost` (`lib/cost-estimation.ts`) prices a call from these rates
 * plus the optional refinements on `ModelPricing`: cached and audio input,
 * long-context tiers, peak hours, and per-request and per-search fees. A rate a
 * provider does not publish is left out rather than guessed.
 *
 * ## LM Studio Model Identifiers
 *
 * LM Studio uses the OpenAI-compatible API format. When specifying models:
 *
 * - **API requests** use just the model name (e.g., `"qwen2.5-vl-7b-instruct"`)
 * - **Downloading models** uses publisher/name format (e.g., `lmstudio-community/Qwen2.5-VL-7B-Instruct-GGUF`)
 *
 * The model identifier in API requests matches what's returned by `GET /v1/models`.
 * Example response:
 * ```json
 * { "id": "qwen2.5-vl-7b-instruct", "object": "model" }
 * ```
 *
 * To discover available models on a running LM Studio server:
 * ```bash
 * curl http://localhost:1234/v1/models
 * ```
 *
 * For multi-variant models, you can specify quantization with `@`:
 * ```
 * google/gemma-3-12b@q3_k_l
 * google/gemma-3-12b@4bit
 * ```
 *
 * ## Vision Models
 *
 * Vision-capable models can process images in addition to text:
 * - Qwen2.5-VL series: Excellent object recognition, 128k context window
 * - Gemma 3 series: Google's multimodal models
 * - GLM-4V: Optimized for local deployment
 * - Pixtral: Mistral's vision model
 * - olmOCR: Specialized for OCR tasks
 * - Janus-Pro: Visual QA and scene interpretation
 *
 * Note: Vision models are not optimal for text-only tasks. For text-only
 * workloads, use dedicated text models like Qwen3 or Mistral.
 *
 * @see https://lmstudio.ai/docs/developer/openai-compat
 * @see https://lmstudio.ai/docs/developer/openai-compat/models
 *
 * ## Jev (TypeSafe AI)
 *
 * Jev does not generate free-form text or arbitrary JSON: it answers
 * pre-declared Choice (pick one of up to 255 options), Score (a 2-10 level
 * ordered rubric), or Noul (yes/no probability) questions, evaluated in
 * parallel. `services/llm/jev.ts` maps an endpoint's `outputSchema` onto these
 * primitives one top-level property at a time:
 *
 * - `{ type: "boolean" }` -> Noul
 * - `{ type: "string", enum: [...] }` -> Choice (enum values become options)
 * - `{ type: "string", enum: [...], "x-jev-kind": "score" }` -> Score (the
 *   enum, in order, becomes the rubric's levels from low to high)
 *
 * Any other field shape (free text, numbers, arrays, nested objects) is
 * incompatible with Jev and fails with a validation error naming the field --
 * there is no fallback that stringifies or guesses at unsupported types.
 * Confirmed against https://docs.typesafe.ai on 2026-09-23; verify against the
 * same docs before trusting model IDs or pricing here after that date, since
 * TypeSafe shipped this model days before that verification and jev-1.13 was
 * still described as having "rough edges".
 *
 * @see https://docs.typesafe.ai/api.md
 * @see https://docs.typesafe.ai/primitives.md
 */

import {
  AUDIO_OPERATIONS,
  type LlmProvider,
  type ModelCapabilities,
  type ModelPricing,
  type ProviderConfig,
} from "../types/index.js";

// =============================================================================
// Provider Configuration
// =============================================================================

export const PROVIDERS: ProviderConfig[] = [
  {
    id: "openai",
    name: "OpenAI",
    description:
      "GPT-5.6 (Sol, Terra, Luna), GPT-5.5, GPT-5.4, GPT-4.1 models; GPT Image 2.5 / 2 image generation",
    allowsCustomModel: false,
    defaultModel: "gpt-5.6-terra",
    requiresEndpointUrl: false,
  },
  {
    id: "anthropic",
    name: "Anthropic",
    description: "Claude Fable 5, Opus 5, Sonnet 5, Haiku 4.5 models",
    allowsCustomModel: false,
    defaultModel: "claude-sonnet-5",
    requiresEndpointUrl: false,
  },
  {
    id: "gemini",
    name: "Google Gemini",
    description:
      "Gemini 3.7, 3.6, 3.5, 3.1 and 2.5 models, plus Nano Banana image models",
    allowsCustomModel: false,
    defaultModel: "gemini-3.7-flash",
    requiresEndpointUrl: false,
  },
  {
    id: "mistral",
    name: "Mistral AI",
    description:
      "Mistral Large 3, Medium 3.5, Small 4, Ministral 3, Codestral models",
    allowsCustomModel: false,
    defaultModel: "mistral-medium-latest",
    requiresEndpointUrl: false,
  },
  {
    id: "cohere",
    name: "Cohere",
    description: "Command A+, Command A, Command R models",
    allowsCustomModel: false,
    defaultModel: "command-a-plus-05-2026",
    requiresEndpointUrl: false,
  },
  {
    id: "groq",
    name: "Groq",
    description:
      "Fast inference with GPT-OSS, Qwen, MiniMax, Compound, and Whisper",
    allowsCustomModel: false,
    defaultModel: "openai/gpt-oss-120b",
    requiresEndpointUrl: false,
  },
  {
    id: "xai",
    name: "xAI",
    description:
      "Grok 4.6, 4.5, 4.3 and Grok Build models; Grok Imagine image generation",
    allowsCustomModel: false,
    defaultModel: "grok-4.6",
    requiresEndpointUrl: false,
  },
  {
    id: "deepseek",
    name: "DeepSeek",
    description: "DeepSeek V4.1 Flash and V4 Pro models",
    allowsCustomModel: false,
    defaultModel: "deepseek-flash",
    requiresEndpointUrl: false,
  },
  {
    id: "perplexity",
    name: "Perplexity",
    description: "Sonar models with live web search grounding",
    allowsCustomModel: false,
    defaultModel: "sonar",
    requiresEndpointUrl: false,
  },
  {
    id: "lm_studio",
    name: "LM Studio / Custom",
    description: "Local LLM server or custom OpenAI-compatible endpoint",
    allowsCustomModel: true,
    defaultModel: "qwen3-8b",
    requiresEndpointUrl: true,
  },
  {
    id: "jev",
    name: "Jev (TypeSafe AI)",
    description:
      "Structured decisions (Choice/Score/Noul), not free-form text -- only endpoints whose fields are booleans or enums are compatible",
    allowsCustomModel: false,
    defaultModel: "jev-latest",
    requiresEndpointUrl: false,
  },
  {
    id: "openrouter",
    name: "OpenRouter",
    description:
      "One OpenAI-compatible API in front of many vendors; any vendor/model id OpenRouter lists",
    allowsCustomModel: true,
    defaultModel: "openai/gpt-5.6-terra",
    requiresEndpointUrl: false,
  },
  // Image-generation providers. These generate images rather than text, so an
  // endpoint is compatible only when its output schema declares image output.
  {
    id: "bytedance",
    name: "ByteDance Seedream",
    description:
      "Seedream 4/4.5/5 and SeedEdit image generation via BytePlus ModelArk",
    allowsCustomModel: false,
    defaultModel: "seedream-4-0-250828",
    requiresEndpointUrl: false,
  },
  {
    id: "bfl",
    name: "Black Forest Labs (FLUX)",
    description:
      "FLUX1.1, FLUX.1 Kontext, FLUX.2 and FLUX 3 image generation and editing",
    allowsCustomModel: false,
    defaultModel: "flux-pro-1.1",
    requiresEndpointUrl: false,
  },
  {
    id: "ideogram",
    name: "Ideogram",
    description:
      "Ideogram 3.0 image generation with best-in-class text rendering",
    allowsCustomModel: false,
    defaultModel: "ideogram-3",
    requiresEndpointUrl: false,
  },
  {
    id: "recraft",
    name: "Recraft",
    description: "Recraft V3 raster and vector (SVG) image generation",
    allowsCustomModel: false,
    defaultModel: "recraftv3",
    requiresEndpointUrl: false,
  },
  {
    id: "stability",
    name: "Stability AI",
    description:
      "Stable Image Ultra/Core and Stable Diffusion 3.5 image generation",
    allowsCustomModel: false,
    defaultModel: "stable-image-core",
    requiresEndpointUrl: false,
  },
  {
    id: "fal",
    name: "fal.ai",
    description:
      "Image aggregator: one API in front of Flux, SDXL, Qwen-Image, Seedream, Luma and more",
    allowsCustomModel: true,
    defaultModel: "fal-ai/flux/dev",
    requiresEndpointUrl: false,
  },
  {
    id: "leonardo",
    name: "Leonardo.ai",
    description:
      "Lucid Origin, Phoenix and Flux image generation with character consistency",
    allowsCustomModel: false,
    defaultModel: "lucid-origin",
    requiresEndpointUrl: false,
  },
  {
    id: "luma",
    name: "Luma AI",
    description: "Photon and Photon Flash image generation",
    allowsCustomModel: false,
    defaultModel: "photon-1",
    requiresEndpointUrl: false,
  },
  {
    id: "alibaba",
    name: "Alibaba Qwen-Image",
    description: "Qwen-Image text-to-image via Alibaba Cloud Model Studio",
    allowsCustomModel: false,
    defaultModel: "qwen-image-2.0",
    requiresEndpointUrl: false,
  },
  {
    id: "runway",
    name: "Runway",
    description: "Gen-4 image generation (text-to-image and reference images)",
    allowsCustomModel: false,
    defaultModel: "gen4_image",
    requiresEndpointUrl: false,
  },
  {
    id: "kling",
    name: "Kling (Kuaishou)",
    description: "Kling text-to-video generation",
    allowsCustomModel: false,
    defaultModel: "kling-2.6",
    requiresEndpointUrl: false,
  },
  {
    id: "minimax",
    name: "MiniMax Hailuo",
    description: "Hailuo text-to-video generation",
    allowsCustomModel: false,
    defaultModel: "MiniMax-Hailuo-02",
    requiresEndpointUrl: false,
  },
  {
    id: "pika",
    name: "Pika",
    description:
      "Multi-vendor video gateway; the model is a vendor/model/function operation slug",
    allowsCustomModel: true,
    defaultModel: "pika/pika-2.5/text-to-video",
    requiresEndpointUrl: false,
  },
  {
    id: "deepgram",
    name: "Deepgram",
    description: "File transcription and speech synthesis",
    allowsCustomModel: false,
    defaultModel: "nova-3",
    requiresEndpointUrl: false,
  },
  {
    id: "self_hosted_audio",
    name: "Self-hosted audio",
    description: "Model server at the configured endpoint URL",
    allowsCustomModel: false,
    defaultModel: "openai/whisper-large-v3-turbo",
    requiresEndpointUrl: true,
  },
  {
    id: "elevenlabs",
    name: "ElevenLabs",
    description: "Speech synthesis, sound effects, and music generation",
    allowsCustomModel: false,
    defaultModel: "eleven_multilingual_v2",
    requiresEndpointUrl: false,
  },
];

// =============================================================================
// Models per Provider
// =============================================================================

export const PROVIDER_MODELS: Record<LlmProvider, string[]> = {
  openai: [
    ...Object.keys(AUDIO_OPERATIONS.openai ?? {}),
    "gpt-6.3-astra",
    // GPT-5.6 family (July 2026) - 1.05M context
    "gpt-5.6-sol",
    "gpt-5.6-terra",
    "gpt-5.6-luna",
    // GPT-5.5 / 5.4
    "gpt-5.5",
    "gpt-5.4",
    "gpt-5.4-mini",
    "gpt-5.4-nano",
    // GPT-5
    "gpt-5",
    "gpt-5-mini",
    "gpt-5-nano",
    // GPT-4 family
    "gpt-4.1",
    "gpt-4.1-mini",
    "gpt-4.1-nano",
    "gpt-4o",
    "gpt-4o-mini",
    // Images API generation and editing models.
    "gpt-image-2.6-sunburst",
    "gpt-image-2.6-flare",
    "gpt-image-2.5-sunburst",
    "gpt-image-2.5-flare",
    "gpt-image-2",
  ],
  anthropic: [
    // Current generation
    "claude-fable-5",
    "claude-opus-5",
    "claude-sonnet-5",
    "claude-haiku-4-5",
    // Still available, superseded
    "claude-opus-4-8",
    "claude-opus-4-7",
    "claude-opus-4-6",
    "claude-sonnet-4-6",
    "claude-opus-4-5-20251101",
    "claude-sonnet-4-5-20250929",
  ],
  gemini: [
    ...Object.keys(AUDIO_OPERATIONS.gemini ?? {}),
    // Gemini 3 series (stable)
    "gemini-3.7-flash",
    "gemini-3.6-flash",
    "gemini-3.5-flash",
    "gemini-3.5-flash-lite",
    "gemini-3.1-flash-lite",
    // Preview
    "gemini-3.1-pro-preview",
    "gemini-3-flash-preview",
    // Image generation (Nano Banana)
    "gemini-nano-banana-3",
    "gemini-nano-banana-2.1",
    "gemini-3.1-flash-image",
    "gemini-3.1-flash-lite-image",
    "gemini-3-pro-image",
    // Gemini 2.5 series
    "gemini-2.5-pro",
    "gemini-2.5-flash",
    "gemini-2.5-flash-lite",
    "gemini-2.5-flash-image",
    "gemini-2.5-flash-native-audio-preview-12-2025",
    // Video generation
    "veo-3.1-generate-preview",
    "veo-3.1-lite-generate-preview",
  ],
  mistral: [
    ...Object.keys(AUDIO_OPERATIONS.mistral ?? {}),
    "mistral-large-latest",
    "mistral-large-2512",
    "mistral-medium-latest",
    "mistral-small-latest",
    "mistral-small-2603",
    "ministral-14b-2512",
    "ministral-8b-2512",
    "ministral-3b-2512",
    "codestral-latest",
    "codestral-2508",
    // No OCR model: Mistral serves OCR only at /v1/ocr, never chat completions.
  ],
  cohere: [
    "command-a-plus-05-2026",
    "command-a-03-2025",
    "command-a-reasoning-08-2025",
    "command-a-vision-07-2025",
    "command-a-translate-08-2025",
    "command-r7b-12-2024",
    "command-r-plus-08-2024",
    "command-r-08-2024",
  ],
  groq: [
    "openai/gpt-oss-120b",
    "openai/gpt-oss-20b",
    "qwen/qwen3.6-27b",
    "minimaxai/minimax-m2.7",
    "groq/compound",
    "groq/compound-mini",
    // Audio transcription (two-stage pipeline with transcription_extraction_model)
    "whisper-large-v3",
    "whisper-large-v3-turbo",
  ],
  xai: [
    "grok-4.6",
    "grok-4.5",
    "grok-4.3",
    "grok-4.20-0309-reasoning",
    "grok-4.20-0309-non-reasoning",
    "grok-4.20-multi-agent-0309",
    "grok-build-0.1",
    // Image generation (Grok Imagine) -- https://docs.x.ai
    "grok-imagine-image-2.0",
    "grok-imagine-image",
  ],
  deepseek: [
    "deepseek-flash", // V4.1 Flash (2026-09-10)
    "deepseek-v4-pro",
    // Retired V4 Flash ID; DeepSeek currently serves it with V4.1 Flash
    "deepseek-v4-flash",
  ],
  perplexity: [
    "sonar",
    "sonar-pro",
    "sonar-pro-search",
    "sonar-reasoning-pro",
    "sonar-deep-research",
  ],
  /**
   * LM Studio Model Identifiers
   *
   * IMPORTANT: LM Studio API uses just the model name as the identifier, NOT the
   * full publisher/model path used for downloading models.
   *
   * - Download format: `lmstudio-community/Qwen2.5-VL-7B-Instruct-GGUF`
   * - API request format: `qwen2.5-vl-7b-instruct`
   *
   * These identifiers match what's returned by `GET /v1/models` on your LM Studio server.
   * If you have different models loaded, you can use `allowsCustomModel: true` to enter
   * any model name, or query your server directly: `curl http://localhost:1234/v1/models`
   *
   * Multi-model loading: LM Studio supports loading multiple models simultaneously
   * (since v0.2.17). You can have both text and vision models loaded at once.
   */
  lm_studio: [
    // -------------------------------------------------------------------------
    // Text Models - Use for text-only tasks (faster, lower memory)
    // -------------------------------------------------------------------------
    "qwen3-8b", // Qwen3 8B - excellent general purpose
    "qwen3-14b", // Qwen3 14B - better reasoning
    "qwen3-30b-a3b", // Qwen3 30B MoE (3B active) - efficiency sweet spot
    "qwen2.5-coder-14b-instruct", // Code-specialized
    "mistral-7b-instruct-v0.3", // Fast, good for simple tasks
    "deepseek-r1-distill-qwen-7b", // Reasoning-focused
    // -------------------------------------------------------------------------
    // Vision Models - Process images + text (higher memory, slower)
    // -------------------------------------------------------------------------
    // Google Gemma 3 - state-of-the-art multimodal from Google
    "gemma-3-4b-it", // Lightweight vision
    "gemma-3-12b-it", // Balanced
    "gemma-3-27b-it", // Best quality
    // Qwen2.5-VL - excellent object recognition, 128k context window
    "qwen2.5-vl-3b-instruct", // Lightweight
    "qwen2.5-vl-7b-instruct", // Recommended for most use cases
    "qwen2.5-vl-32b-instruct", // High quality
    "qwen2.5-vl-72b-instruct", // Best quality (requires significant VRAM)
    // Other vision models
    "glm-4v-9b", // GLM-4V - optimized for local deployment
    "pixtral-12b-2409", // Mistral's vision model
    "olmocr-2-7b-1025", // olmOCR 2 - specialized for OCR (Oct 2025)
    "janus-pro-7b", // DeepSeek Janus-Pro - visual QA, scene interpretation
  ],
  // Jev (TypeSafe AI) -- https://docs.typesafe.ai/models
  // Aliases move when a new release ships; jev-1.13.0 pins the current one.
  jev: ["jev-latest", "jev-preview", "jev-1.13.0"],
  // OpenRouter -- https://openrouter.ai/models. Suggestions only: any
  // `vendor/model` id it lists is accepted (allowsCustomModel).
  openrouter: [
    "openai/gpt-5.6-terra",
    "anthropic/claude-sonnet-5",
    "deepseek/deepseek-v4-pro",
  ],
  // ByteDance Seedream -- https://docs.byteplus.com/docs/en/modelark/model-list
  // BytePlus (international) model IDs; Volcano Ark (China) prefixes `doubao-`.
  bytedance: [
    "dola-seedream-5-5-261028", // Seedream 5.5
    "dola-seedream-5-0-pro-260628", // Seedream 5.0 Pro
    "dola-seedream-5-0-flash-260915", // Seedream 5.0 Flash
    "seedream-5-0-lite-260128", // Seedream 5.0 Lite
    "seedream-4-5-251128", // Seedream 4.5
    "seedream-4-0-250828", // Seedream 4.0
    "seededit-3-0-i2i-250628", // SeedEdit 3.0 (image-to-image edit)
  ],
  // Black Forest Labs FLUX -- https://docs.bfl.ai/api-reference
  bfl: [
    "flux-pro-1.1", // FLUX1.1 [pro]
    "flux-pro-1.1-ultra", // FLUX1.1 [pro] Ultra
    "flux-dev", // FLUX.1 [dev]
    "flux-kontext-pro", // FLUX.1 Kontext [pro] (edit)
    "flux-kontext-max", // FLUX.1 Kontext [max] (edit)
    "flux-2-pro", // FLUX.2 [pro]
    "flux-3-image", // FLUX 3
  ],
  // Ideogram -- https://developer.ideogram.ai/v2. `-turbo`/`-quality` map onto
  // the API's rendering_speed; all three hit the ideogram-3 endpoint.
  ideogram: ["ideogram-3", "ideogram-3-turbo", "ideogram-3-quality"],
  // Recraft -- https://www.recraft.ai/docs/api-reference
  recraft: [
    "recraftv4_1",
    "recraftv4_1_flash_v2",
    "recraftv4_1_pro",
    "recraftv4_1_vector",
    "recraftv4_1_pro_vector",
    "recraftv4_1_utility",
    "recraftv4_1_utility_pro",
    "recraftv4_1_utility_vector",
    "recraftv4_1_utility_pro_vector",
    "recraftv3",
    "recraftv3_vector",
    "recraftv2",
  ],
  // Stability AI -- https://docs.stability.ai/api-reference. ultra/core are
  // their own endpoints; sd3.5-* hit /sd3 with a model field.
  stability: [
    "stable-image-ultra",
    "stable-image-core",
    "sd3.5-large",
    "sd3.5-large-turbo",
    "sd3.5-medium",
  ],
  // fal.ai aggregator -- https://fal.ai/models. Suggestions only; any fal
  // `owner/app[/path]` id is accepted (allowsCustomModel).
  fal: [
    ...Object.keys(AUDIO_OPERATIONS.fal ?? {}),
    "fal-ai/flux/dev",
    "fal-ai/flux/schnell",
    "fal-ai/flux-pro/v1.1",
    "fal-ai/fast-sdxl",
    "fal-ai/recraft/v3/text-to-image",
    "fal-ai/ideogram/v3",
    "fal-ai/qwen-image",
    "fal-ai/bytedance/seedream/v4/text-to-image",
    "fal-ai/luma-photon",
  ],
  // Leonardo.ai -- https://docs.leonardo.ai. Friendly ids mapped to modelId UUIDs.
  leonardo: [
    "lucid-origin",
    "lucid-realism",
    "phoenix-1.0",
    "flux-dev",
    "flux-schnell",
  ],
  // Luma Photon -- https://docs.lumalabs.ai (text-to-image only; refs need public URLs)
  luma: ["photon-1", "photon-flash-1"],
  // Alibaba Qwen-Image -- https://help.aliyun.com/en/model-studio (synchronous)
  alibaba: ["qwen-image-3.0-pro", "qwen-image-2.0"],
  // Runway Gen-4 -- https://docs.dev.runwayml.com (gen4_image_turbo needs a reference)
  runway: ["gen4_image", "gen4_image_turbo"],
  // Kling (Kuaishou) video -- https://kling.ai/document-api (model id in URL path)
  kling: ["kling-2.6", "kling-2.5-turbo", "kling-4.0", "kling-4.0-flash"],
  // MiniMax Hailuo video -- https://platform.minimax.io
  minimax: [
    "MiniMax-Hailuo-2.3",
    "MiniMax-Hailuo-02",
    "T2V-01-Director",
    "T2V-01",
  ],
  // Pika video gateway -- https://dev.pika.art. Any vendor/model/function slug
  // (allowsCustomModel); these are suggestions pulled live from its catalog.
  pika: ["pika/pika-2.5/text-to-video", "pika/pika-2.5/image-to-video"],
  // ElevenLabs text-to-speech -- https://elevenlabs.io/docs
  deepgram: Object.keys(AUDIO_OPERATIONS.deepgram ?? {}),
  self_hosted_audio: Object.keys(AUDIO_OPERATIONS.self_hosted_audio ?? {}),
  elevenlabs: [
    ...Object.keys(AUDIO_OPERATIONS.elevenlabs ?? {}),
    "music_v2_5",
    "eleven_text_to_sound_v3",
    "eleven_multilingual_v2",
    "eleven_v4",
    "eleven_v3",
    "eleven_flash_v2_5",
  ],
};

// =============================================================================
// Model Capabilities
// =============================================================================

export const MODEL_CAPABILITIES: Record<string, ModelCapabilities> = {
  // OpenAI — https://developers.openai.com/api/docs/models
  "gpt-6.3-astra": {
    visionInput: true,
    audioInput: false,
    videoInput: false,
    imageOutput: false,
    audioOutput: false,
    videoOutput: false,
    webSearch: true,
    mediaFormats: { imageFormats: ["url", "base64"] },
  },
  "gpt-5.6-sol": {
    visionInput: true,
    audioInput: false,
    videoInput: false,
    imageOutput: false,
    audioOutput: false,
    videoOutput: false,
    webSearch: true,
    mediaFormats: { imageFormats: ["url", "base64"] },
  },
  "gpt-5.6-terra": {
    visionInput: true,
    audioInput: false,
    videoInput: false,
    imageOutput: false,
    audioOutput: false,
    videoOutput: false,
    webSearch: true,
    mediaFormats: { imageFormats: ["url", "base64"] },
  },
  "gpt-5.6-luna": {
    visionInput: true,
    audioInput: false,
    videoInput: false,
    imageOutput: false,
    audioOutput: false,
    videoOutput: false,
    webSearch: true,
    mediaFormats: { imageFormats: ["url", "base64"] },
  },
  "gpt-5.5": {
    visionInput: true,
    audioInput: false,
    videoInput: false,
    imageOutput: false,
    audioOutput: false,
    videoOutput: false,
    webSearch: true,
    mediaFormats: { imageFormats: ["url", "base64"] },
  },
  "gpt-5.4": {
    visionInput: true,
    audioInput: false,
    videoInput: false,
    imageOutput: false,
    audioOutput: false,
    videoOutput: false,
    webSearch: true,
    mediaFormats: { imageFormats: ["url", "base64"] },
  },
  "gpt-5.4-mini": {
    visionInput: true,
    audioInput: false,
    videoInput: false,
    imageOutput: false,
    audioOutput: false,
    videoOutput: false,
    webSearch: true,
    mediaFormats: { imageFormats: ["url", "base64"] },
  },
  "gpt-5.4-nano": {
    visionInput: true,
    audioInput: false,
    videoInput: false,
    imageOutput: false,
    audioOutput: false,
    videoOutput: false,
    mediaFormats: { imageFormats: ["url", "base64"] },
  },
  "gpt-5": {
    visionInput: true,
    audioInput: false,
    videoInput: false,
    imageOutput: false,
    audioOutput: false,
    videoOutput: false,
    webSearch: true,
    mediaFormats: { imageFormats: ["url", "base64"] },
  },
  "gpt-5-mini": {
    visionInput: true,
    audioInput: false,
    videoInput: false,
    imageOutput: false,
    audioOutput: false,
    videoOutput: false,
    webSearch: true,
    mediaFormats: { imageFormats: ["url", "base64"] },
  },
  "gpt-5-nano": {
    visionInput: true,
    audioInput: false,
    videoInput: false,
    imageOutput: false,
    audioOutput: false,
    videoOutput: false,
    mediaFormats: { imageFormats: ["url", "base64"] },
  },
  "gpt-4.1": {
    visionInput: true,
    audioInput: false,
    videoInput: false,
    imageOutput: false,
    audioOutput: false,
    videoOutput: false,
    webSearch: true,
    mediaFormats: { imageFormats: ["url", "base64"] },
  },
  "gpt-4.1-mini": {
    visionInput: true,
    audioInput: false,
    videoInput: false,
    imageOutput: false,
    audioOutput: false,
    videoOutput: false,
    mediaFormats: { imageFormats: ["url", "base64"] },
  },
  "gpt-4.1-nano": {
    visionInput: true,
    audioInput: false,
    videoInput: false,
    imageOutput: false,
    audioOutput: false,
    videoOutput: false,
    mediaFormats: { imageFormats: ["url", "base64"] },
  },
  "gpt-4o": {
    visionInput: true,
    audioInput: false,
    videoInput: false,
    imageOutput: false,
    audioOutput: false,
    videoOutput: false,
    webSearch: true,
    mediaFormats: { imageFormats: ["url", "base64"] },
  },
  "gpt-4o-mini": {
    visionInput: true,
    audioInput: false,
    videoInput: false,
    imageOutput: false,
    audioOutput: false,
    videoOutput: false,
    mediaFormats: { imageFormats: ["url", "base64"] },
  },
  // Image generation. visionInput covers reference images sent to the
  // images/edits endpoint. shapeshyft_api's image-provider sends base64 only.
  "gpt-image-1": {
    visionInput: true,
    audioInput: false,
    videoInput: false,
    imageOutput: true,
    audioOutput: false,
    videoOutput: false,
    mediaFormats: { imageFormats: ["base64"] },
  },
  // gpt-image-2 / gpt-image-2.5 share gpt-image-1's shape: reference images in
  // via images/edits (visionInput), base64 image out. 2.5 accepts up to 16
  // reference images per call.
  "gpt-image-2.6-flare": {
    visionInput: true,
    audioInput: false,
    videoInput: false,
    imageOutput: true,
    audioOutput: false,
    videoOutput: false,
    mediaFormats: { imageFormats: ["base64"] },
  },
  "gpt-image-2.6-sunburst": {
    visionInput: true,
    audioInput: false,
    videoInput: false,
    imageOutput: true,
    audioOutput: false,
    videoOutput: false,
    mediaFormats: { imageFormats: ["base64"] },
  },
  "gpt-image-2": {
    visionInput: true,
    audioInput: false,
    videoInput: false,
    imageOutput: true,
    audioOutput: false,
    videoOutput: false,
    mediaFormats: { imageFormats: ["base64"] },
  },
  "gpt-image-2.5-flare": {
    visionInput: true,
    audioInput: false,
    videoInput: false,
    imageOutput: true,
    audioOutput: false,
    videoOutput: false,
    mediaFormats: { imageFormats: ["base64"] },
  },
  "gpt-image-2.5-sunburst": {
    visionInput: true,
    audioInput: false,
    videoInput: false,
    imageOutput: true,
    audioOutput: false,
    videoOutput: false,
    mediaFormats: { imageFormats: ["base64"] },
  },

  // Anthropic — https://platform.claude.com/docs/en/about-claude/models/overview
  "claude-fable-5": {
    visionInput: true,
    audioInput: false,
    videoInput: false,
    imageOutput: false,
    audioOutput: false,
    videoOutput: false,
    mediaFormats: { imageFormats: ["url", "base64"] },
  },
  "claude-opus-5": {
    visionInput: true,
    audioInput: false,
    videoInput: false,
    imageOutput: false,
    audioOutput: false,
    videoOutput: false,
    mediaFormats: { imageFormats: ["url", "base64"] },
  },
  "claude-sonnet-5": {
    visionInput: true,
    audioInput: false,
    videoInput: false,
    imageOutput: false,
    audioOutput: false,
    videoOutput: false,
    mediaFormats: { imageFormats: ["url", "base64"] },
  },
  "claude-haiku-4-5": {
    visionInput: true,
    audioInput: false,
    videoInput: false,
    imageOutput: false,
    audioOutput: false,
    videoOutput: false,
    mediaFormats: { imageFormats: ["url", "base64"] },
  },
  "claude-opus-4-8": {
    visionInput: true,
    audioInput: false,
    videoInput: false,
    imageOutput: false,
    audioOutput: false,
    videoOutput: false,
    mediaFormats: { imageFormats: ["url", "base64"] },
  },
  "claude-opus-4-7": {
    visionInput: true,
    audioInput: false,
    videoInput: false,
    imageOutput: false,
    audioOutput: false,
    videoOutput: false,
    mediaFormats: { imageFormats: ["url", "base64"] },
  },
  "claude-opus-4-6": {
    visionInput: true,
    audioInput: false,
    videoInput: false,
    imageOutput: false,
    audioOutput: false,
    videoOutput: false,
    mediaFormats: { imageFormats: ["url", "base64"] },
  },
  "claude-sonnet-4-6": {
    visionInput: true,
    audioInput: false,
    videoInput: false,
    imageOutput: false,
    audioOutput: false,
    videoOutput: false,
    mediaFormats: { imageFormats: ["url", "base64"] },
  },
  "claude-opus-4-5-20251101": {
    visionInput: true,
    audioInput: false,
    videoInput: false,
    imageOutput: false,
    audioOutput: false,
    videoOutput: false,
    mediaFormats: { imageFormats: ["url", "base64"] },
  },
  "claude-sonnet-4-5-20250929": {
    visionInput: true,
    audioInput: false,
    videoInput: false,
    imageOutput: false,
    audioOutput: false,
    videoOutput: false,
    mediaFormats: { imageFormats: ["url", "base64"] },
  },

  // Google Gemini — https://ai.google.dev/gemini-api/docs/models
  "gemini-3.7-flash": {
    visionInput: true,
    voiceInput: true,
    musicInput: true,
    audioInput: true,
    videoInput: true,
    imageOutput: false,
    audioOutput: false,
    videoOutput: false,
    webSearch: true,
    mediaFormats: {
      imageFormats: ["url", "base64", "gcs"],
      audioFormats: ["url", "base64", "gcs"],
      videoFormats: ["url", "base64", "gcs"],
    },
  },
  "gemini-3.6-flash": {
    visionInput: true,
    voiceInput: true,
    musicInput: true,
    audioInput: true,
    videoInput: true,
    imageOutput: false,
    audioOutput: false,
    videoOutput: false,
    webSearch: true,
    mediaFormats: {
      imageFormats: ["url", "base64", "gcs"],
      audioFormats: ["url", "base64", "gcs"],
      videoFormats: ["url", "base64", "gcs"],
    },
  },
  "gemini-3.5-flash": {
    visionInput: true,
    voiceInput: true,
    musicInput: true,
    audioInput: true,
    videoInput: true,
    imageOutput: false,
    audioOutput: false,
    videoOutput: false,
    webSearch: true,
    mediaFormats: {
      imageFormats: ["url", "base64", "gcs"],
      audioFormats: ["url", "base64", "gcs"],
      videoFormats: ["url", "base64", "gcs"],
    },
  },
  "gemini-3.5-flash-lite": {
    visionInput: true,
    voiceInput: true,
    musicInput: true,
    audioInput: true,
    videoInput: true,
    imageOutput: false,
    audioOutput: false,
    videoOutput: false,
    mediaFormats: {
      imageFormats: ["url", "base64", "gcs"],
      audioFormats: ["url", "base64", "gcs"],
      videoFormats: ["url", "base64", "gcs"],
    },
  },
  "gemini-3.1-flash-lite": {
    visionInput: true,
    voiceInput: true,
    musicInput: true,
    audioInput: true,
    videoInput: true,
    imageOutput: false,
    audioOutput: false,
    videoOutput: false,
    mediaFormats: {
      imageFormats: ["url", "base64", "gcs"],
      audioFormats: ["url", "base64", "gcs"],
      videoFormats: ["url", "base64", "gcs"],
    },
  },
  "gemini-3.1-pro-preview": {
    visionInput: true,
    voiceInput: true,
    musicInput: true,
    audioInput: true,
    videoInput: true,
    imageOutput: false,
    audioOutput: false,
    videoOutput: false,
    webSearch: true,
    mediaFormats: {
      imageFormats: ["url", "base64", "gcs"],
      audioFormats: ["url", "base64", "gcs"],
      videoFormats: ["url", "base64", "gcs"],
    },
  },
  "gemini-3-flash-preview": {
    visionInput: true,
    voiceInput: true,
    musicInput: true,
    audioInput: true,
    videoInput: true,
    imageOutput: false,
    audioOutput: false,
    videoOutput: false,
    mediaFormats: {
      imageFormats: ["url", "base64", "gcs"],
      audioFormats: ["url", "base64", "gcs"],
      videoFormats: ["url", "base64", "gcs"],
    },
  },
  "gemini-nano-banana-2.1": {
    visionInput: true,
    audioInput: false,
    videoInput: false,
    imageOutput: true,
    audioOutput: false,
    videoOutput: false,
    mediaFormats: { imageFormats: ["base64"] },
  },
  "gemini-nano-banana-3": {
    visionInput: true,
    audioInput: false,
    videoInput: false,
    imageOutput: true,
    audioOutput: false,
    videoOutput: false,
    mediaFormats: { imageFormats: ["base64"] },
  },
  "gemini-3.1-flash-image": {
    visionInput: true,
    audioInput: false,
    videoInput: false,
    imageOutput: true,
    audioOutput: false,
    videoOutput: false,
    mediaFormats: { imageFormats: ["url", "base64", "gcs"] },
  },
  "gemini-3.1-flash-lite-image": {
    visionInput: true,
    audioInput: false,
    videoInput: false,
    imageOutput: true,
    audioOutput: false,
    videoOutput: false,
    mediaFormats: { imageFormats: ["url", "base64", "gcs"] },
  },
  "gemini-3-pro-image": {
    visionInput: true,
    audioInput: false,
    videoInput: false,
    imageOutput: true,
    audioOutput: false,
    videoOutput: false,
    mediaFormats: { imageFormats: ["url", "base64", "gcs"] },
  },
  "gemini-2.5-pro": {
    visionInput: true,
    voiceInput: true,
    musicInput: true,
    audioInput: true,
    videoInput: true,
    imageOutput: false,
    audioOutput: false,
    videoOutput: false,
    mediaFormats: {
      imageFormats: ["url", "base64", "gcs"],
      audioFormats: ["url", "base64", "gcs"],
      videoFormats: ["url", "base64", "gcs"],
    },
  },
  "gemini-2.5-flash": {
    visionInput: true,
    voiceInput: true,
    musicInput: true,
    audioInput: true,
    videoInput: true,
    imageOutput: false,
    audioOutput: false,
    videoOutput: false,
    mediaFormats: {
      imageFormats: ["url", "base64", "gcs"],
      audioFormats: ["url", "base64", "gcs"],
      videoFormats: ["url", "base64", "gcs"],
    },
  },
  "gemini-2.5-flash-lite": {
    visionInput: true,
    voiceInput: true,
    musicInput: true,
    audioInput: true,
    videoInput: true,
    imageOutput: false,
    audioOutput: false,
    videoOutput: false,
    mediaFormats: {
      imageFormats: ["url", "base64", "gcs"],
      audioFormats: ["url", "base64", "gcs"],
      videoFormats: ["url", "base64", "gcs"],
    },
  },
  "gemini-2.5-flash-image": {
    visionInput: true,
    audioInput: false,
    videoInput: false,
    imageOutput: true,
    audioOutput: false,
    videoOutput: false,
    mediaFormats: { imageFormats: ["url", "base64", "gcs"] },
  },
  "gemini-2.5-flash-native-audio-preview-12-2025": {
    visionInput: true,
    voiceInput: true,
    musicInput: true,
    audioInput: true,
    videoInput: false,
    imageOutput: false,
    voiceOutput: false, // Speech output requires the Gemini Live API.
    audioOutput: false,
    videoOutput: false,
    mediaFormats: {
      imageFormats: ["url", "base64", "gcs"],
      audioFormats: ["url", "base64", "gcs"],
    },
  },
  "veo-3.1-generate-preview": {
    visionInput: true,
    audioInput: false,
    videoInput: false,
    imageOutput: false,
    audioOutput: false,
    videoOutput: true,
    mediaFormats: { imageFormats: ["url", "base64", "gcs"] },
  },
  "veo-3.1-lite-generate-preview": {
    visionInput: true,
    audioInput: false,
    videoInput: false,
    imageOutput: false,
    audioOutput: false,
    videoOutput: true,
    mediaFormats: { imageFormats: ["url", "base64", "gcs"] },
  },

  // Mistral — https://docs.mistral.ai/getting-started/models/models_overview/
  "mistral-large-latest": {
    visionInput: true,
    audioInput: false,
    videoInput: false,
    imageOutput: false,
    audioOutput: false,
    videoOutput: false,
    mediaFormats: { imageFormats: ["url", "base64"] },
  },
  "mistral-large-2512": {
    visionInput: true,
    audioInput: false,
    videoInput: false,
    imageOutput: false,
    audioOutput: false,
    videoOutput: false,
    mediaFormats: { imageFormats: ["url", "base64"] },
  },
  "mistral-medium-latest": {
    visionInput: true,
    audioInput: false,
    videoInput: false,
    imageOutput: false,
    audioOutput: false,
    videoOutput: false,
    mediaFormats: { imageFormats: ["url", "base64"] },
  },
  "mistral-small-latest": {
    visionInput: false,
    audioInput: false,
    videoInput: false,
    imageOutput: false,
    audioOutput: false,
    videoOutput: false,
  },
  "mistral-small-2603": {
    visionInput: false,
    audioInput: false,
    videoInput: false,
    imageOutput: false,
    audioOutput: false,
    videoOutput: false,
  },
  "ministral-14b-2512": {
    visionInput: true,
    audioInput: false,
    videoInput: false,
    imageOutput: false,
    audioOutput: false,
    videoOutput: false,
    mediaFormats: { imageFormats: ["url", "base64"] },
  },
  "ministral-8b-2512": {
    visionInput: true,
    audioInput: false,
    videoInput: false,
    imageOutput: false,
    audioOutput: false,
    videoOutput: false,
    mediaFormats: { imageFormats: ["url", "base64"] },
  },
  "ministral-3b-2512": {
    visionInput: true,
    audioInput: false,
    videoInput: false,
    imageOutput: false,
    audioOutput: false,
    videoOutput: false,
    mediaFormats: { imageFormats: ["url", "base64"] },
  },
  "codestral-latest": {
    visionInput: false,
    audioInput: false,
    videoInput: false,
    imageOutput: false,
    audioOutput: false,
    videoOutput: false,
  },
  "codestral-2508": {
    visionInput: false,
    audioInput: false,
    videoInput: false,
    imageOutput: false,
    audioOutput: false,
    videoOutput: false,
  },

  // Cohere — https://docs.cohere.com/docs/models
  "command-a-plus-05-2026": {
    visionInput: true,
    audioInput: false,
    videoInput: false,
    imageOutput: false,
    audioOutput: false,
    videoOutput: false,
    mediaFormats: { imageFormats: ["url", "base64"] },
  },
  "command-a-03-2025": {
    visionInput: false,
    audioInput: false,
    videoInput: false,
    imageOutput: false,
    audioOutput: false,
    videoOutput: false,
  },
  "command-a-reasoning-08-2025": {
    visionInput: false,
    audioInput: false,
    videoInput: false,
    imageOutput: false,
    audioOutput: false,
    videoOutput: false,
  },
  "command-a-vision-07-2025": {
    visionInput: true,
    audioInput: false,
    videoInput: false,
    imageOutput: false,
    audioOutput: false,
    videoOutput: false,
    mediaFormats: { imageFormats: ["url", "base64"] },
  },
  "command-a-translate-08-2025": {
    visionInput: false,
    audioInput: false,
    videoInput: false,
    imageOutput: false,
    audioOutput: false,
    videoOutput: false,
  },
  "command-r7b-12-2024": {
    visionInput: false,
    audioInput: false,
    videoInput: false,
    imageOutput: false,
    audioOutput: false,
    videoOutput: false,
  },
  "command-r-plus-08-2024": {
    visionInput: false,
    audioInput: false,
    videoInput: false,
    imageOutput: false,
    audioOutput: false,
    videoOutput: false,
  },
  "command-r-08-2024": {
    visionInput: false,
    audioInput: false,
    videoInput: false,
    imageOutput: false,
    audioOutput: false,
    videoOutput: false,
  },

  // Groq — https://console.groq.com/docs/models
  "openai/gpt-oss-120b": {
    visionInput: true,
    audioInput: false,
    videoInput: false,
    imageOutput: false,
    audioOutput: false,
    videoOutput: false,
    mediaFormats: { imageFormats: ["url", "base64"] },
  },
  "openai/gpt-oss-20b": {
    visionInput: true,
    audioInput: false,
    videoInput: false,
    imageOutput: false,
    audioOutput: false,
    videoOutput: false,
    mediaFormats: { imageFormats: ["url", "base64"] },
  },
  "qwen/qwen3.6-27b": {
    visionInput: false,
    audioInput: false,
    videoInput: false,
    imageOutput: false,
    audioOutput: false,
    videoOutput: false,
  },
  "minimaxai/minimax-m2.7": {
    visionInput: false,
    audioInput: false,
    videoInput: false,
    imageOutput: false,
    audioOutput: false,
    videoOutput: false,
  },
  "groq/compound": {
    visionInput: true,
    audioInput: false,
    videoInput: false,
    imageOutput: false,
    audioOutput: false,
    videoOutput: false,
    webSearch: true,
    mediaFormats: { imageFormats: ["url", "base64"] },
  },
  "groq/compound-mini": {
    visionInput: true,
    audioInput: false,
    videoInput: false,
    imageOutput: false,
    audioOutput: false,
    videoOutput: false,
    webSearch: true,
    mediaFormats: { imageFormats: ["url", "base64"] },
  },
  "whisper-large-v3": {
    visionInput: false,
    voiceInput: true,
    musicInput: false,
    audioInput: false,
    videoInput: false,
    imageOutput: false,
    audioOutput: false,
    videoOutput: false,
    mediaFormats: { audioFormats: ["base64", "file"] },
  },
  "whisper-large-v3-turbo": {
    visionInput: false,
    voiceInput: true,
    musicInput: false,
    audioInput: false,
    videoInput: false,
    imageOutput: false,
    audioOutput: false,
    videoOutput: false,
    mediaFormats: { audioFormats: ["base64", "file"] },
  },

  // xAI — https://docs.x.ai/docs/models
  "grok-4.6": {
    visionInput: true,
    audioInput: false,
    videoInput: false,
    imageOutput: false,
    audioOutput: false,
    videoOutput: false,
    webSearch: true,
    mediaFormats: { imageFormats: ["url", "base64"] },
  },
  "grok-4.5": {
    visionInput: true,
    audioInput: false,
    videoInput: false,
    imageOutput: false,
    audioOutput: false,
    videoOutput: false,
    webSearch: true,
    mediaFormats: { imageFormats: ["url", "base64"] },
  },
  "grok-4.3": {
    visionInput: true,
    audioInput: false,
    videoInput: false,
    imageOutput: false,
    audioOutput: false,
    videoOutput: false,
    webSearch: true,
    mediaFormats: { imageFormats: ["url", "base64"] },
  },
  "grok-4.20-0309-reasoning": {
    visionInput: true,
    audioInput: false,
    videoInput: false,
    imageOutput: false,
    audioOutput: false,
    videoOutput: false,
    webSearch: true,
    mediaFormats: { imageFormats: ["url", "base64"] },
  },
  "grok-4.20-0309-non-reasoning": {
    visionInput: true,
    audioInput: false,
    videoInput: false,
    imageOutput: false,
    audioOutput: false,
    videoOutput: false,
    webSearch: true,
    mediaFormats: { imageFormats: ["url", "base64"] },
  },
  "grok-4.20-multi-agent-0309": {
    visionInput: true,
    audioInput: false,
    videoInput: false,
    imageOutput: false,
    audioOutput: false,
    videoOutput: false,
    webSearch: true,
    mediaFormats: { imageFormats: ["url", "base64"] },
  },
  "grok-build-0.1": {
    visionInput: true,
    audioInput: false,
    videoInput: false,
    imageOutput: false,
    audioOutput: false,
    videoOutput: false,
    webSearch: true,
    mediaFormats: { imageFormats: ["url", "base64"] },
  },

  // DeepSeek — https://api-docs.deepseek.com/quick_start/pricing (standard, cache miss)
  "deepseek-flash": {
    visionInput: false,
    audioInput: false,
    videoInput: false,
    imageOutput: false,
    audioOutput: false,
    videoOutput: false,
  },
  "deepseek-v4-pro": {
    visionInput: false,
    audioInput: false,
    videoInput: false,
    imageOutput: false,
    audioOutput: false,
    videoOutput: false,
  },
  "deepseek-v4-flash": {
    visionInput: false,
    audioInput: false,
    videoInput: false,
    imageOutput: false,
    audioOutput: false,
    videoOutput: false,
  },

  // Perplexity — https://docs.perplexity.ai (per-request search fees are billed separately)
  sonar: {
    visionInput: false,
    audioInput: false,
    videoInput: false,
    imageOutput: false,
    audioOutput: false,
    videoOutput: false,
    webSearch: true,
  },
  "sonar-pro": {
    visionInput: false,
    audioInput: false,
    videoInput: false,
    imageOutput: false,
    audioOutput: false,
    videoOutput: false,
    webSearch: true,
  },
  "sonar-pro-search": {
    visionInput: false,
    audioInput: false,
    videoInput: false,
    imageOutput: false,
    audioOutput: false,
    videoOutput: false,
    webSearch: true,
  },
  "sonar-reasoning-pro": {
    visionInput: false,
    audioInput: false,
    videoInput: false,
    imageOutput: false,
    audioOutput: false,
    videoOutput: false,
    webSearch: true,
  },
  "sonar-deep-research": {
    visionInput: false,
    audioInput: false,
    videoInput: false,
    imageOutput: false,
    audioOutput: false,
    videoOutput: false,
    webSearch: true,
  },

  // LM Studio / custom OpenAI-compatible servers — self-hosted, no per-token cost
  "qwen3-8b": {
    visionInput: false,
    audioInput: false,
    videoInput: false,
    imageOutput: false,
    audioOutput: false,
    videoOutput: false,
  },
  "qwen3-14b": {
    visionInput: false,
    audioInput: false,
    videoInput: false,
    imageOutput: false,
    audioOutput: false,
    videoOutput: false,
  },
  "qwen3-30b-a3b": {
    visionInput: false,
    audioInput: false,
    videoInput: false,
    imageOutput: false,
    audioOutput: false,
    videoOutput: false,
  },
  "qwen2.5-coder-14b-instruct": {
    visionInput: false,
    audioInput: false,
    videoInput: false,
    imageOutput: false,
    audioOutput: false,
    videoOutput: false,
  },
  "mistral-7b-instruct-v0.3": {
    visionInput: false,
    audioInput: false,
    videoInput: false,
    imageOutput: false,
    audioOutput: false,
    videoOutput: false,
  },
  "deepseek-r1-distill-qwen-7b": {
    visionInput: false,
    audioInput: false,
    videoInput: false,
    imageOutput: false,
    audioOutput: false,
    videoOutput: false,
  },
  "gemma-3-4b-it": {
    visionInput: true,
    audioInput: false,
    videoInput: false,
    imageOutput: false,
    audioOutput: false,
    videoOutput: false,
    mediaFormats: { imageFormats: ["base64"] },
  },
  "gemma-3-12b-it": {
    visionInput: true,
    audioInput: false,
    videoInput: false,
    imageOutput: false,
    audioOutput: false,
    videoOutput: false,
    mediaFormats: { imageFormats: ["base64"] },
  },
  "gemma-3-27b-it": {
    visionInput: true,
    audioInput: false,
    videoInput: false,
    imageOutput: false,
    audioOutput: false,
    videoOutput: false,
    mediaFormats: { imageFormats: ["base64"] },
  },
  "qwen2.5-vl-3b-instruct": {
    visionInput: true,
    audioInput: false,
    videoInput: false,
    imageOutput: false,
    audioOutput: false,
    videoOutput: false,
    mediaFormats: { imageFormats: ["base64"] },
  },
  "qwen2.5-vl-7b-instruct": {
    visionInput: true,
    audioInput: false,
    videoInput: false,
    imageOutput: false,
    audioOutput: false,
    videoOutput: false,
    mediaFormats: { imageFormats: ["base64"] },
  },
  "qwen2.5-vl-32b-instruct": {
    visionInput: true,
    audioInput: false,
    videoInput: false,
    imageOutput: false,
    audioOutput: false,
    videoOutput: false,
    mediaFormats: { imageFormats: ["base64"] },
  },
  "qwen2.5-vl-72b-instruct": {
    visionInput: true,
    audioInput: false,
    videoInput: false,
    imageOutput: false,
    audioOutput: false,
    videoOutput: false,
    mediaFormats: { imageFormats: ["base64"] },
  },
  "glm-4v-9b": {
    visionInput: true,
    audioInput: false,
    videoInput: false,
    imageOutput: false,
    audioOutput: false,
    videoOutput: false,
    mediaFormats: { imageFormats: ["base64"] },
  },
  "pixtral-12b-2409": {
    visionInput: true,
    audioInput: false,
    videoInput: false,
    imageOutput: false,
    audioOutput: false,
    videoOutput: false,
    mediaFormats: { imageFormats: ["base64"] },
  },
  "olmocr-2-7b-1025": {
    visionInput: true,
    audioInput: false,
    videoInput: false,
    imageOutput: false,
    audioOutput: false,
    videoOutput: false,
    mediaFormats: { imageFormats: ["base64"] },
  },
  "janus-pro-7b": {
    visionInput: true,
    audioInput: false,
    videoInput: false,
    imageOutput: false,
    audioOutput: false,
    videoOutput: false,
    mediaFormats: { imageFormats: ["base64"] },
  },

  // Jev (TypeSafe AI) -- text-only, no media in or out, ever.
  // https://docs.typesafe.ai/concepts/state.md
  "jev-latest": {
    visionInput: false,
    audioInput: false,
    videoInput: false,
    imageOutput: false,
    audioOutput: false,
    videoOutput: false,
  },
  "jev-preview": {
    visionInput: false,
    audioInput: false,
    videoInput: false,
    imageOutput: false,
    audioOutput: false,
    videoOutput: false,
  },
  "jev-1.13.0": {
    visionInput: false,
    audioInput: false,
    videoInput: false,
    imageOutput: false,
    audioOutput: false,
    videoOutput: false,
  },

  // Image-generation models. All produce images (imageOutput); visionInput is
  // set where the model accepts reference/source images for editing or
  // image-to-image. The image-provider wrapper sends references as base64.
  ...Object.fromEntries(
    [
      // ByteDance Seedream
      "dola-seedream-5-5-261028",
      "dola-seedream-5-0-pro-260628",
      "dola-seedream-5-0-flash-260915",
      "seedream-5-0-lite-260128",
      "seedream-4-5-251128",
      "seedream-4-0-250828",
      "seededit-3-0-i2i-250628",
      // Black Forest Labs FLUX
      "flux-pro-1.1",
      "flux-pro-1.1-ultra",
      "flux-dev",
      "flux-kontext-pro",
      "flux-kontext-max",
      "flux-2-pro",
      "flux-3-image",
      // Ideogram
      "ideogram-3",
      "ideogram-3-turbo",
      "ideogram-3-quality",
      // Recraft
      "recraftv3",
      "recraftv3_vector",
      "recraftv2",
      // Stability AI
      "stable-image-ultra",
      "stable-image-core",
      "sd3.5-large",
      "sd3.5-large-turbo",
      "sd3.5-medium",
      // xAI Grok Imagine
      "grok-imagine-image-2.0",
      "grok-imagine-image",
      // fal.ai suggestions
      "fal-ai/flux/dev",
      "fal-ai/flux/schnell",
      "fal-ai/flux-pro/v1.1",
      "fal-ai/fast-sdxl",
      "fal-ai/recraft/v3/text-to-image",
      "fal-ai/ideogram/v3",
      "fal-ai/qwen-image",
      "fal-ai/bytedance/seedream/v4/text-to-image",
      "fal-ai/luma-photon",
      // Leonardo.ai
      "lucid-origin",
      "lucid-realism",
      "phoenix-1.0",
      "flux-schnell",
      // Luma Photon
      "photon-1",
      "photon-flash-1",
      // Alibaba Qwen-Image
      "qwen-image-3.0-pro",
      "qwen-image-2.0",
      // Runway Gen-4
      "gen4_image",
      "gen4_image_turbo",
    ].map(id => [
      id,
      {
        visionInput: true,
        audioInput: false,
        videoInput: false,
        imageOutput: true,
        audioOutput: false,
        videoOutput: false,
        mediaFormats: { imageFormats: ["base64"] },
      } satisfies ModelCapabilities,
    ])
  ),

  // Recraft generation through this adapter accepts a text prompt.
  ...Object.fromEntries(
    [
      "recraftv4_1",
      "recraftv4_1_flash_v2",
      "recraftv4_1_pro",
      "recraftv4_1_vector",
      "recraftv4_1_pro_vector",
      "recraftv4_1_utility",
      "recraftv4_1_utility_pro",
      "recraftv4_1_utility_vector",
      "recraftv4_1_utility_pro_vector",
    ].map(id => [
      id,
      { visionInput: false, imageOutput: true } satisfies ModelCapabilities,
    ])
  ),

  // Sound generation from text, classified by the track the endpoint returns.
  music_v2_5: {
    visionInput: false,
    videoInput: false,
    imageOutput: false,
    videoOutput: false,
    musicOutput: true,
    audioOutput: false,
    voiceOutput: false,
    musicInput: false,
    audioInput: false,
    voiceInput: false,
  },
  eleven_text_to_sound_v3: {
    visionInput: false,
    videoInput: false,
    imageOutput: false,
    videoOutput: false,
    audioOutput: true,
    voiceOutput: false,
    musicOutput: false,
    musicInput: false,
    audioInput: false,
    voiceInput: false,
  },
  // Text-to-speech produces a voice track.
  ...Object.fromEntries(
    [
      "eleven_multilingual_v2",
      "eleven_v4",
      "eleven_v3",
      "eleven_flash_v2_5",
    ].map(id => [
      id,
      {
        visionInput: false,
        audioInput: false,
        videoInput: false,
        imageOutput: false,
        voiceOutput: true,
        audioOutput: false,
        videoOutput: false,
      } satisfies ModelCapabilities,
    ])
  ),

  // Video-generation models: video out. visionInput true where the model takes
  // a source image (image-to-video); the adapters here do text-to-video.
  ...Object.fromEntries(
    [
      // Kling (Kuaishou)
      "kling-2.6",
      "kling-2.5-turbo",
      "kling-4.0",
      "kling-4.0-flash",
      // MiniMax Hailuo
      "MiniMax-Hailuo-2.3",
      "MiniMax-Hailuo-02",
      "T2V-01-Director",
      "T2V-01",
    ].map(id => [
      id,
      {
        visionInput: true,
        audioInput: false,
        videoInput: false,
        imageOutput: false,
        audioOutput: false,
        videoOutput: true,
      } satisfies ModelCapabilities,
    ])
  ),
};

// =============================================================================
// Model Pricing (cents per 1M tokens)
// =============================================================================

/** DeepSeek bills 2x during these weekday UTC hours. */
const DEEPSEEK_PEAK: ModelPricing["peak"] = {
  multiplier: 2,
  windowsUtc: [
    { days: [1, 2, 3, 4, 5], startHour: 1, endHour: 4 },
    { days: [1, 2, 3, 4, 5], startHour: 6, endHour: 10 },
  ],
};

export const MODEL_PRICING: Record<string, ModelPricing> = {
  // ElevenLabs API list rates, cents per minute of generated track.
  music_v2_5: { input: 0, output: 0, audioOutput: 15 },
  eleven_text_to_sound_v3: { input: 0, output: 0, audioOutput: 12 },
  // OpenAI — https://developers.openai.com/api/docs/pricing
  // Cached input is 0.1x. GPT-5.6 also bills cache writes at 1.25x input.
  // web_search_preview: $10 / 1K calls on reasoning models (GPT-5 family),
  // $25 / 1K on GPT-4.1 and GPT-4o.
  // Sol is on promotion "at least through November 21, 2026"; list is 500 / 3000.
  "gpt-6.3-astra": {
    input: 800,
    output: 4000,
    cachedInput: 40,
    cacheWriteInput: 1000,
    longContext: {
      minPromptTokens: 272_001,
      input: 1600,
      output: 6000,
      cachedInput: 80,
    },
  },
  "gpt-5.6-sol": {
    input: 400,
    output: 2000,
    cachedInput: 40,
    cacheWriteInput: 500,
    searchCall: 1,
    longContext: {
      minPromptTokens: 272_001,
      input: 800,
      output: 3000,
      cachedInput: 80,
    },
  },
  "gpt-5.6-terra": {
    input: 200,
    output: 1200,
    cachedInput: 20,
    cacheWriteInput: 250,
    searchCall: 1,
    longContext: {
      minPromptTokens: 272_001,
      input: 400,
      output: 1800,
      cachedInput: 40,
    },
  },
  "gpt-5.6-luna": {
    input: 20,
    output: 120,
    cachedInput: 2,
    cacheWriteInput: 25,
    searchCall: 1,
    longContext: {
      minPromptTokens: 272_001,
      input: 40,
      output: 180,
      cachedInput: 4,
    },
  },
  // 5.5 / 5.4 long context: "2x input and 1.5x output for the full session"
  "gpt-5.5": {
    input: 500,
    output: 3000,
    cachedInput: 50,
    searchCall: 1,
    longContext: { minPromptTokens: 272_001, input: 1000, output: 4500 },
  },
  "gpt-5.4": {
    input: 250,
    output: 1500,
    cachedInput: 25,
    searchCall: 1,
    longContext: { minPromptTokens: 272_001, input: 500, output: 2250 },
  },
  "gpt-5.4-mini": { input: 75, output: 450, cachedInput: 7.5, searchCall: 1 },
  "gpt-5.4-nano": { input: 20, output: 125, cachedInput: 2, searchCall: 1 },
  "gpt-5": { input: 125, output: 1000, cachedInput: 12.5, searchCall: 1 },
  "gpt-5-mini": { input: 25, output: 200, cachedInput: 2.5, searchCall: 1 },
  "gpt-5-nano": { input: 5, output: 40, cachedInput: 0.5, searchCall: 1 },
  "gpt-4.1": { input: 200, output: 800, cachedInput: 50, searchCall: 2.5 },
  "gpt-4.1-mini": { input: 40, output: 160, cachedInput: 10, searchCall: 2.5 },
  "gpt-4.1-nano": { input: 10, output: 40, cachedInput: 2.5, searchCall: 2.5 }, // Shuts down 2026-10-23
  "gpt-4o": { input: 250, output: 1000, cachedInput: 125, searchCall: 2.5 },
  "gpt-4o-mini": { input: 15, output: 60, cachedInput: 7.5, searchCall: 2.5 },
  // gpt-image-1: text input $5/1M, image-output tokens $40/1M. image-provider
  // reports token usage, so input/output drive the estimate; imageOutput is the
  // per-image fallback (~$0.04 medium 1024^2; 0.011 low – 0.167 high, quality-
  // dependent). Verify on OpenAI's pricing page; model may deprecate 2026-10-23.
  "gpt-image-1": { input: 500, output: 4000, imageInput: 1, imageOutput: 4.2 },
  // gpt-image-2: text in $5/1M, image in $10/1M, image-output tokens $40/1M.
  "gpt-image-2": { input: 500, output: 4000, imageInput: 1, imageOutput: 4.2 },
  // gpt-image-2.5 (-flare and -sunburst, same rates): text in $5/1M, image in
  // $8/1M, image-output tokens $30/1M — cheaper than v1/v2. Token usage drives
  // the estimate; imageOutput (~$0.03 medium 1024^2) is the per-image fallback.
  "gpt-image-2.6-sunburst": {
    input: 500,
    output: 3000,
    cachedInput: 125,
    imageInput: 0.8,
    imageOutput: 3,
  },
  "gpt-image-2.6-flare": {
    input: 500,
    output: 3000,
    cachedInput: 125,
    imageInput: 0.8,
    imageOutput: 3,
  },
  "gpt-image-2.5-flare": {
    input: 500,
    output: 3000,
    imageInput: 0.8,
    imageOutput: 3,
  },
  "gpt-image-2.5-sunburst": {
    input: 500,
    output: 3000,
    imageInput: 0.8,
    imageOutput: 3,
  },

  // Anthropic — https://platform.claude.com/docs/en/about-claude/pricing
  // 4.6 and later: full 1M context at standard rates, no long-context surcharge.
  // The adapter caches the system prompt (5-minute ephemeral). A read bills at
  // 0.1x input and a write at 1.25x, so each row below is derived from `input`.
  "claude-fable-5": {
    input: 1000,
    output: 5000,
    cachedInput: 100,
    cacheWriteInput: 1250,
  },
  "claude-opus-5": {
    input: 500,
    output: 2500,
    cachedInput: 50,
    cacheWriteInput: 625,
  },
  "claude-sonnet-5": {
    input: 200,
    output: 1000,
    cachedInput: 20,
    cacheWriteInput: 250,
  },
  "claude-haiku-4-5": {
    input: 100,
    output: 500,
    cachedInput: 10,
    cacheWriteInput: 125,
  },
  "claude-opus-4-8": {
    input: 500,
    output: 2500,
    cachedInput: 50,
    cacheWriteInput: 625,
  },
  "claude-opus-4-7": {
    input: 500,
    output: 2500,
    cachedInput: 50,
    cacheWriteInput: 625,
  },
  "claude-opus-4-6": {
    input: 500,
    output: 2500,
    cachedInput: 50,
    cacheWriteInput: 625,
  },
  "claude-sonnet-4-6": {
    input: 300,
    output: 1500,
    cachedInput: 30,
    cacheWriteInput: 375,
  },
  "claude-opus-4-5-20251101": {
    input: 500,
    output: 2500,
    cachedInput: 50,
    cacheWriteInput: 625,
  },
  "claude-sonnet-4-5-20250929": {
    input: 300,
    output: 1500,
    cachedInput: 30,
    cacheWriteInput: 375,
  }, // Retires 2026-09-29

  // Google Gemini — https://ai.google.dev/gemini-api/docs/pricing
  // Images, video and (unless audioTokenInput says otherwise) audio are billed
  // as input tokens at `input`; output includes thinking tokens.
  "gemini-3.7-flash": {
    input: 75,
    output: 375,
    cachedInput: 7.5,
    priceChanges: [
      { from: "2027-01-01", input: 150, output: 750, cachedInput: 15 },
    ],
  },
  "gemini-3.6-flash": {
    input: 75,
    output: 375,
    cachedInput: 7.5,
    priceChanges: [
      { from: "2027-01-01", input: 150, output: 750, cachedInput: 15 },
    ],
  },
  "gemini-3.5-flash": { input: 150, output: 900, cachedInput: 15 },
  "gemini-3.5-flash-lite": { input: 30, output: 250, cachedInput: 3 },
  "gemini-3.1-flash-lite": {
    input: 25,
    output: 150,
    cachedInput: 2.5,
    audioTokenInput: 50,
  }, // Shuts down 2027-05-07
  "gemini-3.1-pro-preview": {
    input: 200,
    output: 1200,
    cachedInput: 20,
    longContext: {
      minPromptTokens: 200_001,
      input: 400,
      output: 1800,
      cachedInput: 40,
    },
  },
  "gemini-3-flash-preview": {
    input: 50,
    output: 300,
    cachedInput: 5,
    audioTokenInput: 100,
  },
  "gemini-nano-banana-3": {
    input: 150,
    output: 3000,
    reasoningTokens: 750,
    imageOutput: 3.36,
  },
  "gemini-nano-banana-2.1": {
    input: 150,
    output: 3000,
    reasoningTokens: 750,
    imageOutput: 3.36,
  },
  "gemini-3.1-flash-image": { input: 50, output: 300, imageOutput: 6.7 }, // Nano Banana 2; per image at 1K (4.5 at 0.5K, 10.1 at 2K, 15.1 at 4K)
  "gemini-3.1-flash-lite-image": { input: 25, output: 150, imageOutput: 3.36 }, // Nano Banana 2 Lite; per image at 1K
  "gemini-3-pro-image": { input: 200, output: 1200, imageOutput: 13.4 }, // Nano Banana Pro; per image at 1K/2K (24 at 4K)
  "gemini-2.5-pro": {
    input: 125,
    output: 1000,
    cachedInput: 12.5,
    longContext: {
      minPromptTokens: 200_001,
      input: 250,
      output: 1500,
      cachedInput: 25,
    },
  },
  "gemini-2.5-flash": {
    input: 30,
    output: 250,
    cachedInput: 3,
    audioTokenInput: 100,
  },
  "gemini-2.5-flash-lite": {
    input: 10,
    output: 40,
    cachedInput: 1,
    audioTokenInput: 30,
  },
  "gemini-2.5-flash-image": { input: 30, output: 250, imageOutput: 3.9 }, // Shuts down 2026-10-02
  "gemini-2.5-flash-native-audio-preview-12-2025": {
    input: 50,
    output: 200,
    audioTokenInput: 300,
  }, // Audio output is $12 / 1M tokens
  // Veo is billed per second of video; stored per minute as ModelPricing expects.
  "veo-3.1-generate-preview": { input: 0, output: 0, videoOutput: 2400 }, // $0.40/s at 720p/1080p, $0.60/s at 4K
  "veo-3.1-lite-generate-preview": { input: 0, output: 0, videoOutput: 300 }, // $0.05/s at 720p, $0.08/s at 1080p

  // Mistral — https://mistral.ai/pricing/api
  // Cached input is "up to 90%" cheaper; the exact rate is unpublished, so
  // cached tokens are priced at the full input rate.
  "mistral-large-latest": { input: 50, output: 150 },
  "mistral-large-2512": { input: 50, output: 150 },
  "mistral-medium-latest": { input: 150, output: 750 },
  "mistral-small-latest": { input: 15, output: 60 },
  "mistral-small-2603": { input: 15, output: 60 },
  "ministral-14b-2512": { input: 20, output: 20 },
  "ministral-8b-2512": { input: 15, output: 15 },
  "ministral-3b-2512": { input: 10, output: 10 },
  "codestral-latest": { input: 30, output: 90 },
  "codestral-2508": { input: 30, output: 90 },

  // Cohere — https://docs.cohere.com/docs/models
  "command-a-03-2025": { input: 250, output: 1000 },
  // No published token price for A+, Reasoning, Vision, or Translate: free up
  // to rate limits, production use via Model Vault or sales. Command A's rate
  // is assumed.
  "command-a-plus-05-2026": { input: 250, output: 1000 },
  "command-a-reasoning-08-2025": { input: 250, output: 1000 },
  "command-a-vision-07-2025": { input: 250, output: 1000 },
  "command-a-translate-08-2025": { input: 250, output: 1000 },
  "command-r7b-12-2024": { input: 3.75, output: 15 },
  "command-r-plus-08-2024": { input: 250, output: 1000 },
  "command-r-08-2024": { input: 15, output: 60 },

  // Groq — https://console.groq.com/docs/models
  "openai/gpt-oss-120b": { input: 15, output: 60, cachedInput: 7.5 },
  "openai/gpt-oss-20b": { input: 7.5, output: 30, cachedInput: 3.75 },
  "qwen/qwen3.6-27b": { input: 60, output: 300 },
  // Enterprise only, "Contact Sales"; no public price. Last public rate kept.
  "minimaxai/minimax-m2.7": { input: 29, output: 115 },
  // Compound is priced from its per-model and per-tool breakdown
  // (`compoundCostCents`); these rates apply only when a response lacks one.
  "groq/compound": { input: 15, output: 60 },
  "groq/compound-mini": { input: 15, output: 60 },
  // Whisper, per minute of audio ($0.111 and $0.04 per hour), 10 s minimum
  "whisper-large-v3": { input: 0, output: 0, audioInput: 0.185 },
  "whisper-large-v3-turbo": { input: 0, output: 0, audioInput: 0.04 / 0.6 },

  // xAI — https://docs.x.ai/docs/models
  // Responses carry the billed amount (`cost_in_usd_ticks`), which is used when
  // present. Prompts of 200K tokens or more bill every token at 2x.
  "grok-4.6": {
    input: 200,
    output: 600,
    cachedInput: 50,
    longContext: {
      minPromptTokens: 200_000,
      input: 400,
      output: 1200,
      cachedInput: 100,
    },
  },
  "grok-4.5": {
    input: 200,
    output: 600,
    cachedInput: 30,
    longContext: {
      minPromptTokens: 200_000,
      input: 400,
      output: 1200,
      cachedInput: 60,
    },
  },
  "grok-4.3": {
    input: 125,
    output: 250,
    cachedInput: 20,
    longContext: {
      minPromptTokens: 200_000,
      input: 250,
      output: 500,
      cachedInput: 40,
    },
  },
  "grok-4.20-0309-reasoning": {
    input: 125,
    output: 250,
    cachedInput: 20,
    longContext: {
      minPromptTokens: 200_000,
      input: 250,
      output: 500,
      cachedInput: 40,
    },
  },
  "grok-4.20-0309-non-reasoning": {
    input: 125,
    output: 250,
    cachedInput: 20,
    longContext: {
      minPromptTokens: 200_000,
      input: 250,
      output: 500,
      cachedInput: 40,
    },
  },
  "grok-4.20-multi-agent-0309": {
    input: 125,
    output: 250,
    cachedInput: 20,
    longContext: {
      minPromptTokens: 200_000,
      input: 250,
      output: 500,
      cachedInput: 40,
    },
  },
  "grok-build-0.1": {
    input: 100,
    output: 200,
    cachedInput: 20,
    longContext: {
      minPromptTokens: 200_000,
      input: 200,
      output: 400,
      cachedInput: 40,
    },
  },

  // DeepSeek — https://api-docs.deepseek.com/quick_start/pricing
  // Off-peak rates; peak hours (01:00-04:00 and 06:00-10:00 UTC, Mon-Fri) bill
  // at 2x. V4.1 Flash repriced 2026-09-10; `deepseek-v4-flash` now runs on it.
  "deepseek-flash": {
    input: 15,
    output: 60,
    cachedInput: 0.3,
    peak: DEEPSEEK_PEAK,
  },
  "deepseek-v4-pro": {
    input: 66,
    output: 198,
    cachedInput: 2.2,
    peak: DEEPSEEK_PEAK,
  },
  "deepseek-v4-flash": {
    input: 15,
    output: 60,
    cachedInput: 0.3,
    peak: DEEPSEEK_PEAK,
  },

  // Perplexity — https://docs.perplexity.ai/docs/getting-started/pricing
  // Responses carry the billed amount (`usage.cost.total_cost`), which is used
  // when present. The request fee below is the default (low) search context.
  // Sonar is supported until 2026-09-27, then replaced by the Agent API.
  sonar: { input: 100, output: 100, requestFee: 0.5 },
  "sonar-pro": { input: 300, output: 1500, requestFee: 0.6 },
  // Not a real model ID: Pro Search is sonar-pro with search_type "pro"
  "sonar-pro-search": { input: 300, output: 1500, requestFee: 1.4 },
  "sonar-reasoning-pro": { input: 200, output: 800, requestFee: 0.6 },
  "sonar-deep-research": {
    input: 200,
    output: 800,
    citationTokens: 200,
    reasoningTokens: 300,
    searchCall: 0.5,
  },

  // LM Studio / custom OpenAI-compatible servers — self-hosted, no per-token cost
  "qwen3-8b": { input: 0, output: 0 },
  "qwen3-14b": { input: 0, output: 0 },
  "qwen3-30b-a3b": { input: 0, output: 0 },
  "qwen2.5-coder-14b-instruct": { input: 0, output: 0 },
  "mistral-7b-instruct-v0.3": { input: 0, output: 0 },
  "deepseek-r1-distill-qwen-7b": { input: 0, output: 0 },
  "gemma-3-4b-it": { input: 0, output: 0 },
  "gemma-3-12b-it": { input: 0, output: 0 },
  "gemma-3-27b-it": { input: 0, output: 0 },
  "qwen2.5-vl-3b-instruct": { input: 0, output: 0 },
  "qwen2.5-vl-7b-instruct": { input: 0, output: 0 },
  "qwen2.5-vl-32b-instruct": { input: 0, output: 0 },
  "qwen2.5-vl-72b-instruct": { input: 0, output: 0 },
  "glm-4v-9b": { input: 0, output: 0 },
  "pixtral-12b-2409": { input: 0, output: 0 },
  "olmocr-2-7b-1025": { input: 0, output: 0 },
  "janus-pro-7b": { input: 0, output: 0 },

  // Jev (TypeSafe AI) -- https://docs.typesafe.ai (confirmed 2026-09-23).
  // $0.042 / 1M input tokens = 4.2 cents / 1M; output tokens are free since
  // Jev never generates text, only a typed answer per declared question.
  "jev-latest": { input: 4.2, output: 0 },
  "jev-preview": { input: 4.2, output: 0 },
  "jev-1.13.0": { input: 4.2, output: 0 },

  // Image-generation models. No token billing: `input`/`output` are 0 and
  // `imageOutput` is cents per generated image. Where a vendor's per-image
  // price varies by resolution, a representative tier is used (see comments);
  // re-verify against the vendor's pricing page before relying on exact cents.
  // ByteDance Seedream -- https://docs.byteplus.com/docs/en/modelark/model-pricing
  "dola-seedream-5-5-261028": { input: 0, output: 0, imageOutput: 3.5 }, // $0.020 low-res / $0.035 high-res
  "dola-seedream-5-0-pro-260628": { input: 0, output: 0, imageOutput: 4.5 }, // $0.045 (≤2.61MP) / $0.09 above
  "dola-seedream-5-0-flash-260915": { input: 0, output: 0, imageOutput: 1.8 }, // $0.018
  "seedream-5-0-lite-260128": { input: 0, output: 0, imageOutput: 3.5 }, // $0.035
  "seedream-4-5-251128": { input: 0, output: 0, imageOutput: 4.0 }, // $0.04
  "seedream-4-0-250828": { input: 0, output: 0, imageOutput: 3.0 }, // $0.03
  "seededit-3-0-i2i-250628": { input: 0, output: 0, imageOutput: 3.0 }, // $0.03
  // Black Forest Labs FLUX -- https://bfl.ai/pricing
  "flux-pro-1.1": { input: 0, output: 0, imageOutput: 4.0 }, // $0.04
  "flux-pro-1.1-ultra": { input: 0, output: 0, imageOutput: 6.0 }, // $0.06
  "flux-dev": { input: 0, output: 0, imageOutput: 2.5 }, // $0.025
  "flux-kontext-pro": { input: 0, output: 0, imageOutput: 4.0 }, // $0.04
  "flux-kontext-max": { input: 0, output: 0, imageOutput: 8.0 }, // $0.08
  "flux-2-pro": { input: 0, output: 0, imageOutput: 3.0 }, // $0.03/MP (first MP; +$0.015/addl)
  "flux-3-image": { input: 0, output: 0, imageOutput: 4.8 }, // $0.048 at 1K (higher at 1.5K+)
  // Ideogram -- https://ideogram.ai/pricing?pricing_tab=api
  "ideogram-3": { input: 0, output: 0, imageOutput: 6.0 }, // Default $0.06
  "ideogram-3-turbo": { input: 0, output: 0, imageOutput: 3.0 }, // Turbo $0.03
  "ideogram-3-quality": { input: 0, output: 0, imageOutput: 9.0 }, // Quality $0.09
  // Recraft -- https://www.recraft.ai/docs/api-reference/pricing
  recraftv4_1: { input: 0, output: 0, imageOutput: 3.5 },
  recraftv4_1_flash_v2: { input: 0, output: 0, imageOutput: 0.7 },
  recraftv4_1_pro: { input: 0, output: 0, imageOutput: 21 },
  recraftv4_1_vector: { input: 0, output: 0, imageOutput: 8 },
  recraftv4_1_pro_vector: { input: 0, output: 0, imageOutput: 30 },
  recraftv4_1_utility: { input: 0, output: 0, imageOutput: 3.5 },
  recraftv4_1_utility_pro: { input: 0, output: 0, imageOutput: 21 },
  recraftv4_1_utility_vector: { input: 0, output: 0, imageOutput: 8 },
  recraftv4_1_utility_pro_vector: { input: 0, output: 0, imageOutput: 30 },
  recraftv3: { input: 0, output: 0, imageOutput: 4.0 }, // $0.04 raster
  recraftv3_vector: { input: 0, output: 0, imageOutput: 8.0 }, // $0.08 vector
  recraftv2: { input: 0, output: 0, imageOutput: 2.2 }, // $0.022 raster
  // Stability AI -- https://docs.stability.ai/pricing (1 credit = $0.01)
  "stable-image-ultra": { input: 0, output: 0, imageOutput: 8.0 }, // 8 credits
  "stable-image-core": { input: 0, output: 0, imageOutput: 3.0 }, // 3 credits
  "sd3.5-large": { input: 0, output: 0, imageOutput: 6.5 }, // 6.5 credits
  "sd3.5-large-turbo": { input: 0, output: 0, imageOutput: 4.0 }, // 4 credits
  "sd3.5-medium": { input: 0, output: 0, imageOutput: 3.5 }, // 3.5 credits
  // xAI Grok Imagine -- https://docs.x.ai
  "grok-imagine-image-2.0": { input: 0, output: 0, imageOutput: 4.0 }, // $0.04
  "grok-imagine-image": { input: 0, output: 0, imageOutput: 2.0 }, // $0.02
  // Luma Photon -- https://docs.lumalabs.ai
  "photon-1": { input: 0, output: 0, imageOutput: 1.5 }, // $0.015 / 1080p image
  "photon-flash-1": { input: 0, output: 0, imageOutput: 0.2 }, // $0.002
  // Alibaba Qwen-Image -- https://www.alibabacloud.com/help/en/model-studio
  "qwen-image-3.0-pro": { input: 0, output: 0, imageOutput: 3.4 }, // ~$0.034 (1K)
  "qwen-image-2.0": { input: 0, output: 0, imageOutput: 2.5 }, // ~$0.025 (estimate)
  // Runway Gen-4 -- https://docs.dev.runwayml.com/guides/pricing
  gen4_image: { input: 0, output: 0, imageOutput: 8.0 }, // 5 credits @720p, 8 @1080p
  gen4_image_turbo: { input: 0, output: 0, imageOutput: 2.0 }, // 2 credits
  // Leonardo.ai -- pay-as-you-go; the adapter reads the response `cost`. These
  // are fallbacks used only if that is absent.
  "lucid-origin": { input: 0, output: 0, imageOutput: 4.0 },
  "lucid-realism": { input: 0, output: 0, imageOutput: 4.0 },
  "phoenix-1.0": { input: 0, output: 0, imageOutput: 4.0 },
  // fal.ai -- the adapter reads the `unit_price` fal returns; these are
  // fallbacks for the common suggestions.
  "fal-ai/flux/dev": { input: 0, output: 0, imageOutput: 2.5 }, // $0.025/image
  "fal-ai/flux/schnell": { input: 0, output: 0, imageOutput: 0.3 },
  "fal-ai/flux-pro/v1.1": { input: 0, output: 0, imageOutput: 4.0 },
  "fal-ai/fast-sdxl": { input: 0, output: 0, imageOutput: 0.5 },
  "fal-ai/qwen-image": { input: 0, output: 0, imageOutput: 2.5 },
  "fal-ai/luma-photon": { input: 0, output: 0, imageOutput: 1.9 }, // $0.019/MP
  // Audio (text-to-speech): billed per character by the adapter (billedCostCents).
  // ElevenLabs -- https://elevenlabs.io/pricing/api ($0.08 / $0.04 per 1K chars).
  eleven_multilingual_v2: { input: 0, output: 0 },
  eleven_v4: { input: 0, output: 0 },
  eleven_v3: { input: 0, output: 0 },
  eleven_flash_v2_5: { input: 0, output: 0 },
  // Video: billed per second of output by the adapter (billedCostCents).
  // Kling -- https://kling.ai/document-api/pricing; MiniMax Hailuo.
  "kling-2.6": { input: 0, output: 0, videoOutput: 420 }, // ~$0.07/s @1080p -> cents/min
  "kling-2.5-turbo": { input: 0, output: 0, videoOutput: 420 },
  "kling-4.0": { input: 0, output: 0, videoOutput: 1410 }, // ~$0.235/s @1080p
  "kling-4.0-flash": { input: 0, output: 0, videoOutput: 564 },
  "MiniMax-Hailuo-2.3": { input: 0, output: 0 },
  "MiniMax-Hailuo-02": { input: 0, output: 0 },
  "T2V-01-Director": { input: 0, output: 0 },
  "T2V-01": { input: 0, output: 0 },
};

// Default pricing for unknown models
for (const models of Object.values(AUDIO_OPERATIONS)) {
  for (const [id, operation] of Object.entries(models)) {
    MODEL_CAPABILITIES[id] = {
      voiceInput: operation === "transcribe",
      voiceOutput: operation === "voice",
      audioOutput: operation === "audio",
      musicOutput: operation === "music",
      musicInput: operation === "music" && id.endsWith("/audio-to-audio"),
      audioInput: operation === "audio" && id.endsWith("/audio-to-audio"),
      imageOutput: false,
      videoOutput: false,
      visionInput: false,
      videoInput: false,
    };
  }
}
for (const [id, requestFee] of Object.entries({
  "fal-ai/stable-audio-3/small/sfx/audio-to-audio": 2.4,
  "fal-ai/stable-audio-3/small/music/audio-to-audio": 2.48,
  "fal-ai/stable-audio-3/small/music/text-to-audio": 2.17,
  "lyria-3.5": 8,
  "lyria-3-clip-preview": 4,
  "fal-ai/stable-audio-3/small/sfx/text-to-audio": 2.06,
  "fal-ai/stable-audio-3/small/music/base/text-to-audio": 2.81,
}))
  MODEL_PRICING[id] = { input: 0, output: 0, requestFee };
for (const id of Object.keys(AUDIO_OPERATIONS.self_hosted_audio ?? {})) {
  MODEL_PRICING[id] = { input: 0, output: 0 };
}
for (const [id, audioInput] of Object.entries({
  "nova-3": 0.52,
  scribe_v2: 22 / 60,
  "voxtral-mini-transcribe-3-0": 0.35,
  "gpt-transcribe": 0.45,
  "whisper-1": 0.6,
  "gpt-4o-transcribe": 0.6,
  "gpt-4o-mini-transcribe": 0.3,
}))
  MODEL_PRICING[id] = { input: 0, output: 0, audioInput };

Object.assign(MODEL_PRICING, {
  "gpt-4o-transcribe": {
    input: 250,
    output: 1000,
    audioTokenInput: 600,
    audioInput: 0.6,
  },
  "gpt-4o-mini-transcribe": {
    input: 125,
    output: 500,
    audioTokenInput: 300,
    audioInput: 0.3,
  },
  "gemini-3.8-flash-tts": { input: 50, output: 900 },
  "gpt-4o-mini-tts": { input: 60, output: 1200, audioOutput: 1.5 },
});
for (const [id, characterInputPerThousand] of Object.entries({
  "tts-1": 1.5,
  "tts-1-hd": 3,
  "aura-2-thalia-en": 3,
  "voxtral-mini-tts-3-0": 1.3,
}))
  MODEL_PRICING[id] = { input: 0, output: 0, characterInputPerThousand };

export const DEFAULT_MODEL_PRICING: ModelPricing = { input: 100, output: 300 };

// =============================================================================
// Helper Functions
// =============================================================================

/**
 * Get provider configuration by ID.
 * @param providerId - The provider identifier (e.g., "openai", "anthropic")
 * @returns The provider config or undefined if not found
 */
export function getProviderById(
  providerId: LlmProvider
): ProviderConfig | undefined {
  return PROVIDERS.find(p => p.id === providerId);
}

/**
 * Get the list of model IDs for a given provider.
 * @param providerId - The provider identifier
 * @returns Array of model ID strings
 */
export function getModelsForProvider(providerId: LlmProvider): string[] {
  return PROVIDER_MODELS[providerId] ?? [];
}

/**
 * Get capabilities for a specific model (vision, audio, video I/O).
 * Returns empty object for unknown models (permissive by default).
 * @param model - The model identifier
 * @returns Model capabilities
 */
export function getModelCapabilities(model: string): ModelCapabilities {
  return MODEL_CAPABILITIES[model] ?? {};
}

/** Self-hosted models cost nothing per token, whatever they are called. */
const FREE_PRICING: ModelPricing = { input: 0, output: 0 };

/**
 * Snapshot suffixes providers append to a model they report back:
 * `gpt-4.1-mini-2025-04-14` (OpenAI) and `claude-haiku-4-5-20251001`
 * (Anthropic, for an alias).
 */
const SNAPSHOT_SUFFIX = /-(\d{4}-\d{2}-\d{2}|\d{8})$/;

export interface ModelPricingLookup {
  /** The provider serving the model. `lm_studio` is always free. */
  provider?: LlmProvider;
  /** The model the endpoint asked for, tried when the reported one is unknown. */
  configuredModel?: string | null;
}

function catalogPricing(model: string | null | undefined) {
  if (!model) return undefined;
  return (
    MODEL_PRICING[model] ?? MODEL_PRICING[model.replace(SNAPSHOT_SUFFIX, "")]
  );
}

/**
 * Pricing for a model, or undefined when the catalog does not know it.
 *
 * Tries the model as reported, then without a snapshot suffix, then the same
 * for `configuredModel`.
 */
export function findModelPricing(
  model: string,
  options: ModelPricingLookup = {}
): ModelPricing | undefined {
  if (options.provider === "lm_studio") return FREE_PRICING;
  const found =
    catalogPricing(model) ?? catalogPricing(options.configuredModel);
  if (found || options.provider !== "openrouter") return found;
  // OpenRouter names a model `vendor/model`; the vendor's own id follows the
  // slash. Only for OpenRouter: Groq's catalog ids contain a slash too.
  const vendorId = (id: string | null | undefined) =>
    id?.includes("/") ? id.slice(id.indexOf("/") + 1) : undefined;
  return (
    catalogPricing(vendorId(model)) ??
    catalogPricing(vendorId(options.configuredModel))
  );
}

/**
 * Get pricing for a specific model (cents per 1M tokens).
 * Returns DEFAULT_MODEL_PRICING for unknown models, and zero for any model on a
 * self-hosted (`lm_studio`) server.
 * @param model - The model identifier, as reported by the provider
 * @param options - Provider and configured model, for a more reliable match
 * @returns Model pricing
 */
export function getModelPricing(
  model: string,
  options: ModelPricingLookup = {}
): ModelPricing {
  return findModelPricing(model, options) ?? DEFAULT_MODEL_PRICING;
}

/**
 * Get the provider for a given model name.
 * Searches through PROVIDER_MODELS to find which provider owns this model.
 */
export function getProviderForModel(model: string): LlmProvider {
  for (const [provider, models] of Object.entries(PROVIDER_MODELS)) {
    if (models.includes(model)) {
      return provider as LlmProvider;
    }
  }
  // Default to openai for unknown models (OpenAI-compatible format)
  return "openai";
}
