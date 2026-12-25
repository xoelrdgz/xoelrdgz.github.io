---
layout: writeup
title: "Meowstro: Teaching Chopin to a Dumb Transformer"
description: "Training a 14M-parameter causal Music Transformer from scratch in PyTorch on MAESTRO v3.0.0 - from CPU chaos to polyphonic piano."
topics:
  - Machine Learning
  - PyTorch
  - Audio
difficulty: intermediate
featured: true
homepage_rank: 1
last_updated: 2026-12-25
---

I've long wondered, how little math, compute, and patience does it take to train a causal Transformer from scratch to play classical piano? No starting weights, no audio codec, no fancy framework - just a couple hundred lines of PyTorch, 1,276 concert MIDI files from MAESTRO v3.0.0, my laptop's CPU (briefly embarrassed), and forty-five minutes on a rented Tesla T4.

The very first model, with 1.82M parameters on my laptop, played nothing like Frédéric Chopin at all, but rather sounded as if some very heavily caffeinated cat had been sliding sideways across a Steinway. I'll keep that audio around. The most useful thing I got out of the entire project was the chance to examine in detail *why* it sounded awful. But when the same architecture was scaled up to 14.27M parameters on a GPU, it could at least hold a chord properly and respect the note-on/note-off syntax of MIDI. It knows key signatures, and can join a mid-phrase after Bach without immediately setting itself on fire.

## Project Summary

| Property | CPU Baseline | GPU Final |
|----------|--------------|-----------|
| **Dataset** | MAESTRO v3.0.0 (1,276 pieces) | MAESTRO v3.0.0 (1,276 pieces) |
| **Token Split** | 21.38M train / 2.42M val / 2.79M test | 21.38M train / 2.42M val / 2.79M test |
| **Vocabulary** | 274 discrete MIDI tokens | 274 discrete MIDI tokens |
| **Architecture** | `d_model=192`, 4 layers, 6 heads, `d_ff=512` | `d_model=384`, 8 layers, 6 heads, `d_ff=1024` |
| **Parameters** | 1,823,808 (1.82M) | 14,267,520 (14.27M) |
| **Context Window** | 256 tokens (~5.4 s median) | 1,024 tokens (~22.7 s median) |
| **Hardware** | AMD Ryzen 5 5500U (6 cores) | NVIDIA Tesla T4 (16 GB, `sm_75`) |
| **Compute Budget** | 36 min wall time, local | 45 min wall time, ~0.95 compute units |
| **Tokens Seen** | 8.19M (2,000 steps, 0.38 epochs) | 163.84M (10,000 steps, 7.66 epochs) |
| **Best Validation Loss** | 2.567 nats (`ppl = 13.03`) | 1.767 nats (`ppl = 5.85`) |
| **Best `NOTE_ON` Loss** | 3.007 nats (~20.2 keys/attack) | 1.872 nats (~6.5 keys/attack) |

The composers with the most works in the MAESTRO v3.0.0 dataset are all Romantic or polyphonic composers. The most represented is Chopin, with 201 works, then Schubert (186), Beethoven (146), Bach (145) and Liszt (131). This is an excellent way for a small model to be tested, since any error (like dropping the damper, or counting the wrong number of beats) will be obvious.

---

## Tokenizing Piano Into 274 Integers

A piano keyboard is a far nicer thing for the poor little Transformer to predict than a 44.1 kHz raw waveform of air pressure. So every performance is encoded as a flat sequence of discrete MIDI events, represented as compact `uint16` NumPy arrays:

| Token Range | Count | Event |
|-------------|-------|-------|
| `0` | 1 | `<PAD>` |
| `1` | 1 | `<BOS>` (piece boundary) |
| `2..89` | 88 | `NOTE_ON(21..108)` (A0 to C8) |
| `90..177` | 88 | `NOTE_OFF(21..108)` (A0 to C8) |
| `178..257` | 80 | `TIME_SHIFT(1..80)` in 20 ms steps, up to 1.6 s |
| `258..273` | 16 | `VELOCITY(0..15)` quantized loudness bins |

