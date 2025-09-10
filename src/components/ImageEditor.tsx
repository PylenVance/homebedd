import { useEffect, useRef, useState } from "react";
import { Canvas as FabricCanvas, FabricImage, Polygon, FabricText } from "fabric";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Upload, Download, RotateCcw } from "lucide-react";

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

  useEffect(() => {
    if (!canvasRef.current) return;

    const canvas = new FabricCanvas(canvasRef.current, {
      width: CANVAS_WIDTH,
      height: CANVAS_HEIGHT,
      backgroundColor: "#f8fafc",
    });

    setFabricCanvas(canvas);
    console.log("Canvas ready! Upload an image to get started.");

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
            
            console.log("Image uploaded successfully!");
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

    let textContent;
    let isTwoLines = false;
    
    switch(selectedTemplate) {
      case "op aanvraag":
        textContent = "OP AANVRAAG";
        break;
      case "uitverkocht":
        textContent = "UITVERKOCHT";
        break;
      case "uit assortiment":
        textContent = "UIT ASSORTIMENT";
        break;
      case "aanbetaling vereist":
        textContent = "AANBETALING\nVEREIST";
        isTwoLines = true;
        break;
      default:
        textContent = "UITVERKOCHT";
    }

    const bannerHeight = 80;
    const bannerWidth = 600;
    const bannerLeft = -70;
    const bannerTop = 270;
    const angle = -40;
    
    // Create banner
    const banner = new Polygon([
      { x: 0, y: 0 },
      { x: bannerWidth, y: 0 },
      { x: bannerWidth - bannerHeight, y: bannerHeight },
      { x: -bannerHeight, y: bannerHeight }
    ], {
      fill: '#ff8717',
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
    });

    // Calculate the actual center of the banner polygon
    // The banner is a parallelogram, so we need to find its geometric center
    const bannerCenterRelativeX = (bannerWidth - bannerHeight) / 2; // Center X relative to banner origin
    const bannerCenterRelativeY = bannerHeight / 2; // Center Y relative to banner origin
    
    // Apply rotation to get the actual center position
    const angleRad = (angle * Math.PI) / 180;
    const rotatedCenterX = bannerCenterRelativeX * Math.cos(angleRad) - bannerCenterRelativeY * Math.sin(angleRad);
    const rotatedCenterY = bannerCenterRelativeX * Math.sin(angleRad) + bannerCenterRelativeY * Math.cos(angleRad);
    
    // Final text position
    const textLeft = bannerLeft + rotatedCenterX;
    const textTop = bannerTop + rotatedCenterY;

    // Create text
    const text = new FabricText(textContent, {
  fontSize: isTwoLines ? 24 : 28,
  fill: '#ffffff',
  fontFamily: 'Bebas Neue, Arial, sans-serif', // modern bold banner font
  fontWeight: 'bold',
  lineHeight: isTwoLines ? 0.8 : 1,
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
    fabricCanvas.backgroundColor = "#f8fafc";
    fabricCanvas.renderAll();
    setUploadedImage(null);
    setBannerObjects({ banner: null, text: null });
    setSelectedTemplate("uitverkocht");
    console.log("Canvas cleared!");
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
        
        const bannerHeight = 80;
        const bannerWidth = 600;
        const bannerLeft = -70;
        const bannerTop = 270;
        const angle = -40;
        const angleRad = (angle * Math.PI) / 180;

        // Draw banner
        tempCtx.save();
        tempCtx.translate(bannerLeft, bannerTop);
        tempCtx.rotate(angleRad);
        
        tempCtx.fillStyle = '#ff8717';
        tempCtx.beginPath();
        tempCtx.moveTo(0, 0);
        tempCtx.lineTo(bannerWidth, 0);
        tempCtx.lineTo(bannerWidth - bannerHeight, bannerHeight);
        tempCtx.lineTo(-bannerHeight, bannerHeight);
        tempCtx.closePath();
        tempCtx.fill();
        tempCtx.restore();

        // Calculate text position for download (same logic as canvas)
        const bannerCenterRelativeX = (bannerWidth - bannerHeight) / 2;
        const bannerCenterRelativeY = bannerHeight / 2;
        
        const rotatedCenterX = bannerCenterRelativeX * Math.cos(angleRad) - bannerCenterRelativeY * Math.sin(angleRad);
        const rotatedCenterY = bannerCenterRelativeX * Math.sin(angleRad) + bannerCenterRelativeY * Math.cos(angleRad);
        
        const textX = bannerLeft + rotatedCenterX;
        const textY = bannerTop + rotatedCenterY;
        
        let textContent;
        let isTwoLines = false;
        let fontSize = 36;
        
        switch(selectedTemplate) {
          case "op aanvraag":
            textContent = "OP AANVRAAG";
            break;
          case "uitverkocht":
            textContent = "UITVERKOCHT";
            break;
          case "uit assortiment":
            textContent = "UIT ASSORTIMENT";
            break;
          case "aanbetaling vereist":
            textContent = "AANBETALING\nVEREIST";
            isTwoLines = true;
            fontSize = 32;
            break;
          default:
            textContent = "UITVERKOCHT";
        }
        
        // Draw text
        tempCtx.save();
        tempCtx.translate(textX, textY);
        tempCtx.rotate(angleRad);
        tempCtx.font = `bold ${fontSize}px 'Bebas Neue', Arial, sans-serif`;
        tempCtx.fillStyle = '#ffffff';
        tempCtx.textAlign = 'center';
        tempCtx.textBaseline = 'middle';
        
        if (isTwoLines) {
          const lines = textContent.split('\n');
          tempCtx.fillText(lines[0], 0, -fontSize/2);
          tempCtx.fillText(lines[1], 0, fontSize/2);
        } else {
          tempCtx.fillText(textContent, 0, 0);
        }
        
        tempCtx.restore();
        
        const dataURL = tempCanvas.toDataURL('image/png');
        const link = document.createElement('a');
        link.download = 'image-with-banner.png';
        link.href = dataURL;
        link.click();
        
        console.log("High-resolution image downloaded successfully!");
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
    <div className="w-full max-w-6xl mx-auto p-6 space-y-6">
      <div className="text-center space-y-4">
        <h1 className="text-4xl font-bold bg-gradient-to-r from-primary to-primary/70 bg-clip-text text-transparent">
          HomeBed Foto Editor
        </h1>
        <p className="text-muted-foreground text-lg">
          Upload your image and add a custom banner label
        </p>
        <p className="text-sm text-muted-foreground">
          Images will be automatically resized to {IMAGE_WIDTH}x{IMAGE_HEIGHT} pixels
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="p-6 space-y-6">
          <div className="space-y-4">
            <div>
              <Label htmlFor="image-upload" className="text-base font-semibold">
                Upload Image
              </Label>
              <div className="mt-2">
                <input
                  ref={fileInputRef}
                  id="image-upload"
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                />
                <Button
                  onClick={() => fileInputRef.current?.click()}
                  variant="outline"
                  className="w-full h-12 border-2 border-dashed border-upload-border hover:bg-primary/5"
                >
                  <Upload className="mr-2 h-4 w-4" />
                  Choose Image
                </Button>
              </div>
            </div>

            <div className="space-y-3">
              <Label className="text-base font-semibold">
                Select Banner Template
              </Label>
              <div className="grid grid-cols-2 gap-3">
                <Button
                  onClick={() => handleTemplateSelect("op aanvraag")}
                  className={`h-12 ${selectedTemplate === "op aanvraag" ? "bg-[#ff8717] hover:bg-[#e67815] text-white" : "bg-gray-100 hover:bg-gray-200 text-gray-700"}`}
                >
                  OP AANVRAAG
                </Button>
                <Button
                  onClick={() => handleTemplateSelect("uitverkocht")}
                  className={`h-12 ${selectedTemplate === "uitverkocht" ? "bg-[#ff8717] hover:bg-[#e67815] text-white" : "bg-gray-100 hover:bg-gray-200 text-gray-700"}`}
                >
                  UITVERKOCHT
                </Button>
                <Button
                  onClick={() => handleTemplateSelect("uit assortiment")}
                  className={`h-12 ${selectedTemplate === "uit assortiment" ? "bg-[#ff8717] hover:bg-[#e67815] text-white" : "bg-gray-100 hover:bg-gray-200 text-gray-700"}`}
                >
                  UIT ASSORTIMENT
                </Button>
                <Button
                  onClick={() => handleTemplateSelect("aanbetaling vereist")}
                  className={`h-12 ${selectedTemplate === "aanbetaling vereist" ? "bg-[#ff8717] hover:bg-[#e67815] text-white" : "bg-gray-100 hover:bg-gray-200 text-gray-700"}`}
                >
                  AANBETALING
                </Button>
              </div>
            </div>

            <div className="space-y-3 pt-4">
              <Button
                onClick={() => addBanner()}
                disabled={!uploadedImage}
                className="w-full h-12 bg-[#ff8717] hover:bg-[#e67815] text-white"
              >
                Update Banner
              </Button>
              
              <Button
                onClick={handleClearCanvas}
                variant="outline"
                className="w-full h-12"
              >
                <RotateCcw className="mr-2 h-4 w-4" />
                Clear Canvas
              </Button>
              
              <Button
                onClick={handleDownload}
                disabled={!uploadedImage}
                className="w-full h-12 bg-[#ff8717] hover:bg-[#e67815] text-white"
              >
                <Download className="mr-2 h-4 w-4" />
                Download Image
              </Button>
            </div>
          </div>
        </Card>

        <Card className="lg:col-span-2 p-6">
          <div className="space-y-4">
            <h3 className="text-lg font-semibold">Preview</h3>
            <div 
              className="border-2 border-border rounded-lg overflow-hidden bg-canvas-bg shadow-[var(--shadow-canvas)]"
              style={{ width: `${CANVAS_WIDTH}px`, height: `${CANVAS_HEIGHT}px`, maxWidth: '100%' }}
            >
              <canvas 
                ref={canvasRef} 
                className="max-w-full max-h-full object-contain"
              />
            </div>
            <p className="text-sm text-muted-foreground text-center">
              Preview size: {CANVAS_WIDTH}x{CANVAS_HEIGHT}px | Download size: {IMAGE_WIDTH}x{IMAGE_HEIGHT}px
            </p>
          </div>
        </Card>
      </div>
    </div>
  );
};