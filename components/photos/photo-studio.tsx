"use client";

import Cropper, { type Area } from "react-easy-crop";
import NextImage from "next/image";
import { useCallback, useEffect, useRef, useState, type DragEvent } from "react";
import {
  Camera, Check, Download, FlipHorizontal, LoaderCircle, RotateCcw, RotateCw,
  SlidersHorizontal, Upload, Undo2, Redo2, WandSparkles, X,
} from "lucide-react";
import { Button } from "@/components/ui/button";

type AdjustmentKey = "brightness" | "contrast" | "saturation" | "sharpness" | "warmth" | "exposure";
type Adjustments = Record<AdjustmentKey, number>;
type StudioSnapshot = { zoom: number; rotation: number; flipped: boolean; adjustments: Adjustments; background: string; imageUrl: string; crop: { x: number; y: number } };
type Props = {
  studentId?: string;
  onPhotoReady?: (photo: Blob) => void;
};

const defaults: Adjustments = { brightness: 100, contrast: 100, saturation: 100, sharpness: 0, warmth: 0, exposure: 0 };
const backgrounds = [
  { label: "White", value: "#ffffff" },
  { label: "INU green", value: "#185939" },
  { label: "Soft gradient", value: "linear-gradient(145deg, #ffffff 0%, #dcefe1 100%)" },
];
const adjustmentControls: Array<{ key: AdjustmentKey; label: string; min: number; max: number; step: number }> = [
  { key: "brightness", label: "Brightness", min: 50, max: 150, step: 1 },
  { key: "contrast", label: "Contrast", min: 50, max: 150, step: 1 },
  { key: "saturation", label: "Saturation", min: 0, max: 200, step: 1 },
  { key: "sharpness", label: "Sharpness", min: 0, max: 100, step: 1 },
  { key: "warmth", label: "Warmth", min: -50, max: 50, step: 1 },
  { key: "exposure", label: "Exposure", min: -2, max: 2, step: 0.1 },
];

function rotateSize(width: number, height: number, rotation: number) {
  const radians = (rotation * Math.PI) / 180;
  return {
    width: Math.abs(Math.cos(radians) * width) + Math.abs(Math.sin(radians) * height),
    height: Math.abs(Math.sin(radians) * width) + Math.abs(Math.cos(radians) * height),
  };
}

function makeCroppedPhoto(
  image: HTMLImageElement,
  crop: Area,
  rotation: number,
  flipped: boolean,
  adjustments: Adjustments,
  background: string,
) {
  const rotated = document.createElement("canvas");
  const bounds = rotateSize(image.naturalWidth, image.naturalHeight, rotation);
  rotated.width = Math.ceil(bounds.width);
  rotated.height = Math.ceil(bounds.height);
  const rotatedContext = rotated.getContext("2d");
  if (!rotatedContext) throw new Error("Canvas is not available in this browser.");
  rotatedContext.translate(rotated.width / 2, rotated.height / 2);
  rotatedContext.rotate((rotation * Math.PI) / 180);
  rotatedContext.scale(flipped ? -1 : 1, 1);
  rotatedContext.drawImage(image, -image.naturalWidth / 2, -image.naturalHeight / 2);

  const output = document.createElement("canvas");
  output.width = 600;
  output.height = 800;
  const context = output.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("Canvas is not available in this browser.");
  if (background.startsWith("linear-gradient")) {
    const gradient = context.createLinearGradient(0, 0, output.width, output.height);
    gradient.addColorStop(0, "#ffffff");
    gradient.addColorStop(1, "#dcefe1");
    context.fillStyle = gradient;
  } else {
    context.fillStyle = background;
  }
  context.fillRect(0, 0, output.width, output.height);
  context.filter = `brightness(${adjustments.brightness}%) contrast(${adjustments.contrast}%) saturate(${adjustments.saturation}%)`;
  context.drawImage(rotated, crop.x, crop.y, crop.width, crop.height, 0, 0, output.width, output.height);
  context.filter = "none";

  const pixels = context.getImageData(0, 0, output.width, output.height);
  const data = pixels.data;
  const exposureMultiplier = 2 ** adjustments.exposure;
  const warmth = adjustments.warmth * 0.7;
  for (let index = 0; index < data.length; index += 4) {
    data[index] = Math.min(255, data[index]! * exposureMultiplier + warmth);
    data[index + 1] = Math.min(255, data[index + 1]! * exposureMultiplier);
    data[index + 2] = Math.min(255, data[index + 2]! * exposureMultiplier - warmth);
  }
  if (adjustments.sharpness > 0) applySharpen(data, output.width, output.height, adjustments.sharpness / 100);
  context.putImageData(pixels, 0, 0);

  return output;
}

