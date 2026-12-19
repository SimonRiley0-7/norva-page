"""
Modal + vLLM batched inference server for Norva (`norva-gemma3-12b-merged`).

Serves the fine-tuned Gemma 3 12B model from the `norva-model-weights` Modal Volume
on a single `L4` (24 GB) GPU using FP8 quantization (`--quantization fp8`),
continuous batching (`--max-num-seqs 32`), and scale-to-zero (`scaledown_window=60`)
to stay well inside Modal's $30/mo credit.

Deploy:
  modal deploy ml/modal_serve_gemma3_12b.py

Test locally/remotely after deploy:
  curl -X POST https://<your-modal-url>/generate-batch \\
    -H "Content-Type: application/json" \\
    -H "Authorization: Bearer <NORVA_MODEL_API_KEY>" \\
    -d '{"items":[{"messages":[{"role":"user","content":"..."}]}]}'
"""

from __future__ import annotations

import os
from typing import Any

import modal

try:
    from fastapi import HTTPException, Request
except ImportError:  # Local machine without fastapi installed
    HTTPException = Exception  # type: ignore[misc,assignment]
    Request = Any  # type: ignore[misc,assignment]

APP_NAME = "norva-gemma3-12b-serve"
VOLUME_NAME = "norva-model-weights"
MODEL_PATH = "google/gemma-3-12b-it"

app = modal.App(APP_NAME)
volume = modal.Volume.from_name(VOLUME_NAME, create_if_missing=True)

image = (
    modal.Image.from_registry("nvidia/cuda:12.4.1-devel-ubuntu22.04", add_python="3.11")
    .pip_install(
        "vllm>=0.8.2",
        "flashinfer-cubin",
        "ninja",
        "transformers>=4.50.0",
        "fastapi[standard]>=0.115.0",
        "pydantic>=2.10.0",
    )
    .env({
        "CUDA_HOME": "/usr/local/cuda",
        "FLASHINFER_DISABLE_VERSION_CHECK": "1",
        "VLLM_USE_FLASHINFER_SAMPLER": "0",
        "HF_HOME": "/weights/hf-cache",
    })
)


@app.cls(
    image=image,
    gpu="L4",
    volumes={"/weights": volume},
    secrets=[
        modal.Secret.from_name("norva-inference-secret"),
        modal.Secret.from_name("huggingface-secret"),
    ],
    scaledown_window=60,  # Scale to zero 60s after batch finishes
    max_containers=1,
)
class NorvaModelServer:
    @modal.enter()
    def load_engine(self) -> None:
        from transformers import AutoTokenizer
        from vllm import LLM

        volume.reload()
        hf_token = (os.environ.get("HF_TOKEN") or "").strip() or None
        self.tokenizer = AutoTokenizer.from_pretrained(MODEL_PATH, token=hf_token)
        self.llm = LLM(
            model=MODEL_PATH,
            quantization="fp8",
            dtype="bfloat16",
            max_model_len=2048,
            max_num_seqs=32,
            gpu_memory_utilization=0.90,
            enforce_eager=True,
            limit_mm_per_prompt={"image": 0},
        )
        volume.commit()

    def _verify_auth(self, authorization: str | None) -> None:
        expected = (os.environ.get("NORVA_MODEL_API_KEY") or "").strip()
        if not expected:
            return
        if not authorization or authorization != f"Bearer {expected}":
            raise HTTPException(status_code=401, detail="Unauthorized")

    @modal.fastapi_endpoint(method="POST")
    def generate_batch(self, payload: dict[str, Any], request: Request) -> dict[str, Any]:
        """
        Accepts:
          {
            "items": [{ "id": "...", "messages": [{"role": "system"|"user", "content": "..."}] }],
            "max_tokens": 180,
            "temperature": 0.4
          }
        Processes all items together in one continuous vLLM batch.
        """
        from vllm import SamplingParams

        auth_header = request.headers.get("authorization")
        self._verify_auth(auth_header)

        items = payload.get("items") or []
        if not items:
            return {"results": []}

        max_tokens = min(int(payload.get("max_tokens", 180)), 320)
        temperature = float(payload.get("temperature", 0.4))

        prompts: list[str] = []
        ids: list[str] = []
        for idx, item in enumerate(items):
            msgs = item.get("messages") or []
            prompt_text = self.tokenizer.apply_chat_template(
                msgs,
                tokenize=False,
                add_generation_prompt=True,
            )
            prompts.append(prompt_text)
            ids.append(str(item.get("id", idx)))

        sampling = SamplingParams(
            temperature=temperature,
            top_p=0.9,
            max_tokens=max_tokens,
            stop=["<end_of_turn>"],
        )

        outputs = self.llm.generate(prompts, sampling)
        results = []
        for item_id, out in zip(ids, outputs):
            text = out.outputs[0].text.strip() if out.outputs else ""
            results.append({"id": item_id, "reply": text})

        return {"count": len(results), "results": results}

    @modal.fastapi_endpoint(method="GET")
    def health(self) -> dict[str, str]:
        return {"status": "ok", "model": "norva-gemma3-12b-fp8"}
