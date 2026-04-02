import re
import pickle
import torch
import torch.nn as nn
from nltk.tokenize import word_tokenize
import nltk

nltk.download("punkt")

# -------------------------------
# Attention
# -------------------------------
class Attention(nn.Module):
    def __init__(self, hidden_dim):
        super().__init__()
        self.attn = nn.Linear(hidden_dim * 2, hidden_dim)
        self.v = nn.Linear(hidden_dim, 1, bias=False)

    def forward(self, hidden, encoder_outputs):
        batch_size = encoder_outputs.shape[0]
        src_len = encoder_outputs.shape[1]

        hidden = hidden[-1].unsqueeze(1).repeat(1, src_len, 1)

        energy = torch.tanh(self.attn(torch.cat((hidden, encoder_outputs), dim=2)))
        attention = self.v(energy).squeeze(2)

        return torch.softmax(attention, dim=1)


# -------------------------------
# Encoder
# -------------------------------
class Encoder(nn.Module):
    def __init__(self, input_dim, emb_dim, hidden_dim, num_layers, dropout):
        super().__init__()
        self.embedding = nn.Embedding(input_dim, emb_dim)
        self.lstm = nn.LSTM(
            emb_dim,
            hidden_dim,
            num_layers=num_layers,
            dropout=dropout if num_layers > 1 else 0,
            batch_first=True
        )
        self.dropout = nn.Dropout(dropout)

    def forward(self, src):
        embedded = self.dropout(self.embedding(src))
        outputs, (hidden, cell) = self.lstm(embedded)
        return outputs, hidden, cell   # ✅ IMPORTANT CHANGE


# -------------------------------
# Decoder WITH ATTENTION
# -------------------------------
class Decoder(nn.Module):
    def __init__(self, output_dim, emb_dim, hidden_dim, num_layers, dropout):
        super().__init__()

        self.embedding = nn.Embedding(output_dim, emb_dim)

        self.lstm = nn.LSTM(
            emb_dim + hidden_dim,   # ✅ IMPORTANT
            hidden_dim,
            num_layers=num_layers,
            dropout=dropout if num_layers > 1 else 0,
            batch_first=True
        )

        self.fc_out = nn.Linear(hidden_dim, output_dim)
        self.dropout = nn.Dropout(dropout)

        self.attention = Attention(hidden_dim)   # ✅ ADD

    def forward(self, input_token, hidden, cell, encoder_outputs):
        input_token = input_token.unsqueeze(1)

        embedded = self.dropout(self.embedding(input_token))

        # -------- ATTENTION --------
        a = self.attention(hidden, encoder_outputs).unsqueeze(1)
        context = torch.bmm(a, encoder_outputs)

        rnn_input = torch.cat((embedded, context), dim=2)

        output, (hidden, cell) = self.lstm(rnn_input, (hidden, cell))

        prediction = self.fc_out(output.squeeze(1))

        return prediction, hidden, cell


# -------------------------------
# Seq2Seq
# -------------------------------
class Seq2Seq(nn.Module):
    def __init__(self, encoder, decoder, device):
        super().__init__()
        self.encoder = encoder
        self.decoder = decoder
        self.device = device


# -------------------------------
# Clean text
# -------------------------------
def clean_text(text):
    text = text.lower()
    text = re.sub(r"[^a-z0-9\s]", " ", text)
    text = re.sub(r"\s+", " ", text).strip()
    return text


# -------------------------------
# Tokens to IDs
# -------------------------------
def tokens_to_ids(tokens, word2idx):
    return [word2idx.get(token, word2idx["unktoken"]) for token in tokens]


# -------------------------------
# Generate summary (UPDATED)
# -------------------------------
def generate_summary(model, text, word2idx, idx2word, device, max_len=50):
    model.eval()

    text = clean_text(text)
    tokens = word_tokenize(text)
    tokens = tokens[:200]

    input_ids = tokens_to_ids(tokens, word2idx)
    src_tensor = torch.tensor(input_ids, dtype=torch.long).unsqueeze(0).to(device)

    with torch.no_grad():
        encoder_outputs, hidden, cell = model.encoder(src_tensor)   # ✅ FIX

    input_token = torch.tensor([word2idx["sostoken"]], dtype=torch.long).to(device)
    summary_tokens = []

    for _ in range(max_len):
        with torch.no_grad():
            output, hidden, cell = model.decoder(
                input_token, hidden, cell, encoder_outputs   # ✅ FIX
            )

        pred_token = output.argmax(1).item()
        pred_word = idx2word[pred_token]

        if pred_word == "eostoken":
            break

        if pred_word not in ["padtoken", "sostoken"]:
            summary_tokens.append(pred_word)

        input_token = torch.tensor([pred_token], dtype=torch.long).to(device)

    return " ".join(summary_tokens)


# -------------------------------
# Load vocab
# -------------------------------
with open("weights/word2idx.pkl", "rb") as f:
    word2idx = pickle.load(f)

with open("weights/idx2word.pkl", "rb") as f:
    idx2word = pickle.load(f)


# -------------------------------
# Device
# -------------------------------
device = torch.device("cuda" if torch.cuda.is_available() else "cpu")


# -------------------------------
# Model setup
# -------------------------------
INPUT_DIM = len(word2idx)
OUTPUT_DIM = len(word2idx)
EMB_DIM = 256
HIDDEN_DIM = 512
NUM_LAYERS = 1
DROPOUT = 0.3

encoder = Encoder(INPUT_DIM, EMB_DIM, HIDDEN_DIM, NUM_LAYERS, DROPOUT)
decoder = Decoder(OUTPUT_DIM, EMB_DIM, HIDDEN_DIM, NUM_LAYERS, DROPOUT)

model = Seq2Seq(encoder, decoder, device).to(device)

model.load_state_dict(torch.load("weights/best_seq2seq_summarizer.pth", map_location=device))
model.eval()


# -------------------------------
# Test input
# -------------------------------
sample_text = input("Enter the text to summarize:  \n")

summary = generate_summary(model, sample_text, word2idx, idx2word, device)

print("Generated Summary:")
print(summary)