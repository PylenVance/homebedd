import { useEffect, useRef, useState, useCallback } from "react";
import { Canvas, FabricImage, Polygon, Textbox, Shadow } from "fabric";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Upload,
  Download,
  RotateCcw,
  Sparkles,
  Zap,
  Clock,
  AlertTriangle,
  DollarSign,
  BadgeDollarSign,
} from "lucide-react";

export const ImageEditor = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [canvas, setCanvas] = useState<Canvas | null>(null);
  const [uploadedImage, setUploadedImage] = useState<FabricImage | null>(null);
  const [bannerObjects, setBannerObjects] = useState<{
    banner: Polygon | null;
    text: Textbox | null;
  }>({ banner: null, text: null });

  const [selectedTemplateId, setSelectedTemplateId] = useState("uitverkocht");
  const [isCustomMode, setIsCustomMode] = useState(false);
  const [customText, setCustomText] = useState("LAATSTE 3 OP VOORRAAD");
  const [customColor, setCustomColor] = useState("#F97316");

  const IMAGE_WIDTH = 1280;
  const IMAGE_HEIGHT = 803;

  const templates = [
    { id: "op aanvraag", label: "OP AANVRAAG", text: "OP AANVRAAG", icon: Clock, bgColor: "#3B82F6" },
    { id: "uitverkocht", label: "UITVERKOCHT", text: "UITVERKOCHT", icon: AlertTriangle, bgColor: "#F97316" },
    { id: "actie", label: "ACTIE", text: "ACTIE", icon: BadgeDollarSign, bgColor: "#44ef86" },
    { id: "beperkt", label: "BEPERKT", text: "BEPERKT AANTAL", icon: Zap, bgColor: "#F97316" },
    { id: "uit assortiment", label: "UIT ASSORTIMENT", text: "UIT ASSORTIMENT", icon: AlertTriangle, bgColor: "#6B7280" },
    { id: "aanbetaling vereist", label: "AANBETALING", text: "AANBETALING\nVEREIST", icon: DollarSign, bgColor: "#10B981" },
  ];

  const currentTemplate = templates.find(t => t.id === selectedTemplateId) || templates[1];
  const displayText = (isCustomMode ? customText : currentTemplate.text).toUpperCase();
  const bannerColor = isCustomMode ? customColor : currentTemplate.bgColor;

  const bannerShadow = new Shadow({ color: "rgba(0,0,0,0.3)", blur: 15, offsetX: 5, offsetY: 5 });
  const textShadow = new Shadow({ color: "rgba(0,0,0,0.5)", blur: 4, offsetX: 2, offsetY: 2 });

  // Measure text width to decide if we need wrapping
  const measureTextWidth = (text: string, fontSize: number): number => {
    const canvas2d = document.createElement("canvas");
    const ctx = canvas2d.getContext("2d")!;
    ctx.font = `900 ${fontSize}px Inter, system-ui, sans-serif`;
    return ctx.measureText(text).width;
  };

  useEffect(() => {
    if (!canvasRef.current) return;
    const c = new Canvas(canvasRef.current, {
      width: IMAGE_WIDTH,
      height: IMAGE_HEIGHT,
      backgroundColor: "rgba(248, 250, 252, 0.8)",
      preserveObjectStacking: true,
    });
    setCanvas(c);
    return () => {
      // dispose() returns a Promise<boolean> in newer fabric versions;
      // React's effect cleanup must return void/undefined, so don't return the promise.
      void c.dispose();
    };
  }, []);

  const handleImageUpload = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !canvas) return;

    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const offscreen = document.createElement("canvas");
        offscreen.width = IMAGE_WIDTH;
        offscreen.height = IMAGE_HEIGHT;
        const ctx = offscreen.getContext("2d")!;
        ctx.drawImage(img, 0, 0, IMAGE_WIDTH, IMAGE_HEIGHT);

        FabricImage.fromURL(offscreen.toDataURL("image/jpeg", 0.95)).then((fabricImg) => {
          canvas.clear();
          canvas.backgroundColor = "rgba(248, 250, 252, 0.8)";
          fabricImg.set({ selectable: false, evented: false });
          canvas.add(fabricImg);
          canvas.sendObjectToBack(fabricImg);
          setUploadedImage(fabricImg);
          addBanner();
        });
      };
      img.src = ev.target!.result as string;
    };
    reader.readAsDataURL(file);
  }, [canvas]);

  const addBanner = useCallback(() => {
    if (!canvas || !uploadedImage) return;

    // Clean old
    if (bannerObjects.banner) canvas.remove(bannerObjects.banner);
    if (bannerObjects.text) canvas.remove(bannerObjects.text);

    const bannerHeight = 90;
    const bannerWidth = 650;
    const bannerLeft = -80;
    const bannerTop = 260;
    const angle = -38;

    const banner = new Polygon(
      [
        { x: 0, y: 0 },
        { x: bannerWidth, y: 0 },
        { x: bannerWidth - bannerHeight, y: bannerHeight },
        { x: -bannerHeight, y: bannerHeight },
      ],
      {
        fill: bannerColor,
        left: bannerLeft,
        top: bannerTop,
        angle,
        selectable: false,
        evented: false,
        shadow: bannerShadow,
      }
    );

    const angleRad = (angle * Math.PI) / 180;
    const centerX = (bannerWidth - bannerHeight) / 2;
    const centerY = bannerHeight / 2;
    const rotatedX = centerX * Math.cos(angleRad) - centerY * Math.sin(angleRad);
    const rotatedY = centerX * Math.sin(angleRad) + centerY * Math.cos(angleRad);

    const textLeft = bannerLeft + rotatedX;
    const textTop = bannerTop + rotatedY;

    // Always use Textbox — gives perfect control over wrapping and centering
    const textbox = new Textbox(displayText, {
      width: 360, // Safe inner width of the banner (tested visually)
      fontSize: 27,
      fontFamily: "Inter, system-ui, sans-serif",
      fontWeight: 900,
      fill: "#ffffff",
      textAlign: "center",
      lineHeight: 1.1,
      left: textLeft,
      top: textTop,
      angle,
      originX: "center",
      originY: "center",
      selectable: false,
      evented: false,
      shadow: textShadow,
      splitByGrapheme: true,
    });

    // Optional: slightly reduce font if still too wide (very long text)
    const renderedWidth = textbox.calcTextWidth();
    if (renderedWidth > 480) {
      const scale = 480 / renderedWidth;
      textbox.set("fontSize", Math.floor(28 * scale * 0.95)); // small safety margin
    }

    canvas.add(banner);
    canvas.add(textbox);
    canvas.renderAll();

    setBannerObjects({ banner, text: textbox });
  }, [canvas, uploadedImage, displayText, bannerColor]);

  useEffect(() => {
    if (uploadedImage) addBanner();
  }, [displayText, customColor, selectedTemplateId, isCustomMode, uploadedImage, addBanner]);

  const handleDownload = () => {
  if (!canvas || !uploadedImage) return;

  const dataURL = canvas.toDataURL({
    format: "jpeg",
    quality: 0.95,
    multiplier: 1, // or 2 for ultra-sharp
    left: 0,
    top: 0,
    width: IMAGE_WIDTH,
    height: IMAGE_HEIGHT,
  });

  const link = document.createElement("a");
  link.download = `homebed-${isCustomMode ? "custom" : selectedTemplateId}.jpg`;
  link.href = dataURL;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

  const handleClearCanvas = () => {
    if (!canvas) return;
    canvas.clear();
    canvas.backgroundColor = "rgba(248, 250, 252, 0.8)";
    canvas.renderAll();
    setUploadedImage(null);
    setBannerObjects({ banner: null, text: null });
    setIsCustomMode(false);
    setCustomText("LAATSTE 3 OP VOORRAAD");
    setCustomColor("#F97316");
    setSelectedTemplateId("uitverkocht");
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
      <div className="w-full max-w-7xl mx-auto p-6 space-y-8">
        <div className="text-center space-y-6 py-8">
          <h1 className="text-5xl font-black bg-gradient-to-r from-gray-900 via-gray-700 to-gray-900 bg-clip-text text-transparent">
            HomeBed Foto Studio
          </h1>
          <p className="text-xl text-gray-800 font-medium max-w-2xl mx-auto">
            Perfect banners — nooit meer tekst buiten de rand
          </p>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-4 gap-8">
          <div className="xl:col-span-1 space-y-6">
            <Card className="p-6 bg-white/80 backdrop-blur-sm border-white/20 shadow-xl">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-r from-blue-500 to-purple-500 flex items-center justify-center">
                  <Upload className="w-4 h-4 text-white" />
                </div>
                <Label className="text-lg font-bold">Upload</Label>
              </div>
              <input ref={fileInputRef} type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
              <Button onClick={() => fileInputRef.current?.click()} className="w-full h-14 bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600">
                <Upload className="mr-3 h-5 w-5" /> Upload Foto
              </Button>
            </Card>

            <Card className="p-6 bg-white/80 backdrop-blur-sm border-white/20 shadow-xl">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-r from-orange-500 to-red-500 flex items-center justify-center">
                  <Sparkles className="w-4 h-4 text-white" />
                </div>
                <Label className="text-lg font-bold">Templates</Label>
              </div>

              <div className="grid gap-3">
                {templates.map((t) => {
                  const Icon = t.icon;
                  const active = !isCustomMode && selectedTemplateId === t.id;
                  return (
                    <Button
                      key={t.id}
                      onClick={() => {
                        setIsCustomMode(false);
                        setSelectedTemplateId(t.id);
                      }}
                      className={`h-14 rounded-xl font-bold text-sm transition-all ${active
                        ? "bg-gradient-to-r from-orange-500 to-red-600 text-white shadow-lg"
                        : "bg-white hover:bg-gray-50 text-gray-700 border-2 border-gray-200"
                      }`}
                    >
                      <Icon className="w-4 h-4" /> <span>{t.label}</span>
                    </Button>
                  );
                })}

                <Button
                  onClick={() => setIsCustomMode(true)}
                  className={`h-14 rounded-xl font-bold text-sm transition-all ${isCustomMode
                    ? "bg-gradient-to-r from-purple-500 to-pink-500 text-white shadow-lg"
                    : "bg-white hover:bg-gray-50 text-gray-700 border-2 border-gray-200"
                  }`}
                >
                  <Sparkles className="w-4 h-4" /> CUSTOM BANNER
                </Button>
              </div>

              {isCustomMode && (
                <div className="mt-6 space-y-5 border-t pt-5">
                  <div>
                    <Label className="text-sm font-semibold">Eigen Tekst (automatisch hoofdletters)</Label>
                    <Input
                      value={customText}
                      onChange={(e) => setCustomText(e.target.value)}
                      placeholder="BIJVOORBEELD: LAATSTE 3 OP VOORRAAD"
                      className="mt-2 font-bold text-center text-lg tracking-wider"
                    />
                    <p className="text-xs text-gray-500 mt-1">Tekst past altijd perfect binnen de banner</p>
                  </div>

                  <div>
                    <Label className="text-sm font-semibold">Banner Kleur</Label>
                    <div className="flex gap-2 mt-2">
                      <input type="color" value={customColor} onChange={(e) => setCustomColor(e.target.value)} className="w-16 h-12 rounded cursor-pointer border" />
                      <Input value={customColor} onChange={(e) => setCustomColor(e.target.value)} className="font-mono text-sm" />
                    </div>
                    <div className="mt-3 h-12 rounded-lg border-2 border-dashed" style={{ backgroundColor: customColor }} />
                  </div>
                </div>
              )}
            </Card>

            <Card className="p-6 bg-white/80 backdrop-blur-sm border-white/20 shadow-xl">
              <Button onClick={handleDownload} disabled={!uploadedImage} className="w-full h-12 bg-gradient-to-r from-green-500 to-teal-500 hover:from-green-600 hover:to-teal-600 disabled:opacity-50">
                <Download className="mr-2 h-4 w-4" /> Download
              </Button>
              <Button onClick={handleClearCanvas} variant="outline" className="w-full h-12 mt-3">
                <RotateCcw className="mr-2 h-4 w-4" /> Leegmaken
              </Button>
            </Card>
          </div>

          <Card className="xl:col-span-3 p-8 bg-white/80 backdrop-blur-sm border-white/20 shadow-xl">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-r from-purple-500 to-pink-500 flex items-center justify-center">
                  <Sparkles className="w-4 h-4 text-white" />
                </div>
                <h3 className="text-2xl font-bold text-gray-900">Live Preview</h3>
              </div>
            </div>

            <div className="border-2 border-dashed border-gray-200 rounded-2xl overflow-hidden bg-gray-50 shadow-inner">
              <canvas ref={canvasRef} className="block max-w-full" />
              {!uploadedImage && (
                <div className="flex flex-col items-center justify-center h-96 text-gray-400">
                  <Upload className="w-20 h-20 mb-4 opacity-30" />
                  <p className="text-xl font-semibold">Upload een foto om te beginnen</p>
                </div>
              )}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};