That yields a vocabulary of **274 tokens** and an average rate of **37.25 tokens/second** across the 159.4 hours of training audio.

### Sustain Pedal Baked Into Note Durations

In piano concert music, the sustain pedal (`CC64`) is used all the time. So it's not such a good idea to simply eliminate `CC64` from the tokenizer. If we do, then all those legato arpeggios played on the sustain pedal become dry, staccato harpsichord. On the other hand, adding explicit pedal-on and pedal-off tokens would burn through context length and require the model to remember the pedal state across many bars.

Instead, the `midi_to_notes` function takes care of `CC64` (for `value >= 64`) automatically during parsing. When you release a key with the pedal held down, that pitch goes into a `sustained` dictionary. A `NOTE_OFF` is only generated for that pitch when the pedal is eventually released (or the same pitch is played again).

This lets us keep the vocabulary size to only 274 tokens, but still capture the actual length of the note as heard on a piano. And to avoid some unnecessary tokens, we only generate a `VELOCITY` token when the quantized bin it's in has changed from the previous `NOTE_ON`.

### Respecting Piece Boundaries and Safe Transposition

Since `train.npy` is all 962 training pieces, joined by `<BOS>`, a random slice would quite likely end up taking some finale bars of Beethoven and sticking them to the beginning of some Debussy prelude. The `PieceSampler` finds all the `<BOS>` indices and allows sampling within only a single piece. It also ensures that 5% of training windows actually start on `<BOS>`, rather than only starting mid-phrase. Thus the model can also practice unconditionally generating music, rather than always continuing from the middle of some phrase.

