"use client";

import { useEffect, useMemo, useState } from "react";
import { clsx } from "clsx";

const BASE_PROMPT = "Professional LinkedIn portrait, cinematic lighting, photorealistic, 85mm lens, f/1.8";
const NEGATIVE = "cartoon, drawing, deformed face, watermark, text, logo, casual clothing, hat, sunglasses, blurry";

const VIBE_MAP: Record<string, string> = {
  Executive: "confident posture, tailored suit, boardroom ambiance, warm golden hour glow",
  Innovator: "modern minimalist studio, subtle tech glow (blue accents), forward-leaning energy",
  "Trusted Advisor": "soft window light, warm smile, bookshelf background, approachable",
  Creative: "dramatic chiaroscuro lighting, textured backdrop, artistic but polished",
  Disruptor: "bold composition, punchy contrast, dynamic camera angle, futuristic backlighting"
};

const STYLE_MAP: Record<string, string> = {
  "Teal/Orange": "cinematic color grading: teal shadows, amber highlights",
  "Moody Noir": "high-contrast monochrome, film grain, dramatic rim light",
  "Golden Hour": "sunset backlight, lens flare, warm skin tones"
};

type StyleKey = keyof typeof STYLE_MAP;

type Check = {
  id: string;
  label: string;
  status: "pass" | "warn";
  detail?: string;
};

function formatPrompt(parts: string[]) {
  return parts
    .map((part) => part.trim())
    .filter((part) => part.length > 0)
    .join(", ");
}

function getIntensityLabel(value: number) {
  if (value < 30) return "Subtle";
  if (value < 70) return "Balanced";
  return "Dramatic";
}

