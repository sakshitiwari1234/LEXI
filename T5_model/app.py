from flask import Flask, request, jsonify, render_template
from transformers import T5Tokenizer, T5ForConditionalGeneration
import torch
import os

# Flask app
# template_folder="." means index.html is in the same folder as app.py
app = Flask(__name__)

# Local downloaded T5 model path
local_path = os.path.join(os.path.dirname(__file__) , "t5_local_model")

print("Loading tokenizer...")
tokenizer = T5Tokenizer.from_pretrained(local_path, local_files_only=True)

print("Loading model...")
model = T5ForConditionalGeneration.from_pretrained(local_path, local_files_only=True)

# Set model to evaluation mode because we are only generating summary, not training
model.eval()

print("T5 model loaded successfully!")


def generate_summary(text):
    """
    This function takes input text and generates summary using T5 model.
    """

    # T5 expects task prefix like this
    input_text = "summarize: " + text

    # Convert text into token IDs
    inputs = tokenizer.encode(
        input_text,
        return_tensors="pt",
        max_length=512,
        truncation=True
    )

    # Generate summary tokens
    with torch.no_grad():
        summary_ids = model.generate(
            inputs,
            max_length=150,
            min_length=30,
            num_beams=4,
            no_repeat_ngram_size=3,
            early_stopping=True
        )

    # Convert token IDs back to normal text
    summary = tokenizer.decode(summary_ids[0], skip_special_tokens=True)

    return summary


@app.route("/", methods=["GET", "POST"])
def home():
    """
    This route renders the frontend page.
    GET  = show empty page
    POST = take form text, generate summary, show summary on page
    """

    article = ""
    summary = ""

    if request.method == "POST":
        article = request.form.get("article", "").strip()

        if article:
            summary = generate_summary(article)
        else:
            summary = "Please enter some text first."

    return render_template("index.html", article=article, summary=summary)


@app.route("/summarize", methods=["POST"])
def summarize_api():
    """
    This route is for API usage.
    Later Node.js will call this route.
    """

    try:
        data = request.get_json(silent=True) or {}
        text = data.get("text", "").strip()

        if not text:
            return jsonify({"message": "Text is required"}), 400

        summary = generate_summary(text)

        return jsonify({"summary": summary}), 200

    except Exception as e:
        return jsonify({"message": str(e)}), 500


if __name__ == "__main__":
    # use_reloader=False prevents Flask from loading the heavy model twice
    app.run(debug=True, port=5000, use_reloader=False)