To augment the data, I apply a random transpose (up to ±5 semitones) to each training window. This costs almost nothing, and gives us an 11× increase in the number of harmonic possibilities. One common bug here (if you're not careful) is that if you simply clamp each note to be in [21,108], then chords will be moved to either end of the piano and you won't get a proper interval. Worse, if you transpose `NOTE_ON` but not the corresponding `NOTE_OFF`, you'll get keys that are never closed. The correct way to do the transpose is to find a safe amount that the lowest and highest note in the window can be shifted.

```python
def transpose_window(
    seq: np.ndarray,
    rng: np.random.Generator,
    max_semitones: int = 5,
) -> np.ndarray:
    if max_semitones <= 0:
        return seq
    mask = (seq >= NOTE_ON_OFFSET) & (seq < TIME_SHIFT_OFFSET)
    if not np.any(mask):
        return seq
    pitches = (seq[mask].astype(np.int32) - NOTE_ON_OFFSET) % NUM_PITCHES + MIN_PITCH
    lo = max(-max_semitones, MIN_PITCH - int(pitches.min()))
    hi = min(max_semitones, MAX_PITCH - int(pitches.max()))
    if lo > hi:
        return seq
    shift = int(rng.integers(lo, hi + 1))
    if shift == 0:
        return seq
    out = seq.copy()
    out[mask] = (out[mask].astype(np.int32) + shift).astype(seq.dtype)
    return out
```

Wait - why does `out[mask] += shift` work cleanly on both `NOTE_ON` and `NOTE_OFF` without crossing token ranges? Because `lo` and `hi` guarantee every pitch stays inside `[21, 108]`, so `NOTE_ON` stays inside `[2, 89]` and `NOTE_OFF` stays inside `[90, 177]`. Zero clamping, zero orphaned note-offs.

---

## The Architecture (From Scratch in PyTorch)

The model defined in `model.py` is a pared-down version of what you might call a "standard" modern decoder-only Transformer, keeping only the parts that make a difference.

It uses Pre-RMSNorm before the attention and MLP sublayers, and the variance reduction is explicitly cast to FP32 to avoid overflowing or underflowing under FP16 autocast on a T4.

The queries and keys are RoPE'd (`theta = 10000`). Since music is all about the relative distances between harmonic and rhythmic events rather than absolute bar numbers, RoPE is well suited to it.

The feed-forward blocks are SwiGLU (i.e., `w2(silu(w1(x)) * w3(x))`), and all the linear layers are bias-free.

The token embedding table is tied to the `lm_head` (saving about 105k parameters in the 14M model).

The standard `Normal(0, 0.02)` initialization is used everywhere, but the output projections of the residuals (`attn.proj` and `mlp.w2`) are scaled by `0.02 / sqrt(2 * n_layers)` so that their variances are stable at step 0.

```python
class RMSNorm(nn.Module):
    def __init__(self, dim: int, eps: float = 1e-6):
        super().__init__()
        self.eps = eps
        self.weight = nn.Parameter(torch.ones(dim))

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        x_f = x.float()
        norm = x_f.pow(2).mean(-1, keepdim=True).add(self.eps).rsqrt()
        return (x_f * norm * self.weight.float()).to(x.dtype)
```

For inference, I used a **KV-cache with strided re-prefill**. When the cache reaches its `ctx_len`, it's discarded from the oldest `stride = min(64, ctx_len // 4)` tokens forward and then the remaining tail of the cache is re-prefilled in one go, rather than shifting positionally at each step.

One more PyTorch gotcha to be aware of is in `F.scaled_dot_product_attention` when used for cached decoding - if `T_q == 1` and `T_k > 1` and `is_causal=True` is passed, then columns `k > 0` will be masked rather than allowing this new query to attend to the whole past cache. All tokens but the first will be left in the dark! Explicitly handling this branch will sort it out.

```python
if kv_cache is None:
    out = F.scaled_dot_product_attention(q, k, v, dropout_p=dropout_p, is_causal=True)
elif T_q == 1:
    # Avoid SDPA bug with is_causal=True when T_q=1 and T_k>1.
    out = F.scaled_dot_product_attention(q, k, v, dropout_p=dropout_p, is_causal=False)
else:
    q_pos = torch.arange(T_q, device=x.device).unsqueeze(1)
    k_pos = torch.arange(T_k, device=x.device).unsqueeze(0)
    attn_mask = k_pos <= (T_k - T_q + q_pos)
    out = F.scaled_dot_product_attention(
        q, k, v, attn_mask=attn_mask, dropout_p=dropout_p, is_causal=False
    )
```

All audio samples below are rendered locally from MIDI token streams using `synth.py` backed by **FluidSynth + `FluidR3_GM.sf2`** (a sampled General MIDI grand piano with concert reverb, peak-normalized to `-1.5 dBFS`, and encoded to 192 kbps MP3 via `ffmpeg`). If neither `fluidsynth` nor a `.sf2` file is installed, `synth.py` automatically falls back to my original zero-dependency additive NumPy piano synthesizer (7 stiff/inharmonic partials, unison string detuning, 6 ms hammer transient, pitch-dependent decay, stereo panning, and Schroeder comb reverb).

---

## Act I: The CPU Run (Or: A Cat Walking Across a Steinway)

Before spending a single compute unit, I ran an end-to-end baseline on my laptop's Ryzen 5 5500U: **1.82M parameters**, `ctx_len = 256` (a goldfish memory of roughly **5.4 seconds** of median piano), `2,000` steps, **8.19M tokens** (0.38 epochs), finished in **36 minutes** (`2,141 s`).

Benchmarking the CPU loop surfaced two hardware quirks right away:

- **Physical cores beat SMT by 11%**: capping threads to 6 physical cores ran at **`4,101 tok/s`**, whereas letting PyTorch saturate all 12 SMT threads dropped throughput to **`3,680 tok/s`** from cache and contention overhead.
- **Emulated `bfloat16` is a trap without AVX-512**: toggling BF16 on this Zen 2 chip ran **12.9× slower** than plain FP32. No AVX-512 BF16 instructions, no party.

Here is the proud graduate of 36 minutes of laptop fan noise:

<audio controls preload="none" style="width: 100%; margin: 0.35rem 0 1rem;">
  <source src="/assets/meowstro/cpu_cat_on_keys.mp3" type="audio/mpeg">
</audio>

That does, unfortunately, sound to me a bit like a cat stomping on the sustain pedal and bickering over which note on a chromatic scale is which. The numbers agree, though:

- The validation set has a cross-entropy of 2.567 nats (val_ppl = 13.03).
- The `NOTE_ON` tokens have a cross-entropy of 3.007 nats. Since `exp(3.007) ≈ 20.2`, the model can be thought of as effectively rolling a 20-sided die when it chooses the next key to press. Chopin, to my knowledge, did not compose the *Revolutionary Etude* with a D20.
- 13.8% of the `NOTE_OFF` tokens are for keys that were never struck. Almost one in seven!
- 13.5% of the `NOTE_ON` tokens are for keys that are already playing. Nearly one in seven!

On the other hand, at least the pipeline worked all the way from input to output, and all bugs in tokenization and evaluation were found and fixed, and I'll always have that lower bound to aim for.

---

## Act II: Scaling to 14.27M Parameters on a Tesla T4

Then I tried scaling the same architecture up to **14,267,520 parameters**: `d_model = 384`, `n_layers = 8`, `n_heads = 6`, `d_ff = 1024`, `dropout = 0.08`, **`ctx_len = 1024`** (**22.7 s** median context; that's four times the memory horizon, so it can actually remember where a key phrase came from).

It was trained by running the whole thing (except for a few bits I adapted to run in Colab) via `run_colab.py` using AdamW with `fused=True`, `betas=(0.9, 0.95)`, `weight_decay=0.1` (but only on weights that are two-dimensional or more, not the embedding weights), `grad_clip=1.0`, `batch_size=16` (`16,384` tokens per training step). The learning rate began at `6e-4` for the first 5% of steps and then decayed with a cosine curve down to `6e-5`. Also, to save time, there are no `.item()` calls to synchronize CPU/GPU during training.

### The PyTorch / Turing BF16 Trap

Colab gave me one of its Tesla T4 GPUs (code name `sm_75`, a.k.a. Turing). With PyTorch 2.14 and `torch.cuda.is_bf16_supported()` == `True`, Colab proudly informs me I have bfloat16 support. But since Turing GPUs do not have BF16 tensor cores, Colab is actually performing BF16 operations using software emulation, and I see a throughput around 14.5k tokens/second. Switching explicitly to `--amp fp16` and `GradScaler`, throughput jumps up to 62–67k tokens/second (peaking at 67,317 tokens/second and settling at around 62.2–62.6k tokens/second) - 4.6× faster! That is why `RMSNorm` keeps the reduction in FP32, and why `run_colab.py` specifies `T4 -> fp16` explicitly rather than depending on `auto`.

Over the course of 10,000 steps (163.84M tokens, ~7.66 epochs, 45.0 minutes, ~0.95 compute units), the validation loss slowly decreases. No spikes, no signs of overfitting:

- At step 10,000 (the best checkpoint) validation loss is `1.767` (`1.7666`) and `val_ppl = 5.85`.
- The best `NOTE_ON` loss is `1.872` (`1.8722`). This cuts the number of candidate keys that could be played next from around 20.2 to around `exp(1.872) ≈ 6.5` - roughly a diatonic scale's worth of plausible continuations.

![Training loss, NOTE_ON loss, and perplexity curves for the 14.27M Music Transformer](/assets/meowstro/loss_curve.png){:loading="lazy"}

Observe, by the way, that the validation loss was still gently sloping downward at step 10,000 (1.779 at step 8,500 → 1.775 at step 9,000 → 1.770 at step 9,500 → 1.767 at step 10,000). The model hadn't saturated - I simply stopped when my meager budget said "enough piano for today."

---

## Listen to It Actually Learn (Step 0 → Step 10,000)

Each of the four checkpoints below was sampled from `<BOS>` with `T = 0.95` and `top_p = 0.92`, and the audio was generated with the same FluidSynth + `FluidR3_GM.sf2` setup.

**Step 0 - Untrained model (`val_loss = 5.725`, `val_ppl = 306.5`)**
Nothing but random noise from the 88 keyboard notes. Play it on the real grand piano sample, and you'd be forgiven for thinking it's a **horror movie jumpscare**. 68% of the `NOTE_OFF` tokens are just made up, and 45% of the `NOTE_ON` tokens try to play notes that have already been playing. On average, there are 14.6 notes playing all at once - roughly three pianists slamming their elbows on the keyboard during a horror movie slasher reveal.

<audio controls preload="none" style="width: 100%; margin: 0.35rem 0 1rem;">
  <source src="/assets/meowstro/gpu_step0_init.mp3" type="audio/mpeg">
</audio>

**Step 1,000 - Early (`val_loss = 2.314`, `val_ppl = 10.12`, 16.38M tokens)**
After less than five minutes on the T4, it has already crushed the 36-minute CPU baseline. Mean polyphony snaps from 14.6 down to 3.53 notes, orphan `NOTE_OFF` crashes from 67.8% to 7.3%, and the register collapses out of the extreme bass/treble cliffs into the middle octaves. It sounds like a nervous student improvising without a left hand, which is already a dramatic promotion over an elbow.

<audio controls preload="none" style="width: 100%; margin: 0.35rem 0 1rem;">
  <source src="/assets/meowstro/gpu_step1000_early.mp3" type="audio/mpeg">
</audio>

**Step 5,000 - Mid (`val_loss = 1.863`, `val_ppl = 6.44`, 81.92M tokens)**
Syntax errors are basically extinct (0.50% orphan `NOTE_OFF`, 0.46% repeated `NOTE_ON`). Krumhansl-Schmuckler tonal consistency actually peaks at `0.85 ± 0.08`, right inside the real MAESTRO band, and chords resolve like intentional voice-leading instead of lucky accidents.

<audio controls preload="none" style="width: 100%; margin: 0.35rem 0 1rem;">
  <source src="/assets/meowstro/gpu_step5000_mid.mp3" type="audio/mpeg">
</audio>

**Step 10,000 - Final (`val_loss = 1.767`, `val_ppl = 5.85`, 163.84M tokens)**
Only 0.09% orphan `NOTE_OFF`, 132.8 average notes per 512-token window (dead-on with real MAESTRO's 132.8), and polyphony divergence of 0.23 against the real dataset's own 0.24 self-divergence. Locally, the syntax and chords are solid - it plays real voicings, holds dampers properly, and drops the "random keyboard smash" energy. Over a full 30 seconds, though, you can clearly hear that **nobody is actually behind the wheel**: local harmony works, long-term melodic narrative does not. It plays safer and gentler than a real virtuoso (`vel μ=45` vs Chopin's `vel μ=79` in the excerpt below) and wanders wherever the next plausible chord points - the completely natural ceiling of a 14M causal Transformer peering through a 1,024-token window with no hierarchical form.

<audio controls preload="none" style="width: 100%; margin: 0.35rem 0 1rem;">
  <source src="/assets/meowstro/gpu_step10000_final.mp3" type="audio/mpeg">
</audio>

Lined up next to each other, the piano rolls illustrate the change in style: a horizontal smear from left to right at step 0; dots and dashes at step 1,000; clear, voiced chords at step 10,000. Compared to the real Chopin, whose piano rolls stretch across MIDI 31-92 easily, it's a bit humbling, really.

![Piano rolls comparing step 0, early, final, and real MAESTRO Chopin](/assets/meowstro/piano_rolls.png){:loading="lazy"}

---

## Temperature Sweep (`T = 0.7`, `0.95`, `1.3`)

The sampling temperature proves an unexpectedly forthright way to adjust the balance between grammar and daring. All three sweeps use the top checkpoint (step 10,000) with `top_p = 0.92`, and the results are based on 8 samples of 512 tokens.

**`T = 0.7` - Polite, spotless, slightly stuck in a loop**
No mistakes in the syntax, but some timidity is apparent; for example, the number of notes played drops to `79.1 ± 60.7` as some samples decide to settle down on a long, comfortable chord and refuse to move on.

<audio controls preload="none" style="width: 100%; margin: 0.35rem 0 1rem;">
  <source src="/assets/meowstro/gpu_T0.7.mp3" type="audio/mpeg">
</audio>

**`T = 0.95` - Sweet spot**
Balanced phrasing, dense enough to move forward, clean enough that you rarely hear a stuck note. (This is the same sampling setting used for the step 10,000 milestone clip above.)

<audio controls preload="none" style="width: 100%; margin: 0.35rem 0 1rem;">
  <source src="/assets/meowstro/gpu_T0.95.mp3" type="audio/mpeg">
</audio>

**`T = 1.3` - Total fever dream**

Melodically it's actually not all that far from real MAESTRO (`0.16` difference in melodic intervals), because it stops being scared of wide leaps. To human ears, though, it's an unhinged, caffeinated hallucination: average polyphony nearly doubles (`6.58` voices), notes pile up in dizzying clusters, and syntax errors creep back up toward ~2%. Very entertaining; not exactly recital material.

<audio controls preload="none" style="width: 100%; margin: 0.35rem 0 1rem;">
  <source src="/assets/meowstro/gpu_T1.3.mp3" type="audio/mpeg">
</audio>

| Metric | `T = 0.7` | `T = 0.95` | `T = 1.3` | MAESTRO Real |
|--------|-----------|------------|-----------|--------------|
| **Tonal Consistency (KS)** ↑ | 0.75 ± 0.06 | **0.80 ± 0.13** | 0.70 ± 0.17 | 0.84 ± 0.10 |
| **Interval JS Div.** ↓ | 0.49 ± 0.22 | 0.28 ± 0.11 | **0.16 ± 0.04** | 0.21 ± 0.08 |
| **Polyphony JS Div.** ↓ | 0.51 ± 0.14 | **0.23 ± 0.13** | 0.30 ± 0.15 | 0.24 ± 0.10 |
| **Mean Polyphony (voices)** | 3.66 ± 1.90 | **3.48 ± 2.54** | 6.58 ± 1.60 | 3.79 ± 1.75 |
| **Notes / 512 tokens** | 79.1 ± 60.7 | **132.8 ± 11.9** | 144.1 ± 9.1 | 132.8 ± 11.0 |
| **Orphan `NOTE_OFF` (%)** ↓ | **0.0%** | 0.09% | 1.77% | 0.0% |
| **Repeated `NOTE_ON` (%)** ↓ | **0.0%** | 0.61% | 2.05% | 0.0% |
| **Unclosed Notes** | 2.1 ± 2.3 | 4.6 ± 4.6 | 6.6 ± 4.1 | 4.3 ± 2.7 |

---

## Finishing Chopin and Bach

To test the model's unconditional generation, we ask it to come up with something to play. To test whether it actually pays attention to what's already playing, we give it some more notes to add.

Here's the actual music that we're using as a reference - **Frédéric Chopin's *Etude Op. 10 No. 12*** - again, through the same FluidSynth + `FluidR3_GM.sf2` setup so you can focus on the model's output rather than the piano.

<audio controls preload="none" style="width: 100%; margin: 0.35rem 0 1rem;">
  <source src="/assets/meowstro/real_chopin_reference.mp3" type="audio/mpeg">
</audio>

Now, feeding a 128-token Chopin prompt (`data/tokens/prompt_chopin.npy`) and asking the 14.27M model to finish the thought (`T = 0.95`, `top_p = 0.92`):

<audio controls preload="none" style="width: 100%; margin: 0.35rem 0 1rem;">
  <source src="/assets/meowstro/gpu_continuation_chopin.mp3" type="audio/mpeg">
</audio>

And for an out-of-distribution test from the **held-out MAESTRO test split**, a 128-token prompt from **Johann Sebastian Bach, *Prelude and Fugue in G-sharp Minor, WTC I, BWV 863*** (`seed = 100`, 512 generated tokens, 30.85 s total):

<audio controls preload="none" style="width: 100%; margin: 0.35rem 0 1rem;">
  <source src="/assets/meowstro/gpu_continuation_bach.mp3" type="audio/mpeg">
</audio>

To be completely honest about the results: **Chopin's *Revolutionary Etude* eats this model alive.** Once the 128-token opening hands over those furious, rolling left-hand arpeggios, the 14.27M Transformer clearly gets overwhelmed and goes off the rails within seconds - it simply cannot keep up with that level of rhythmic tension or follow the chord changes. With **Bach (*WTC I, BWV 863*)**, it holds its composure much better: the calmer pulse and cleaner Baroque voice-leading give it something it can actually hang onto, so even though it eventually drifts away from pure counterpoint, the continuation stays surprisingly musical instead of immediately imploding.

---

## What the Attention Heads Learned & Quantitative Scorecard

To check that the model wasn't merely learning n-grams, I looked at the causal self-attention weights of the best checkpoint on a slice of 48 tokens (`[136:184]`) from Chopin's *Etude Op. 10 No. 12*. Four clear roles leapt out at me, with no supervision at all:

- **Layer 2, Head 2 - Local / prev-token** (`diag k−1 mass = 0.37`): a crisp diagonal hugging the immediately preceding token, tying together, for example, `VELOCITY` and the following `NOTE_ON`.
- **Layer 7, Head 1 - `TIME_SHIFT` focus** (`DT mass = 0.62`): vertical columns locked onto `TIME_SHIFT` tokens, allowing it to follow the rhythm of the bar.
- **Layer 0, Head 2 - `NOTE_ON` tracking** (`prior ON = 0.67`): two-thirds of this head's attention mass goes back to prior `NOTE_ON` events. This is exactly what you need to know which keys are currently held down so you stop emitting orphan `NOTE_OFF` tokens out of nowhere.
- **Layer 7, Head 2 - Long-range context** (`mean dist = 15.6 tok`): stretches back many chords and events to carry phrase-level harmony forward.

![Causal self-attention heads from the best checkpoint](/assets/meowstro/attention_maps.png){:loading="lazy"}

Rather than comparing generated samples against some particular target, `analyze.py` computes histograms over 40 disjoint `<BOS>`-anchored 512-token validation windows, 20 of which will be used as the targets for Jensen-Shannon divergence. The other 20 are the held-out **MAESTRO Real** samples that will serve as the baseline. Each of the generated conditions is evaluated over 8 samples of 512 tokens, sampled at `T = 0.95, top_p = 0.92`.

![Musical and syntactic metrics across training checkpoints](/assets/meowstro/metrics_progression.png){:loading="lazy"}

| Metric | Step 0 (Init) | CPU 1.82M (Final) | GPU 14.27M (Final) | MAESTRO Real |
|--------|---------------|-------------------|--------------------|--------------|
| **Validation Loss (nats)** ↓ | 5.725 | 2.567 | **1.767** | - |
| **Perplexity** ↓ | 306.5 | 13.03 | **5.85** | - |
| **`NOTE_ON` Loss (nats)** ↓ | 5.738 | 3.007 | **1.872** | - |
| **Tonal Consistency (KS)** ↑ | 0.55 ± 0.15 | 0.68 ± 0.17 | **0.80 ± 0.13** | 0.84 ± 0.10 |
| **Interval JS Div.** ↓ | 0.29 ± 0.02 | **0.23 ± 0.09** | 0.28 ± 0.11 | 0.21 ± 0.08 |
| **Polyphony JS Div.** ↓ | 0.84 ± 0.07 | 0.30 ± 0.11 | **0.23 ± 0.13** | 0.24 ± 0.10 |
| **Mean Polyphony (voices)** | 14.60 ± 0.74 | 5.20 ± 1.92 | **3.48 ± 2.54** | 3.79 ± 1.75 |
| **Notes / 512 tokens** | 164.9 ± 7.7 | 124.8 ± 12.6 | **132.8 ± 11.9** | 132.8 ± 11.0 |
| **Orphan `NOTE_OFF` (%)** ↓ | 67.78% | 13.78% | **0.09%** | 0.00% |
| **Repeated `NOTE_ON` (%)** ↓ | 44.87% | 13.50% | **0.61%** | 0.00% |
| **Unclosed Notes** | 43.5 ± 3.8 | 6.4 ± 2.9 | **4.6 ± 4.6** | 4.3 ± 2.7 |

An amusing side note is that the CPU's baseline actually performs slightly better on raw `interval_js` than the GPU model does (`0.23` vs `0.28`). This isn't due to the cat's musical virtuosity - with `T = 0.95` and a 20-sided pitch uncertainty, this semi-random spritzing of intervals tends to flatten out the histogram, since it's a common feature of Romantic piano leaps, even if the harmony is nonsensical. As always, be sure to listen to the audio while looking at the histograms.

---

## What I'd Push Next

1. **Upgrade past `FluidR3_GM.sf2` to a dedicated multi-velocity concert grand library**: swapping the original NumPy additive fallback for FluidSynth + `FluidR3_GM.sf2` already made every chord, damper release, and horror-movie `step 0` elbow smash dramatically clearer; moving to a heavyweight Steinway/Yamaha SF2 or SFZ (with richer sympathetic string resonance) would push the realism even further.
2. **Double the context window to `2048` tokens (~45 s)**: 22.7 seconds lets the model finish a phrase, not a movement. With `ctx_len = 2048`, ABA themes and left-hand bass patterns could actually return intact.
3. **Composer conditioning**: prepend a special token for the top composers (Chopin, Bach, Beethoven, Liszt, Debussy) so the prompt can steer whether the continuation leans Baroque counterpoint or late-Romantic rubato instead of splitting the difference between both.
4. **Longer schedule**: `val_loss` was still ticking down at step 10,000. On a T4 in FP16, another hour (~1.3 compute units) would push well past 15 epochs or support a 25–30M-parameter model cleanly.

For 0.95 compute units and a single weekend of PyTorch, turning a 20-sided-die cat on keys into a 14.27M-parameter Transformer that writes clean polyphonic chords and tracks `NOTE_ON` state inside its own attention heads feels like a remarkably good trade.

---

## References & Code

- **Source code:** [github.com/xoelrdgz/meowstro](https://github.com/xoelrdgz/meowstro)
- **Music Transformer:** Cheng-Zhi Anna Huang et al. (2018), *Music Transformer: Generating Music with Long-Term Structure*, ICLR 2019 ([arXiv:1809.04281](https://arxiv.org/abs/1809.04281))
- **MAESTRO Dataset:** Curtis Hawthorne et al. (2019), *Enabling Factorized Piano Music Modeling and Generation with the MAESTRO Dataset*, ICLR 2019 ([arXiv:1810.12247](https://arxiv.org/abs/1810.12247))
- **RoPE:** Jianlin Su et al. (2021), *RoFormer: Enhanced Transformer with Rotary Position Embedding* ([arXiv:2104.09864](https://arxiv.org/abs/2104.09864))
- **RMSNorm:** Biao Zhang & Rico Sennrich (2019), *Root Mean Square Layer Normalization*, NeurIPS 2019 ([arXiv:1910.07467](https://arxiv.org/abs/1910.07467))
- **SwiGLU:** Noam Shazeer (2020), *GLU Variants Improve Transformer* ([arXiv:2002.05202](https://arxiv.org/abs/2002.05202))
