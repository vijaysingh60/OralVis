import { useCallback, useRef, useState } from 'react';

export const useAnnotationCanvas = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const annotationsRef = useRef<any[]>([]);
  
  // Ensure annotationsRef is always an array
  if (!Array.isArray(annotationsRef.current)) {
    annotationsRef.current = [];
  }
  
  const [annotations, setAnnotations] = useState<any[]>([]);
  const [imageLoaded, setImageLoaded] = useState(false);
  const [cachedImage, setCachedImage] = useState<HTMLImageElement | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [lastPos, setLastPos] = useState({ x: 0, y: 0 });

  // Problem types with colors
  const problemTypes = {
    inflamed: { name: 'Inflamed', color: '#ff0000', fillColor: 'rgba(255, 0, 0, 0.3)', treatment: 'Anti-inflammatory treatment' },
    malaligned: { name: 'Malaligned', color: '#00ff00', fillColor: 'rgba(0, 255, 0, 0.3)', treatment: 'Orthodontic treatment' },
    stains: { name: 'Stains', color: '#ffff00', fillColor: 'rgba(255, 255, 0, 0.3)', treatment: 'Teeth whitening' },
    attrition: { name: 'Attrition', color: '#ff00ff', fillColor: 'rgba(255, 0, 255, 0.3)', treatment: 'Restorative treatment' },
    crowns: { name: 'Crowns', color: '#00ffff', fillColor: 'rgba(0, 255, 255, 0.3)', treatment: 'Crown replacement' }
  };

  // Draw single annotation
  const drawSingleAnnotation = useCallback((ctx: CanvasRenderingContext2D, annotation: any) => {
    const problemType = problemTypes[annotation.problemType as keyof typeof problemTypes];
    if (!problemType) return;

    ctx.strokeStyle = problemType.color;
    ctx.fillStyle = problemType.fillColor;
    ctx.lineWidth = 3;

    switch (annotation.type) {
      case 'rectangle':
        ctx.strokeRect(annotation.x, annotation.y, annotation.width, annotation.height);
        ctx.fillRect(annotation.x, annotation.y, annotation.width, annotation.height);
        break;
      case 'circle':
        ctx.beginPath();
        ctx.arc(annotation.x, annotation.y, annotation.radius, 0, 2 * Math.PI);
        ctx.stroke();
        ctx.fill();
        break;
      case 'line':
        ctx.beginPath();
        ctx.moveTo(annotation.x1, annotation.y1);
        ctx.lineTo(annotation.x2, annotation.y2);
        ctx.stroke();
        break;
      case 'freehand':
        ctx.beginPath();
        ctx.moveTo(annotation.points[0].x, annotation.points[0].y);
        annotation.points.forEach((point: any) => {
          ctx.lineTo(point.x, point.y);
        });
        ctx.stroke();
        ctx.fill();
        break;
    }
  }, [problemTypes]);

  // Redraw annotations
  const redrawAnnotations = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || !cachedImage) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(cachedImage, 0, 0, canvas.width, canvas.height);

    annotations.forEach(annotation => {
      drawSingleAnnotation(ctx, annotation);
    });
  }, [annotations, cachedImage, drawSingleAnnotation]);

  // Fast redraw for immediate updates
  const fastRedraw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || !cachedImage) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(cachedImage, 0, 0, canvas.width, canvas.height);

    // Use ref to get current annotations without causing re-renders
    if (Array.isArray(annotationsRef.current)) {
      annotationsRef.current.forEach(annotation => {
        drawSingleAnnotation(ctx, annotation);
      });
    }
  }, [cachedImage, drawSingleAnnotation]);

  // Get mouse position relative to canvas
  const getMousePos = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    
    const rect = canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    };
  }, []);

  // Update annotations and ref
  const updateAnnotations = useCallback((newAnnotations: any[]) => {
    setAnnotations(newAnnotations);
    annotationsRef.current = Array.isArray(newAnnotations) ? newAnnotations : [];
  }, []);

  return {
    canvasRef,
    containerRef,
    annotationsRef,
    annotations,
    imageLoaded,
    cachedImage,
    isDrawing,
    lastPos,
    problemTypes,
    drawSingleAnnotation,
    redrawAnnotations,
    fastRedraw,
    getMousePos,
    updateAnnotations,
    setImageLoaded,
    setCachedImage,
    setIsDrawing,
    setLastPos
  };
};
