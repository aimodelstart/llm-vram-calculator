# LLM VRAM Calculator

Estimate the memory budget for one fully resident decoder-only LLM with conventional full attention on a single GPU. The result separates weights, the attention key/value (KV) cache and an allowance for everything else. It is not a benchmark or a fit guarantee.

## Run

Serve this directory with any static HTTP server. For example:

```sh
python3 -m http.server 8080 --bind 127.0.0.1
```

Then open http://127.0.0.1:8080/. There are no packages to install, external scripts, uploads or analytics. JavaScript is required. Run the independent arithmetic and entry-point tests with `node --test` (Node 20+). The included canonical and single-URL sitemap target the planned GitHub Pages project address. Before enabling a public deployment, confirm that the Pages root actually serves this project there. The page works locally without calling that address.

## Model

- **Weights:** supply GiB for the selected weight files or use `total parameters × effective bits / 8`. “Effective” means an average across resident weight tensors, including quantization overhead you account for; it is not the nominal label of a single quantization. In a fully resident MoE, active parameters are a compute hint, not the size of the resident weight set.
- **KV bytes:** `layers × KV heads × head dimension × tokens per sequence × concurrent sequences × (key bytes + value bytes)`. The two cache tensors count separately. GQA uses KV heads rather than query heads. Here FP16/BF16 store 2 bytes and FP32 stores 4 bytes per element.
- **Total:** add the two estimates and the user-entered allowance. Budget is available GPU memory, not necessarily the number on the product box. GiB uses binary units.

The synthetic defaults (8B parameters, 4.5 effective bits, 32 layers, eight KV heads, 128 head dimension, 8192 tokens, one sequence, 16-bit K and V) yield 4.19 GiB of weights and 1.00 GiB of KV. Adding 1.50 GiB yields a 6.69 GiB estimate. Two equally full sequences yield 2.00 GiB of KV. No hardware or model was benchmarked.

The formula is **not** for sliding-window or hybrid attention, recurrent state, latent attention, speculative models, quantized KV block layouts, unequal K/V head dimensions, unequal sequence lengths, prefix sharing, offload or multiple GPUs. File size can differ from loaded allocations. Cache preallocation/padding, workspaces, activations, graphs and drivers can change GPU use.

## Scope: calculators, runtimes, and a practical guide

| Resource | What it covers | How it compares or complements this calculator |
| --- | --- | --- |
| [Hugging Face Accelerate memory estimator](https://huggingface.co/docs/accelerate/main/usage_guides/model_size_estimator) | Estimates model parameter size / largest layer across data types. | Adds an explicit context/concurrency calculation for conventional attention; does not infer architecture from a Hub repo. |
| [llama.cpp server](https://github.com/ggml-org/llama.cpp/blob/master/tools/server/README.md) | Actual runtime options for context, parallel slots, cache types and GPU layer placement. | Models independent fully occupied sequences before starting a runtime. It does not interpret a llama.cpp server-wide context option as context per sequence. |
| [vLLM cache configuration](https://github.com/vllm-project/vllm/blob/main/vllm/config/cache.py) | Device memory utilization, explicit cache budgets and runtime-specific cache dtypes, including specialized paths. | Compares transparent arithmetic with an entered budget rather than predicting vLLM's block capacity. |
| **AI Model Start practical guide:** [Check Ollama’s effective context window](https://aimodelstart.com/en/guides/ollama-actual-context-window/) | Shows how to find the context reported for a running Ollama model. | Use that runtime reading to inform the calculator’s token input. The guide is not a memory estimator; AI Model Start maintains both resources. |

Original source code only is licensed under MIT; no third-party model, code, weights or datasets are redistributed.
