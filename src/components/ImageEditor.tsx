import { useEffect, useRef, useState } from "react";
import { Canvas as FabricCanvas, FabricImage, Polygon, FabricText, FabricObject, SerializedShadowOptions } from "fabric";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Upload, Download, RotateCcw, Sparkles, Zap, Clock, AlertTriangle, DollarSign, BadgeDollarSign } from "lucide-react";

export const ImageEditor = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [fabricCanvas, setFabricCanvas] = useState<FabricCanvas | null>(null);
  const [uploadedImage, setUploadedImage] = useState<FabricImage | null>(null);
  const [bannerObjects, setBannerObjects] = useState<{ banner: Polygon | null; text: FabricText | null }>({
    banner: null,
    text: null
  });
  const [selectedTemplate, setSelectedTemplate] = useState("uitverkocht");

  const IMAGE_WIDTH = 1280;
  const IMAGE_HEIGHT = 803;
  const CANVAS_WIDTH = 1280;
  const CANVAS_HEIGHT = 803;

  const templates = [
    {
      id: "op aanvraag",
      label: "OP AANVRAAG",
      text: "OP AANVRAAG",
      icon: Clock,
      color: "from-blue-500 to-blue-600",
      bgColor: "#3B82F6",
      description: "Available on request"
    },
    {
      id: "uitverkocht",
      label: "UITVERKOCHT",
      text: "UITVERKOCHT",
      icon: AlertTriangle,
      color: "from-red-500 to-red-600",
      bgColor: "#EF4444",
      description: "Sold out"
    },
    {
      id: "actie",
      label: "ACTIE",
      text: "ACTIE",
      icon: BadgeDollarSign,
      color: "from-red-500 to-red-600",
      bgColor: "#44ef86ff",
      description: "On sale"
    },
    {
      id: "beperkt",
      label: "BEPERKT",
      text: "BEPERKT AANTAL",
      icon: Zap,
      color: "from-orange-500 to-red-500",
      bgColor: "#F97316",
      description: "Limited quantity"
    },
    {
      id: "uit assortiment",
      label: "UIT ASSORTIMENT",
      text: "UIT ASSORTIMENT",
      icon: AlertTriangle,
      color: "from-gray-500 to-gray-600",
      bgColor: "#6B7280",
      description: "Out of stock"
    },
    {
      id: "aanbetaling vereist",
      label: "AANBETALING",
      text: "AANBETALING\nVEREIST",
      icon: DollarSign,
      color: "from-green-500 to-green-600",
      bgColor: "#10B981",
      description: "Deposit required",
      isTwoLines: true
    }
  ];

  useEffect(() => {
    if (!canvasRef.current) return;

    const canvas = new FabricCanvas(canvasRef.current, {
      width: CANVAS_WIDTH,
      height: CANVAS_HEIGHT,
      backgroundColor: "rgba(248, 250, 252, 0.8)",
    });

    setFabricCanvas(canvas);

    return () => {
      canvas.dispose();
    };
  }, []);

  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !fabricCanvas) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      const imageUrl = e.target?.result as string;
      
      FabricImage.fromURL(imageUrl).then((img) => {
        if (uploadedImage) {
          fabricCanvas.remove(uploadedImage);
        }

        if (bannerObjects.banner) {
          fabricCanvas.remove(bannerObjects.banner);
        }
        if (bannerObjects.text) {
          fabricCanvas.remove(bannerObjects.text);
        }

        const offscreenCanvas = document.createElement('canvas');
        offscreenCanvas.width = IMAGE_WIDTH;
        offscreenCanvas.height = IMAGE_HEIGHT;
        const ctx = offscreenCanvas.getContext('2d');
        
        if (ctx) {
          ctx.drawImage(img.getElement(), 0, 0, IMAGE_WIDTH, IMAGE_HEIGHT);
          
          const resizedImageUrl = offscreenCanvas.toDataURL('image/jpeg');
          
          FabricImage.fromURL(resizedImageUrl).then((resizedImg) => {
            resizedImg.set({
              left: 0,
              top: 0,
              selectable: false,
              width: IMAGE_WIDTH,
              height: IMAGE_HEIGHT,
            });

            fabricCanvas.add(resizedImg);
            fabricCanvas.sendObjectToBack(resizedImg);
            setUploadedImage(resizedImg);
            
            addBanner();
          });
        }
      });
    };
    reader.readAsDataURL(file);
  };

  const addBanner = () => {
    if (!fabricCanvas || !uploadedImage) return;

    if (bannerObjects.banner) {
      fabricCanvas.remove(bannerObjects.banner);
    }
    if (bannerObjects.text) {
      fabricCanvas.remove(bannerObjects.text);
    }

    const template = templates.find(t => t.id === selectedTemplate) || templates[1];
    
    const bannerHeight = 90;
    const bannerWidth = 650;
    const bannerLeft = -80;
    const bannerTop = 260;
    const angle = -38;
    
    // Create modern banner with gradient effect
    const banner = new Polygon([
      { x: 0, y: 0 },
      { x: bannerWidth, y: 0 },
      { x: bannerWidth - bannerHeight, y: bannerHeight },
      { x: -bannerHeight, y: bannerHeight }
    ], {
      fill: template.bgColor,
      left: bannerLeft,
      top: bannerTop,
      angle: angle,
      originX: 'left',
      originY: 'top',
      selectable: false,
      lockMovementX: true,
      lockMovementY: true,
      lockRotation: true,
      lockScalingX: true,
      lockScalingY: true,
      shadow: {
        color: 'rgba(0, 0, 0, 0.3)',
        blur: 15,
        offsetX: 5,
        offsetY: 5,
        affectStroke: false,
        includeDefaultValues: false,
        nonScaling: false,
        id: 0,
        toSVG: function (object: FabricObject): string {
          throw new Error("Function not implemented.");
        },
        toObject: function (): Partial<SerializedShadowOptions> {
          throw new Error("Function not implemented.");
        }
      }
    });

    // Calculate text position
    const bannerCenterRelativeX = (bannerWidth - bannerHeight) / 2;
    const bannerCenterRelativeY = bannerHeight / 2;
    
    const angleRad = (angle * Math.PI) / 180;
    const rotatedCenterX = bannerCenterRelativeX * Math.cos(angleRad) - bannerCenterRelativeY * Math.sin(angleRad);
    const rotatedCenterY = bannerCenterRelativeX * Math.sin(angleRad) + bannerCenterRelativeY * Math.cos(angleRad);
    
    const textLeft = bannerLeft + rotatedCenterX;
    const textTop = bannerTop + rotatedCenterY;

    // Create modern text
    const text = new FabricText(template.text, {
      fontSize: template.isTwoLines ? 26 : 32,
      fill: '#ffffff',
      fontFamily: 'Inter, system-ui, -apple-system, sans-serif',
      fontWeight: '900',
      lineHeight: template.isTwoLines ? 0.85 : 1,
      left: textLeft,
      top: textTop,
      angle: angle,
      originX: 'center',
      originY: 'center',
      selectable: false,
      lockMovementX: true,
      lockMovementY: true,
      lockRotation: true,
      lockScalingX: true,
      lockScalingY: true,
      shadow: {
        color: 'rgba(0, 0, 0, 0.5)',
        blur: 4,
        offsetX: 2,
        offsetY: 2,
        affectStroke: false,
        includeDefaultValues: false,
        nonScaling: false,
        id: 0,
        toSVG: function (object: FabricObject): string {
          throw new Error("Function not implemented.");
        },
        toObject: function (): Partial<SerializedShadowOptions> {
          throw new Error("Function not implemented.");
        }
      }
    });

    fabricCanvas.add(banner);
    fabricCanvas.add(text);
    fabricCanvas.renderAll();

    setBannerObjects({ banner, text });
  };

  const handleTemplateSelect = (template: string) => {
    setSelectedTemplate(template);
    if (uploadedImage) {
      addBanner();
    }
  };

  const handleClearCanvas = () => {
    if (!fabricCanvas) return;
    fabricCanvas.clear();
    fabricCanvas.backgroundColor = "rgba(248, 250, 252, 0.8)";
    fabricCanvas.renderAll();
    setUploadedImage(null);
    setBannerObjects({ banner: null, text: null });
    setSelectedTemplate("uitverkocht");
  };

  const handleDownload = () => {
    if (!fabricCanvas || !bannerObjects.banner || !bannerObjects.text) return;
    
    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = IMAGE_WIDTH;
    tempCanvas.height = IMAGE_HEIGHT;
    const tempCtx = tempCanvas.getContext('2d');
    
    if (tempCtx && uploadedImage) {
      const img = new Image();
      img.onload = () => {
        tempCtx.drawImage(img, 0, 0, IMAGE_WIDTH, IMAGE_HEIGHT);
        
        const template = templates.find(t => t.id === selectedTemplate) || templates[1];
        const bannerHeight = 90;
        const bannerWidth = 650;
        const bannerLeft = -80;
        const bannerTop = 260;
        const angle = -38;
        const angleRad = (angle * Math.PI) / 180;

        // Draw banner with shadow
        tempCtx.save();
        
        // Draw shadow
        tempCtx.shadowColor = 'rgba(0, 0, 0, 0.3)';
        tempCtx.shadowBlur = 15;
        tempCtx.shadowOffsetX = 5;
        tempCtx.shadowOffsetY = 5;
        
        tempCtx.translate(bannerLeft, bannerTop);
        tempCtx.rotate(angleRad);
        
        tempCtx.fillStyle = template.bgColor;
        tempCtx.beginPath();
        tempCtx.moveTo(0, 0);
        tempCtx.lineTo(bannerWidth, 0);
        tempCtx.lineTo(bannerWidth - bannerHeight, bannerHeight);
        tempCtx.lineTo(-bannerHeight, bannerHeight);
        tempCtx.closePath();
        tempCtx.fill();
        tempCtx.restore();

        // Calculate text position
        const bannerCenterRelativeX = (bannerWidth - bannerHeight) / 2;
        const bannerCenterRelativeY = bannerHeight / 2;
        
        const rotatedCenterX = bannerCenterRelativeX * Math.cos(angleRad) - bannerCenterRelativeY * Math.sin(angleRad);
        const rotatedCenterY = bannerCenterRelativeX * Math.sin(angleRad) + bannerCenterRelativeY * Math.cos(angleRad);
        
        const textX = bannerLeft + rotatedCenterX;
        const textY = bannerTop + rotatedCenterY;
        
        const fontSize = template.isTwoLines ? 34 : 42;
        
        // Draw text with shadow
        tempCtx.save();
        tempCtx.translate(textX, textY);
        tempCtx.rotate(angleRad);
        tempCtx.font = `900 ${fontSize}px Inter, system-ui, -apple-system, sans-serif`;
        tempCtx.textAlign = 'center';
        tempCtx.textBaseline = 'middle';
        
        // Text shadow
        tempCtx.shadowColor = 'rgba(0, 0, 0, 0.5)';
        tempCtx.shadowBlur = 4;
        tempCtx.shadowOffsetX = 2;
        tempCtx.shadowOffsetY = 2;
        
        tempCtx.fillStyle = '#ffffff';
        
        if (template.isTwoLines) {
          const lines = template.text.split('\n');
          tempCtx.fillText(lines[0], 0, -fontSize/2.5);
          tempCtx.fillText(lines[1], 0, fontSize/2.5);
        } else {
          tempCtx.fillText(template.text, 0, 0);
        }
        
        tempCtx.restore();
        
        const dataURL = tempCanvas.toDataURL('image/png');
        const link = document.createElement('a');
        link.download = `homebed-${selectedTemplate.replace(' ', '-')}-banner.png`;
        link.href = dataURL;
        link.click();
      };
      
      const originalImage = uploadedImage.getElement();
      
      if (originalImage instanceof HTMLCanvasElement) {
        img.src = originalImage.toDataURL('image/png');
      } else if (originalImage instanceof HTMLImageElement) {
        img.src = originalImage.src;
      }
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
      <div className="w-full max-w-7xl mx-auto p-6 space-y-8">
        {/* Header */}
        <div className="text-center space-y-6 py-8">
          
          <h1 className="text-5xl font-black bg-gradient-to-r from-gray-900 via-gray-700 to-gray-900 bg-clip-text text-transparent">
            HomeBed Studio
          </h1>
          <p className="text-xl text-gray-800 font-medium max-w-2xl mx-auto leading-relaxed transition-colors duration-300 hover:text-gray-950">
              Maak je foto's shop-ready met extra gemak en een modern design.
          </p>
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-white/60 backdrop-blur-sm rounded-full border border-white/20">
            <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
            <span className="text-sm font-medium text-gray-600">
              Auto-resize to {IMAGE_WIDTH}×{IMAGE_HEIGHT}px
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-4 gap-8">
          {/* Controls Panel */}
          <div className="xl:col-span-1 space-y-6">
            {/* Upload Section */}
            <Card className="p-6 bg-white/80 backdrop-blur-sm border-white/20 shadow-xl">
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-gradient-to-r from-blue-500 to-purple-500 flex items-center justify-center">
                    <Upload className="w-4 h-4 text-white" />
                  </div>
                  <Label className="text-lg font-bold text-gray-900">Upload Image</Label>
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                />
                <Button
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full h-14 bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600 text-white font-semibold rounded-xl border-0 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-[1.02]"
                >
                  <Upload className="mr-3 h-5 w-5" />
                  Upload foto
                </Button>
              </div>
            </Card>

            {/* Template Selection */}
            <Card className="p-6 bg-white/80 backdrop-blur-sm border-white/20 shadow-xl">
              <div className="space-y-6">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-gradient-to-r from-orange-500 to-red-500 flex items-center justify-center">
                    <Sparkles className="w-4 h-4 text-white" />
                  </div>
                  <Label className="text-lg font-bold text-gray-900">Banner Templates</Label>
                </div>
                
                <div className="grid gap-3">
                  {templates.map((template) => {
                    const Icon = template.icon;
                    return (
                      <Button
                        key={template.id}
                        onClick={() => handleTemplateSelect(template.id)}
                        className={`h-16 rounded-xl font-bold text-sm transition-all duration-300 hover:scale-[1.02] relative overflow-hidden group ${
                          selectedTemplate === template.id
                            ? `bg-gradient-to-r ${template.color} text-white shadow-lg scale-[1.02]`
                            : "bg-white hover:bg-gray-50 text-gray-700 border-2 border-gray-200 hover:border-gray-300"
                        }`}
                      >
                        <div className="flex items-center justify-center gap-2 relative z-10">
                          <Icon className="w-4 h-4" />
                          <span>{template.label}</span>
                        </div>
                        {selectedTemplate === template.id && (
                          <div className="absolute inset-0 bg-white/20 animate-pulse"></div>
                        )}
                      </Button>
                    );
                  })}
                </div>
              </div>
            </Card>

            {/* Actions */}
            <Card className="p-6 bg-white/80 backdrop-blur-sm border-white/20 shadow-xl">
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-gradient-to-r from-green-500 to-teal-500 flex items-center justify-center">
                    <Zap className="w-4 h-4 text-white" />
                  </div>
                  <Label className="text-lg font-bold text-gray-900">Actions</Label>
                </div>
                
                <Button
                  onClick={handleDownload}
                  disabled={!uploadedImage}
                  className="w-full h-12 bg-gradient-to-r from-green-500 to-teal-500 hover:from-green-600 hover:to-teal-600 text-white font-semibold rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-[1.02] disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
                >
                  <Download className="mr-2 h-4 w-4" />
                  Download Foto
                </Button>
                
                <Button
                  onClick={handleClearCanvas}
                  variant="outline"
                  className="w-full h-12 bg-white/60 hover:bg-white/80 border-2 border-gray-200 hover:border-gray-300 font-semibold rounded-xl transition-all duration-300 hover:scale-[1.02]"
                >
                  <RotateCcw className="mr-2 h-4 w-4" />
                  Clear Canvas
                </Button>
              </div>
            </Card>
          </div>

          {/* Canvas Section */}
          <Card className="xl:col-span-3 p-8 bg-white/80 backdrop-blur-sm border-white/20 shadow-xl">
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-gradient-to-r from-purple-500 to-pink-500 flex items-center justify-center">
                    <Sparkles className="w-4 h-4 text-white" />
                  </div>
                  <h3 className="text-2xl font-bold text-gray-900">Live Preview</h3>
                </div>
                <div className="flex items-center gap-2 px-3 py-1 bg-gray-100 rounded-full">
                  <div className="w-2 h-2 bg-blue-400 rounded-full"></div>
                  <span className="text-sm font-medium text-gray-600">
                    {CANVAS_WIDTH} × {CANVAS_HEIGHT}px
                  </span>
                </div>
              </div>
              
              <div className="relative">
                <div 
                  className="border-2 border-dashed border-gray-200 rounded-2xl overflow-hidden bg-gradient-to-br from-gray-50 to-gray-100 shadow-inner relative"
                  style={{ width: `${CANVAS_WIDTH}px`, height: `${CANVAS_HEIGHT}px`, maxWidth: '100%' }}
                >
                  <canvas 
                    ref={canvasRef} 
                    className="max-w-full max-h-full object-contain rounded-2xl"
                  />
                  {!uploadedImage && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-gray-400">
                      <Upload className="w-16 h-16 mb-4 opacity-30" />
                      <p className="text-xl font-semibold">Upload an image to get started</p>
                      <p className="text-sm mt-2">Drag and drop or click to select</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};