function applySharpen(data: Uint8ClampedArray, width: number, height: number, amount: number) {
  const source = new Uint8ClampedArray(data);
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const pixel = (y * width + x) * 4;
      for (let channel = 0; channel < 3; channel++) {
        const center = source[pixel + channel] ?? 0;
        const neighbors =
          (source[pixel - width * 4 + channel] ?? 0) +
          (source[pixel + width * 4 + channel] ?? 0) +
          (source[pixel - 4 + channel] ?? 0) +
          (source[pixel + 4 + channel] ?? 0);
        data[pixel + channel] = Math.max(0, Math.min(255, center + (center * 4 - neighbors) * amount * 0.18));
      }
    }
  }
}

async function canvasToBlob(canvas: HTMLCanvasElement, type = "image/webp") {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error("Could not export this image.")), type, 0.9);
  });
}

function imageFromUrl(url: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("This photo could not be opened."));
    image.src = url;
  });
}

export function PhotoStudio({ studentId, onPhotoReady }: Props) {
  const [imageUrl, setImageUrl] = useState("");
  const [originalUrl, setOriginalUrl] = useState("");
  const [renderedPreviewUrl, setRenderedPreviewUrl] = useState("");
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [cropArea, setCropArea] = useState<Area | null>(null);
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [adjustments, setAdjustments] = useState(defaults);
  const [background, setBackground] = useState("#ffffff");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [comparison, setComparison] = useState(50);
  const [history, setHistory] = useState<StudioSnapshot[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [mirrorCamera, setMirrorCamera] = useState(true);
  const [faceResult, setFaceResult] = useState<string[]>([]);
  const fileInput = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);
  const originalImageRef = useRef<HTMLImageElement | null>(null);
  const objectUrlsRef = useRef(new Set<string>());

  const recordHistory = useCallback((snapshot: StudioSnapshot) => {
    const next = [...history.slice(0, historyIndex + 1), snapshot].slice(-30);
    setHistory(next);
    setHistoryIndex(next.length - 1);
  }, [history, historyIndex]);

  useEffect(() => {
    const objectUrls = objectUrlsRef.current;
    return () => {
      for (const url of objectUrls) URL.revokeObjectURL(url);
      streamRef.current?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  useEffect(() => {
    const image = imageRef.current;
    if (!image || !cropArea) return;
    const timer = window.setTimeout(() => {
      try {
        const canvas = makeCroppedPhoto(image, cropArea, rotation, flipped, adjustments, background);
        setRenderedPreviewUrl(canvas.toDataURL("image/webp", 0.82));
      } catch (failure) {
        setError(failure instanceof Error ? failure.message : "The photo preview could not be rendered.");
      }
    }, 140);
    return () => window.clearTimeout(timer);
  }, [imageUrl, cropArea, rotation, flipped, adjustments, background]);

  useEffect(() => {
    if (!cameraOpen) {
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
      return;
    }
    let active = true;
    void navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" }, audio: false })
      .then((stream) => {
        if (!active) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) videoRef.current.srcObject = stream;
      })
      .catch(() => {
        setError("Camera access is unavailable. Check your browser permission or upload a photo instead.");
        setCameraOpen(false);
      });
    return () => { active = false; };
  }, [cameraOpen]);

  const onCropComplete = useCallback((_area: Area, pixels: Area) => {
    setCropArea(pixels);
  }, []);

  async function acceptFile(file?: File) {
    setError("");
    setFaceResult([]);
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Choose a JPG, PNG, or WebP image.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("Photo must be 5 MB or smaller.");
      return;
    }
    const nextUrl = URL.createObjectURL(file);
    objectUrlsRef.current.add(nextUrl);
    const image = new Image();
    image.onload = () => {
      if (image.naturalWidth * image.naturalHeight > 40_000_000) {
        URL.revokeObjectURL(nextUrl);
        setError("This image is too large to edit safely.");
        return;
      }
      setImageUrl(nextUrl);
      setOriginalUrl(nextUrl);
      setRenderedPreviewUrl("");
      setCropArea(null);
      imageRef.current = image;
      originalImageRef.current = image;
      setCrop({ x: 0, y: 0 });
      setZoom(1);
      setRotation(0);
      setFlipped(false);
      setAdjustments(defaults);
      setBackground("#ffffff");
      setHistory([{ zoom: 1, rotation: 0, flipped: false, adjustments: defaults, background: "#ffffff", imageUrl: nextUrl, crop: { x: 0, y: 0 } }]);
      setHistoryIndex(0);
      setNotice("");
    };
    image.onerror = () => {
      URL.revokeObjectURL(nextUrl);
      setError("This file is not a readable image.");
    };
    image.src = nextUrl;
  }

  function snapshot() {
    return { zoom, rotation, flipped, adjustments: { ...adjustments }, background, imageUrl, crop };
  }

  function restoreSnapshot(value: StudioSnapshot) {
    setZoom(value.zoom);
    setRotation(value.rotation);
    setFlipped(value.flipped);
    setAdjustments(value.adjustments);
    setBackground(value.background);
    setImageUrl(value.imageUrl);
    setCrop(value.crop);
    void imageFromUrl(value.imageUrl).then((image) => { imageRef.current = image; }).catch(setError);
  }

  function undo() {
    if (historyIndex <= 0) return;
    const index = historyIndex - 1;
    setHistoryIndex(index);
    const value = history[index];
    if (value) restoreSnapshot(value);
  }

  function redo() {
    if (historyIndex >= history.length - 1) return;
    const index = historyIndex + 1;
    setHistoryIndex(index);
    const value = history[index];
    if (value) restoreSnapshot(value);
  }

  function changeAdjustment(key: AdjustmentKey, value: number) {
    const next = { ...adjustments, [key]: value };
    recordHistory({ ...snapshot(), adjustments: next });
    setAdjustments(next);
  }

  async function captureCamera() {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const context = canvas.getContext("2d");
    if (!context) {
      setError("Camera capture is not supported by this browser.");
      return;
    }
    if (mirrorCamera) {
      context.translate(canvas.width, 0);
      context.scale(-1, 1);
    }
    context.drawImage(video, 0, 0);
    const blob = await canvasToBlob(canvas);
    setCameraOpen(false);
    await acceptFile(new File([blob], `webcam-capture.${blob.type === "image/webp" ? "webp" : "png"}`, { type: blob.type }));
  }

  async function removeImageBackground() {
    if (!imageUrl) return;
    setBusy(true);
    setError("");
    try {
      const { default: removeBackground } = await import("@imgly/background-removal");
      const result = await removeBackground(imageUrl, { model: "small" });
      const nextUrl = URL.createObjectURL(result);
      objectUrlsRef.current.add(nextUrl);
      const nextImage = await imageFromUrl(nextUrl);
      recordHistory({ ...snapshot(), imageUrl: nextUrl });
      setImageUrl(nextUrl);
      setRenderedPreviewUrl("");
      setCropArea(null);
      imageRef.current = nextImage;
      setNotice("Background removed. Choose a replacement color below.");
    } catch (failure) {
      setError(failure instanceof Error ? `Background removal failed: ${failure.message}` : "Background removal failed.");
    } finally {
      setBusy(false);
    }
  }

  async function checkFace() {
    const source = imageRef.current;
    if (!source) return;
    setBusy(true);
    setError("");
    setFaceResult([]);
    try {
      const { FaceLandmarker, FilesetResolver } = await import("@mediapipe/tasks-vision");
      const vision = await FilesetResolver.forVisionTasks("https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.4.0/wasm");
      const detector = await FaceLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task",
        },
        runningMode: "IMAGE",
        numFaces: 3,
      });
      let result: ReturnType<typeof detector.detect>;
      try {
        result = detector.detect(source);
      } finally {
        detector.close();
      }
      const findings: string[] = [];
      const faces = result.faceLandmarks;
      if (!faces.length) findings.push("No face detected — center your face and check the lighting.");
      if (faces.length > 1) findings.push("More than one face detected — submit a photo with only the student.");
      for (const [index, points] of faces.entries()) {
        const xs = points.map((point) => point.x);
        const ys = points.map((point) => point.y);
        const width = Math.max(...xs) - Math.min(...xs);
        const height = Math.max(...ys) - Math.min(...ys);
        if (width < 0.14 || height < 0.18) findings.push(`Face ${index + 1} appears too small — move closer to the camera.`);
      }
      const sample = document.createElement("canvas");
      const sampleScale = Math.min(128 / source.naturalWidth, 128 / source.naturalHeight);
      sample.width = Math.max(1, Math.round(source.naturalWidth * sampleScale));
      sample.height = Math.max(1, Math.round(source.naturalHeight * sampleScale));
      const context = sample.getContext("2d", { willReadFrequently: true });
      if (context) {
        context.drawImage(source, 0, 0, sample.width, sample.height);
        const pixels = context.getImageData(0, 0, sample.width, sample.height).data;
        let brightness = 0;
        for (let index = 0; index < pixels.length; index += 4) {
          brightness += 0.2126 * pixels[index]! + 0.7152 * pixels[index + 1]! + 0.0722 * pixels[index + 2]!;
        }
        if (brightness / (pixels.length / 4) < 60) findings.push("The photo is too dark — use brighter, even lighting.");
        if (blurScore(context.getImageData(0, 0, sample.width, sample.height).data, sample.width, sample.height) < 3.5) {
          findings.push("The photo may be blurry — hold the camera steady and retake it.");
        }
      }
      setFaceResult(findings.length ? findings : ["One face detected. Lighting, framing, and sharpness look acceptable."]);
    } catch (failure) {
      setError(failure instanceof Error ? `Face check could not run: ${failure.message}` : "Face check could not run. Please retry.");
    } finally {
      setBusy(false);
    }
  }

  async function exportPhoto() {
    if (!imageRef.current || !cropArea) throw new Error("Wait for the crop area to finish loading.");
    const canvas = makeCroppedPhoto(imageRef.current, cropArea, rotation, flipped, adjustments, background);
    return canvasToBlob(canvas);
  }

  async function savePhoto() {
    if (!imageUrl) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const photo = await exportPhoto();
      if (!studentId) {
        if (!onPhotoReady) throw new Error("The registration form is not ready to receive this photo.");
        onPhotoReady(photo);
        setNotice("Photo attached to this registration. It will be submitted for review with the student record.");
        return;
      }
      const csrfResponse = await fetch("/api/auth/csrf", { cache: "no-store" });
      if (!csrfResponse.ok) throw new Error("Could not start a secure request. Refresh and retry.");
      const { csrfToken } = await csrfResponse.json() as { csrfToken: string };
      const form = new FormData();
      form.set("studentId", studentId);
      form.set("photo", photo, "student-photo.webp");
      const response = await fetch("/api/photos/upload", {
        method: "POST",
        headers: { "X-CSRF-Token": csrfToken },
        body: form,
      });
      const result = await response.json() as { error?: string; version?: number };
      if (!response.ok) throw new Error(result.error ?? "Photo submission failed.");
      setNotice(`Photo version ${result.version} submitted for Registrar review.`);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Photo submission failed.");
    } finally {
      setBusy(false);
    }
  }

  async function downloadPhoto(type: "image/webp" | "image/jpeg") {
    try {
      if (!imageRef.current || !cropArea) throw new Error("Wait for the crop area to finish loading.");
      const canvas = makeCroppedPhoto(imageRef.current, cropArea, rotation, flipped, adjustments, background);
      const photo = await canvasToBlob(canvas, type);
      const link = document.createElement("a");
      const downloadUrl = URL.createObjectURL(photo);
      link.href = downloadUrl;
      link.download = type === "image/webp" ? "inu-student-photo.webp" : "inu-student-photo.jpg";
      link.click();
      URL.revokeObjectURL(downloadUrl);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Photo export failed.");
    }
  }

  function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    void acceptFile(event.dataTransfer.files[0]);
  }

  function reset() {
    if (originalUrl && imageUrl !== originalUrl) {
      setImageUrl(originalUrl);
      imageRef.current = originalImageRef.current;
    }
    setZoom(1);
    setRotation(0);
    setFlipped(false);
    setAdjustments(defaults);
    setBackground("#ffffff");
    setCrop({ x: 0, y: 0 });
    recordHistory({ zoom: 1, rotation: 0, flipped: false, adjustments: defaults, background: "#ffffff", imageUrl: originalUrl, crop: { x: 0, y: 0 } });
    setFaceResult([]);
    setNotice("");
  }

  const cropperStyle = {
    cropAreaStyle: { border: "1px solid rgba(255,255,255,.9)", boxShadow: "0 0 0 9999px rgba(0,0,0,.58)" },
    containerStyle: { background },
  };
  const cropperTransform = `translate(${crop.x}px, ${crop.y}px) rotate(${rotation}deg) scaleX(${flipped ? -1 : 1}) scale(${zoom})`;
  return (
    <section className="app-panel space-y-5" aria-labelledby="photo-studio-title">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="app-eyebrow">PHOTO STUDIO</p>
          <h2 className="mt-1 text-xl font-semibold text-foreground" id="photo-studio-title">Prepare a university ID photo</h2>
          <p className="mt-1 text-sm text-muted-foreground">Portrait crop · 600 × 800 · maximum source size 5 MB</p>
        </div>
        {imageUrl && <div className="flex flex-wrap gap-2">
          <Button size="sm" type="button" variant="outline" aria-label="Undo edit" onClick={undo} disabled={historyIndex <= 0}><Undo2 className="h-4 w-4" /></Button>
          <Button size="sm" type="button" variant="outline" aria-label="Redo edit" onClick={redo} disabled={historyIndex >= history.length - 1}><Redo2 className="h-4 w-4" /></Button>
          <Button size="sm" type="button" variant="outline" onClick={reset}><RotateCcw className="mr-2 h-4 w-4" />Reset</Button>
        </div>}
      </header>

      {!imageUrl ? (
        <div
          className="rounded-2xl border-2 border-dashed border-border bg-muted/30 p-8 text-center transition-colors hover:border-primary/50"
          onDragOver={(event) => event.preventDefault()}
          onDrop={onDrop}
        >
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary"><Upload aria-hidden="true" /></div>
          <h3 className="mt-4 font-semibold text-foreground">Upload or capture a photo</h3>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">JPG, PNG, or WebP up to 5 MB. Drag and drop works too.</p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <Button type="button" onClick={() => fileInput.current?.click()}><Upload className="mr-2 h-4 w-4" />Choose photo</Button>
            <Button type="button" variant="outline" onClick={() => {
              setError("");
              if (!navigator.mediaDevices?.getUserMedia) setError("Camera access is not available. Upload a photo instead.");
              else setCameraOpen(true);
            }}><Camera className="mr-2 h-4 w-4" />Use camera</Button>
          </div>
          <input ref={fileInput} className="sr-only" type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => void acceptFile(event.target.files?.[0])} />
        </div>
      ) : (
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1.3fr)_minmax(280px,.7fr)]">
          <div className="space-y-4">
            <div className="relative mx-auto aspect-[3/4] max-h-[680px] w-full max-w-[510px] overflow-hidden rounded-2xl bg-muted">
              <Cropper
                image={imageUrl}
                transform={cropperTransform}
                crop={crop}
                zoom={zoom}
                rotation={rotation}
                aspect={3 / 4}
                minZoom={1}
                maxZoom={3}
                showGrid
                onCropChange={setCrop}
                onZoomChange={setZoom}
                onRotationChange={(value) => setRotation(value)}
                onInteractionEnd={() => recordHistory(snapshot())}
                onCropComplete={onCropComplete}
                style={cropperStyle}
              />
              <svg className="pointer-events-none absolute inset-0 z-10 h-full w-full" viewBox="0 0 300 400" aria-hidden="true">
                <ellipse cx="150" cy="142" rx="54" ry="70" fill="none" stroke="rgba(255,255,255,.8)" strokeDasharray="5 6" strokeWidth="2" />
                <path d="M66 340c5-67 34-103 84-103s79 36 84 103" fill="none" stroke="rgba(255,255,255,.8)" strokeDasharray="5 6" strokeWidth="2" />
              </svg>
            </div>
            <div className="rounded-xl bg-muted/60 p-4">
              <p className="mb-2 flex items-center justify-between text-xs font-semibold text-foreground"><span>Zoom</span><span>{zoom.toFixed(1)}×</span></p>
              <input aria-label="Zoom" className="w-full accent-primary" type="range" min="1" max="3" step="0.05" value={zoom} onChange={(event) => { const value = Number(event.target.value); recordHistory({ ...snapshot(), zoom: value }); setZoom(value); }} />
            </div>
            <div className="flex flex-wrap gap-2">
              <Button type="button" size="sm" variant="outline" onClick={() => { const value = rotation - 90; recordHistory({ ...snapshot(), rotation: value }); setRotation(value); }}><RotateCcw className="mr-2 h-4 w-4" />Rotate left</Button>
              <Button type="button" size="sm" variant="outline" onClick={() => { const value = rotation + 90; recordHistory({ ...snapshot(), rotation: value }); setRotation(value); }}><RotateCw className="mr-2 h-4 w-4" />Rotate right</Button>
              <Button type="button" size="sm" variant="outline" onClick={() => { const value = !flipped; recordHistory({ ...snapshot(), flipped: value }); setFlipped(value); }}><FlipHorizontal className="mr-2 h-4 w-4" />Flip</Button>
              <label className="flex h-9 items-center gap-2 rounded-xl border border-input px-3 text-xs font-medium text-foreground">
                Straighten
                <input aria-label="Straighten photo" className="w-24 accent-primary" type="range" min="-15" max="15" step="0.5" value={rotation % 90} onChange={(event) => { const value = Number(event.target.value); recordHistory({ ...snapshot(), rotation: value }); setRotation(value); }} />
              </label>
            </div>
            {cropArea && <div className="rounded-2xl border border-border p-3">
              <p className="mb-2 text-xs font-semibold text-muted-foreground">BEFORE / AFTER · drag to compare</p>
              <div className="relative mx-auto aspect-[3/4] max-h-56 overflow-hidden rounded-xl bg-muted" style={{ background }}>
                    <NextImage alt="Edited photo preview" className="object-cover" fill sizes="320px" src={renderedPreviewUrl || imageUrl} unoptimized />
                    <NextImage alt="Original photo" className="object-cover" fill sizes="320px" src={originalUrl} style={{ clipPath: `inset(0 ${100 - comparison}% 0 0)` }} unoptimized />
                <div className="absolute inset-y-0 z-10 w-0.5 bg-white shadow" style={{ left: `${comparison}%` }} />
              </div>
              <input aria-label="Before and after comparison" className="mt-3 w-full accent-primary" type="range" min="0" max="100" value={comparison} onChange={(event) => setComparison(Number(event.target.value))} />
            </div>}
          </div>

          <div className="space-y-5">
            <section>
              <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground"><SlidersHorizontal className="h-4 w-4 text-primary" />Live adjustments</h3>
              <div className="mt-3 space-y-4">
                {adjustmentControls.map(({ key, label, min, max, step }) => (
                  <label className="block" key={key}>
                    <span className="mb-1 flex justify-between text-xs text-muted-foreground"><span>{label}</span><span>{adjustments[key]}</span></span>
                    <input className="w-full accent-primary" type="range" min={min} max={max} step={step} value={adjustments[key]} onChange={(event) => changeAdjustment(key, Number(event.target.value))} />
                  </label>
                ))}
              </div>
            </section>
            <section>
              <h3 className="text-sm font-semibold text-foreground">Background</h3>
              <div className="mt-2 flex flex-wrap gap-2">
                {backgrounds.map((item) => <button
                  aria-label={`Set ${item.label} background`}
                  className={`h-9 rounded-lg border px-3 text-xs font-semibold ${background === item.value ? "border-primary ring-2 ring-primary/20" : "border-border"}`}
                  key={item.value}
                  onClick={() => { recordHistory({ ...snapshot(), background: item.value }); setBackground(item.value); }}
                  style={{ background: item.value === "#185939" ? item.value : undefined, color: item.value === "#185939" ? "white" : undefined }}
                  type="button"
                >{item.label}</button>)}
              </div>
              <Button className="mt-3 w-full" type="button" size="sm" variant="outline" onClick={() => void removeImageBackground()} disabled={busy}>
                {busy ? <LoaderCircle className="mr-2 h-4 w-4 animate-spin" /> : <WandSparkles className="mr-2 h-4 w-4" />}
                Remove background
              </Button>
              <p className="mt-1 text-[11px] leading-5 text-muted-foreground">Runs in your browser; the source image is not sent to a background-removal service.</p>
            </section>
            <section>
              <h3 className="text-sm font-semibold text-foreground">Photo quality checks</h3>
              <Button className="mt-2 w-full" type="button" size="sm" variant="outline" onClick={() => void checkFace()} disabled={busy}>
                {busy ? <LoaderCircle className="mr-2 h-4 w-4 animate-spin" /> : <Check className="mr-2 h-4 w-4" />}
                Check face and image quality
              </Button>
              {faceResult.length > 0 && <ul className="mt-2 space-y-1 rounded-xl bg-muted/50 p-3 text-xs text-muted-foreground" aria-live="polite">
                {faceResult.map((item) => <li key={item}>{item}</li>)}
              </ul>}
            </section>
            <div className="flex flex-wrap gap-2 border-t border-border pt-4">
              <Button type="button" variant="outline" onClick={() => void downloadPhoto("image/webp")}><Download className="mr-2 h-4 w-4" />WebP</Button>
              <Button type="button" variant="outline" onClick={() => void downloadPhoto("image/jpeg")}><Download className="mr-2 h-4 w-4" />JPEG</Button>
              <Button type="button" disabled={busy} onClick={() => void savePhoto()}>
                {busy ? <LoaderCircle className="mr-2 h-4 w-4 animate-spin" /> : <Check className="mr-2 h-4 w-4" />}
                {studentId ? "Submit for approval" : "Attach to registration"}
              </Button>
              <Button type="button" variant="ghost" onClick={() => fileInput.current?.click()}><Upload className="mr-2 h-4 w-4" />Replace</Button>
              <input ref={fileInput} className="sr-only" type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => void acceptFile(event.target.files?.[0])} />
            </div>
          </div>
        </div>
      )}
      {error && <p className="form-error" role="alert">{error}</p>}
      {notice && <p className="rounded-xl border border-primary/20 bg-primary/5 p-3 text-sm text-foreground" role="status">{notice}</p>}
      {cameraOpen && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" role="dialog" aria-modal="true" aria-labelledby="camera-title">
        <div className="w-full max-w-xl rounded-2xl bg-background p-5 shadow-lift">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-foreground" id="camera-title">Capture photo</h3>
            <Button type="button" size="sm" variant="ghost" aria-label="Close camera" onClick={() => setCameraOpen(false)}><X className="h-4 w-4" /></Button>
          </div>
          <div className="mt-4 overflow-hidden rounded-xl bg-black">
            <video ref={videoRef} autoPlay playsInline className="max-h-[60vh] w-full object-contain" style={{ transform: mirrorCamera ? "scaleX(-1)" : undefined }} />
          </div>
          <div className="mt-4 flex flex-wrap justify-between gap-2">
            <Button type="button" variant="outline" onClick={() => setMirrorCamera((value) => !value)}><FlipHorizontal className="mr-2 h-4 w-4" />{mirrorCamera ? "Mirrored" : "Not mirrored"}</Button>
            <Button type="button" onClick={() => void captureCamera()}><Camera className="mr-2 h-4 w-4" />Capture</Button>
          </div>
        </div>
      </div>}
    </section>
  );
}

function blurScore(pixels: Uint8ClampedArray, width: number, height: number) {
  let total = 0;
  let count = 0;
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const center = (y * width + x) * 4;
      const gray = (pixel: number) =>
        0.2126 * pixels[pixel]! + 0.7152 * pixels[pixel + 1]! + 0.0722 * pixels[pixel + 2]!;
      const laplacian = gray(center - width * 4) + gray(center + width * 4) + gray(center - 4) + gray(center + 4) - 4 * gray(center);
      total += laplacian ** 2;
      count++;
    }
  }
  return count ? total / count : 0;
}
