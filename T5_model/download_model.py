from transformers import T5Tokenizer, T5ForConditionalGeneration
import os

model_name = "t5-small"
save_path = "./t5_local_model"

os.makedirs(save_path, exist_ok=True)

print("Downloading tokenizer...")
tokenizer = T5Tokenizer.from_pretrained(model_name)

print("Downloading model...")
model = T5ForConditionalGeneration.from_pretrained(model_name)

print("Saving tokenizer and model locally...")
tokenizer.save_pretrained(save_path)
model.save_pretrained(save_path)

print(f"Model saved successfully at: {save_path}")