export default function HomePage() {
  const [customPrompt, setCustomPrompt] = useState("");
  const [intensity, setIntensity] = useState(55);
  const [style, setStyle] = useState<StyleKey>("Teal/Orange");
  const [selectedTags, setSelectedTags] = useState<string[]>(["Executive"]);
  const [originalUrl, setOriginalUrl] = useState<string | null>(null);
  const [imageMeta, setImageMeta] = useState<{ width: number; height: number } | null>(null);
  const [imageElement, setImageElement] = useState<HTMLImageElement | null>(null);

  useEffect(() => {
    return () => {
      if (originalUrl) URL.revokeObjectURL(originalUrl);
    };
  }, [originalUrl]);

  const vibePrompt = useMemo(() => {
    return selectedTags.map((tag) => VIBE_MAP[tag]).join(", ");
  }, [selectedTags]);

  const positivePrompt = useMemo(() => {
    return formatPrompt([BASE_PROMPT, vibePrompt, customPrompt, STYLE_MAP[style]]);
  }, [customPrompt, vibePrompt, style]);

  const linkedInChecks: Check[] = useMemo(() => {
    const ratio = imageMeta ? imageMeta.width / imageMeta.height : 1;
    const portraitish = ratio > 0.8 && ratio < 1.3;
    const intensitySafe = intensity <= 85;
    const uploadReady = Boolean(originalUrl);

    return [
      {
        id: "face",
        label: "Face visibility",
        status: uploadReady && portraitish ? "pass" : "warn",
        detail: uploadReady ? (portraitish ? "Centered crop ready" : "Adjust framing for a square ratio") : "Upload a clear portrait"
      },
      {
        id: "distortion",
        label: "No distortion",
        status: intensitySafe ? "pass" : "warn",
        detail: intensitySafe ? "Natural rendering" : "Lower intensity for LinkedIn compliance"
      }
    ];
  }, [imageMeta, intensity, originalUrl]);

  const processedUrl = useMemo(() => {
    if (!imageElement) return null;

    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    canvas.width = 400;
    canvas.height = 400;

    const { naturalWidth, naturalHeight } = imageElement;
    const size = Math.min(naturalWidth, naturalHeight);
    const sx = (naturalWidth - size) / 2;
    const sy = (naturalHeight - size) / 2;

    const intensityFactor = intensity / 100;

    let filter = `contrast(${1 + intensityFactor * 0.25}) saturate(${1 + intensityFactor * 0.3}) brightness(${1 + intensityFactor * 0.05})`;
    if (style === "Moody Noir") {
      filter = `grayscale(${0.6 + intensityFactor * 0.4}) contrast(${1.2 + intensityFactor * 0.4}) brightness(${1 - intensityFactor * 0.05})`;
    }

    ctx.filter = filter;
    ctx.drawImage(imageElement, sx, sy, size, size, 0, 0, 400, 400);
    ctx.filter = "none";

    const overlayStrength = 0.18 + intensityFactor * 0.25;

    if (style === "Teal/Orange") {
      const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
      gradient.addColorStop(0, `rgba(0, 135, 155, ${overlayStrength})`);
      gradient.addColorStop(1, `rgba(244, 162, 97, ${overlayStrength * 0.85})`);
      ctx.globalCompositeOperation = "overlay";
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.globalCompositeOperation = "source-over";
    }

    if (style === "Golden Hour") {
      const gradient = ctx.createRadialGradient(200, 120, 40, 200, 200, 280);
      gradient.addColorStop(0, `rgba(255, 196, 115, ${overlayStrength * 1.1})`);
      gradient.addColorStop(1, `rgba(255, 87, 34, ${overlayStrength * 0.35})`);
      ctx.globalCompositeOperation = "soft-light";
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.globalCompositeOperation = "source-over";
    }

    if (style === "Moody Noir") {
      ctx.globalCompositeOperation = "lighten";
      ctx.fillStyle = `rgba(255, 255, 255, ${0.05 + intensityFactor * 0.1})`;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.globalCompositeOperation = "multiply";
      ctx.fillStyle = `rgba(0, 0, 0, ${0.35 + intensityFactor * 0.25})`;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.globalCompositeOperation = "source-over";
    }

    return canvas.toDataURL("image/jpeg", 0.92);
  }, [imageElement, intensity, style]);


  const handleFile = (file: File) => {
    const url = URL.createObjectURL(file);
    setOriginalUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return url;
    });
    setImageElement(null);
    setImageMeta(null);
  };

  const handleDownload = () => {
    if (!processedUrl) return;
    const link = document.createElement("a");
    link.href = processedUrl;
    link.download = "linkedin-cinematic-portrait.jpg";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const badgeStatus = linkedInChecks.every((check) => check.status === "pass");

  return (
    <main className="mx-auto flex min-h-screen max-w-6xl flex-col gap-8 px-6 py-12">
      <header className="flex flex-col gap-3 text-center md:text-left">
        <span className="text-sm uppercase tracking-[0.3em] text-zinc-400">LinkedIn Portrait Studio</span>
        <h1 className="text-3xl font-semibold md:text-4xl">Craft a cinematic, LinkedIn-safe headshot in minutes</h1>
        <p className="text-zinc-400">
          Upload a photo, curate the vibe, and export a polished 400x400 portrait engineered for LinkedIn.
        </p>
      </header>

      <section className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <div className="flex flex-col gap-6">
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-6 shadow-lg shadow-black/20">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold">Upload Zone</h2>
              <span
                className={clsx(
                  "flex items-center gap-2 rounded-full px-3 py-1 text-xs font-medium",
                  badgeStatus ? "bg-emerald-500/15 text-emerald-300" : "bg-amber-500/15 text-amber-200"
                )}
              >
                <span className="text-xl leading-none">{badgeStatus ? "✅" : "⚠"}</span>
                LinkedIn-safe check
              </span>
            </div>

            <label
              className={clsx(
                "group flex cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-zinc-700 bg-zinc-950/70 px-6 py-12 text-center transition hover:border-accent-teal/60 hover:bg-zinc-900/50",
                originalUrl && "border-solid border-accent-teal/40"
              )}
            >
              <input
                className="hidden"
                type="file"
                accept="image/*"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) {
                    handleFile(file);
                  }
                }}
              />
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-zinc-900/70">
                <span className="text-2xl text-accent-teal">⬆</span>
              </div>
              <div>
                <p className="text-lg font-medium">Drag & drop your portrait</p>
                <p className="text-sm text-zinc-500">High-resolution JPG or PNG works best</p>
              </div>
            </label>

            <ul className="mt-6 space-y-3 text-sm text-zinc-400">
              {linkedInChecks.map((check) => (
                <li key={check.id} className="flex items-start gap-3">
                  <span className="mt-0.5 text-lg">{check.status === "pass" ? "✅" : "⚠"}</span>
                  <div>
                    <p className="font-medium text-zinc-200">{check.label}</p>
                    {check.detail ? <p className="text-xs text-zinc-500">{check.detail}</p> : null}
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-6 shadow-lg shadow-black/20">
            <h2 className="text-lg font-semibold">Vibe Coder Panel</h2>
            <p className="mb-4 text-sm text-zinc-500">Pick the energy, tweak the intensity, dial in your cinematic palette.</p>

            <div className="flex flex-wrap gap-3">
              {Object.keys(VIBE_MAP).map((tag) => {
                const active = selectedTags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    className={clsx(
                      "rounded-full border px-4 py-1 text-sm font-medium transition",
                      active
                        ? "border-accent-teal/70 bg-accent-teal/10 text-accent-teal"
                        : "border-zinc-700 bg-transparent text-zinc-400 hover:border-accent-teal/50 hover:text-zinc-200"
                    )}
                    onClick={() => {
                      setSelectedTags((prev) => {
                        if (prev.includes(tag)) {
                          return prev.filter((item) => item !== tag);
                        }
                        return [...prev, tag];
                      });
                    }}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>

            <div className="mt-6">
              <label className="text-sm font-medium text-zinc-200">Describe your professional energy</label>
              <textarea
                className="mt-2 min-h-[90px] w-full resize-y rounded-xl border border-zinc-700 bg-zinc-950/50 p-3 text-sm text-zinc-200 placeholder:text-zinc-500 focus:border-accent-teal/70 focus:outline-none"
                value={customPrompt}
                placeholder="Describe your professional energy..."
                onChange={(event) => setCustomPrompt(event.target.value)}
              />
            </div>

            <div className="mt-6 space-y-2">
              <label className="flex items-center justify-between text-sm font-medium text-zinc-200">
                Intensity
                <span className="text-xs text-zinc-500">{getIntensityLabel(intensity)}</span>
              </label>
              <input
                type="range"
                min={10}
                max={100}
                value={intensity}
                onChange={(event) => setIntensity(Number(event.target.value))}
                className="w-full accent-[#00bcd4]"
              />
              <div className="flex justify-between text-xs text-zinc-500">
                <span>Subtle</span>
                <span>Dramatic</span>
              </div>
            </div>

            <div className="mt-6">
              <span className="text-sm font-medium text-zinc-200">Cinematic Style</span>
              <div className="mt-3 grid gap-3 sm:grid-cols-3">
                {(Object.keys(STYLE_MAP) as StyleKey[]).map((option) => {
                  const active = style === option;
                  return (
                    <button
                      key={option}
                      type="button"
                      className={clsx(
                        "rounded-xl border px-3 py-3 text-left text-sm transition",
                        active
                          ? "border-accent-teal/70 bg-accent-teal/10 text-accent-teal"
                          : "border-zinc-700 text-zinc-300 hover:border-accent-teal/40"
                      )}
                      onClick={() => setStyle(option)}
                    >
                      <p className="font-semibold">{option}</p>
                      <p className="text-xs text-zinc-500">{STYLE_MAP[option]}</p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-6 shadow-lg shadow-black/10">
            <h2 className="text-lg font-semibold">Prompt Blueprint</h2>
            <div className="mt-4 grid gap-4 text-sm">
              <div>
                <div className="text-xs uppercase tracking-[0.25em] text-zinc-500">Positive Prompt</div>
                <div className="mt-2 rounded-xl border border-zinc-800 bg-zinc-950/70 p-4 text-zinc-200">{positivePrompt}</div>
              </div>
              <div>
                <div className="text-xs uppercase tracking-[0.25em] text-zinc-500">Negative Prompt</div>
                <div className="mt-2 rounded-xl border border-zinc-800 bg-zinc-950/70 p-4 text-zinc-400">{NEGATIVE}</div>
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-6">
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-6 shadow-lg shadow-black/10">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Preview</h2>
              <div className="rounded-full border border-zinc-700 px-3 py-1 text-xs text-zinc-400">LinkedIn crop: 400 × 400</div>
            </div>

            <div className="mt-6 grid gap-4 lg:grid-cols-2">
              <figure className="group relative aspect-square overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950/40">
                {originalUrl ? (
                  <>
                    <img
                      src={originalUrl}
                      alt="Original portrait"
                      className="h-full w-full object-cover"
                      onLoad={(event) => {
                        const target = event.currentTarget;
                        setImageElement(target);
                        setImageMeta({ width: target.naturalWidth, height: target.naturalHeight });
                      }}
                    />
                    <figcaption className="absolute bottom-3 left-3 rounded-full bg-zinc-900/70 px-3 py-1 text-xs uppercase tracking-[0.25em] text-zinc-300">
                      Original
                    </figcaption>
                  </>
                ) : (
                  <div className="flex h-full flex-col items-center justify-center gap-2 text-center text-sm text-zinc-500">
                    <span className="text-3xl">📷</span>
                    Waiting for upload
                  </div>
                )}
              </figure>

              <figure
                className={clsx(
                  "group relative aspect-square overflow-hidden rounded-2xl border border-accent-teal/50 bg-zinc-950/50 shadow-glow",
                  !processedUrl && "border-zinc-800 shadow-none"
                )}
              >
                {processedUrl ? (
                  <img src={processedUrl} alt="Cinematic output" className="h-full w-full object-cover" />
                ) : originalUrl ? (
                  <div className="flex h-full flex-col items-center justify-center gap-2 text-center text-sm text-zinc-500">
                    <span className="text-3xl">🎞️</span>
                    Processing cinematic look…
                  </div>
                ) : (
                  <div className="flex h-full flex-col items-center justify-center gap-2 text-center text-sm text-zinc-500">
                    <span className="text-3xl">🎬</span>
                    Upload to generate output
                  </div>
                )}
                <figcaption className="absolute bottom-3 left-3 flex items-center gap-2 rounded-full bg-accent-teal/15 px-3 py-1 text-xs uppercase tracking-[0.25em] text-accent-teal">
                  Cinematic Output
                </figcaption>
                <div className="pointer-events-none absolute inset-3 border border-white/20" />
              </figure>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-800 bg-zinc-950/60 p-4 text-sm text-zinc-400">
              <div className="flex items-center gap-3">
                <span className="rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.25em] text-emerald-300">Auto-check</span>
                <span>{linkedInChecks.every((check) => check.status === "pass") ? "Ready for LinkedIn" : "Tweak settings for best results"}</span>
              </div>
              <button
                type="button"
                onClick={handleDownload}
                disabled={!processedUrl}
                className={clsx(
                  "flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition",
                  processedUrl
                    ? "border-accent-teal/70 bg-accent-teal/20 text-accent-teal hover:bg-accent-teal/30"
                    : "cursor-not-allowed border-zinc-700 bg-transparent text-zinc-500"
                )}
              >
                <span>⬇</span>
                Download 400×400 (Use on LinkedIn)
              </button>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
