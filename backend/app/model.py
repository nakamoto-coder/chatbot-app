import os
import torch
from transformers import AutoModelForCausalLM, AutoTokenizer
from typing import List, Dict

DEFAULT_MODEL_ID = os.getenv("MODEL_ID", "Qwen/Qwen2.5-1.5B-Instruct")

class LocalChatModel:
    def __init__(self, model_id: str | None = None):
        model_id = model_id or DEFAULT_MODEL_ID
        self.model_id = model_id
        self.tokenizer = AutoTokenizer.from_pretrained(model_id, use_fast=True)
        self.model = AutoModelForCausalLM.from_pretrained(
            model_id,
            torch_dtype=torch.float32,
            device_map="cpu",
        )
        self.model.eval()

    def generate(self, history: List[Dict[str, str]], temperature: float, max_new_tokens: int, top_p: float) -> str:
        # history is list of {role, content} items
        # Build chat prompt using tokenizer's chat template if available
        if hasattr(self.tokenizer, "apply_chat_template"):
            prompt = self.tokenizer.apply_chat_template(
                history, tokenize=False, add_generation_prompt=True
            )
            inputs = self.tokenizer([prompt], return_tensors="pt")
        else:
            # Fallback: naive concatenation
            prompt = ""
            for m in history:
                prompt += f"{m['role'].upper()}: {m['content']}\n"
            prompt += "ASSISTANT:"
            inputs = self.tokenizer([prompt], return_tensors="pt")

        input_ids = inputs.input_ids
        with torch.no_grad():
            output_ids = self.model.generate(
                input_ids=input_ids,
                max_new_tokens=max_new_tokens,
                do_sample=True,
                temperature=temperature,
                top_p=top_p,
                pad_token_id=self.tokenizer.eos_token_id,
            )

        # Decode only the generated continuation
        generated = self.tokenizer.decode(output_ids[0][input_ids.shape[-1]:], skip_special_tokens=True)
        return generated.strip()
