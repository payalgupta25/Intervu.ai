import time
from faster_whisper import WhisperModel

print("Loading Whisper model...")

start = time.time()

model = WhisperModel(
    "small",
    device="cpu",
    compute_type="int8"
)   

print(f"Model loaded in {time.time() - start:.2f} seconds.\n")

audio_file = "harvard.wav"

segments, info = model.transcribe(
    audio_file,
    beam_size=5
)

print("Detected language:", info.language)
print("Probability:", round(info.language_probability, 2))
print("\nTranscript:\n")

for segment in segments:
    print(segment.text)