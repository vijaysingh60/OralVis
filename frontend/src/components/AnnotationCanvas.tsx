import React, { useRef, useCallback, useState, useEffect } from 'react';

interface AnnotationCanvasProps {
  canvasRef: React.RefObject<HTMLCanvasElement>;
  imageLoaded: boolean;
  cachedImage: HTMLImageElement | null;
  annotations: any[];
  activeTool: string;
  activeProblem: string;
  isDrawing: boolean;
  lastPos: { x: number; y: number };
  problemTypes: any;
  onMouseDown: (e: React.MouseEvent<HTMLCanvasElement>) => void;
  onMouseMove: (e: React.MouseEvent<HTMLCanvasElement>) => void;
  onMouseUp: (e: React.MouseEvent<HTMLCanvasElement>) => void;
  drawSingleAnnotation: (ctx: CanvasRenderingContext2D, annotation: any) => void;
  getMousePos: (e: React.MouseEvent<HTMLCanvasElement>) => { x: number; y: number };
}

const AnnotationCanvas: React.FC<AnnotationCanvasProps> = ({
  canvasRef,
  imageLoaded,
  cachedImage,
  annotations,
  activeTool,
  activeProblem,
  isDrawing,
  lastPos,
  problemTypes,
  onMouseDown,
  onMouseMove,
  onMouseUp,
  drawSingleAnnotation,
  getMousePos
}) => {

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    // Call parent handler for state updates
    onMouseMove(e);
    
    // Handle visual preview
    if (!isDrawing || !imageLoaded) return;

    const pos = getMousePos(e);
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Redraw everything
    if (cachedImage) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(cachedImage, 0, 0, canvas.width, canvas.height);
    }

    // Draw existing annotations
    annotations.forEach(annotation => {
      drawSingleAnnotation(ctx, annotation);
    });

    // Draw current annotation preview
    const problemType = problemTypes[activeProblem as keyof typeof problemTypes];
    if (problemType) {
      ctx.strokeStyle = problemType.color;
      ctx.fillStyle = problemType.fillColor;
      ctx.lineWidth = 3;
      ctx.setLineDash([5, 5]);

      switch (activeTool) {
        case 'rectangle':
          ctx.strokeRect(lastPos.x, lastPos.y, pos.x - lastPos.x, pos.y - lastPos.y);
          ctx.fillRect(lastPos.x, lastPos.y, pos.x - lastPos.x, pos.y - lastPos.y);
          break;
        case 'circle':
          const radius = Math.sqrt(Math.pow(pos.x - lastPos.x, 2) + Math.pow(pos.y - lastPos.y, 2));
          ctx.beginPath();
          ctx.arc(lastPos.x, lastPos.y, radius, 0, 2 * Math.PI);
          ctx.stroke();
          ctx.fill();
          break;
        case 'line':
          ctx.beginPath();
          ctx.moveTo(lastPos.x, lastPos.y);
          ctx.lineTo(pos.x, pos.y);
          ctx.stroke();
          break;
        case 'freehand':
          ctx.beginPath();
          ctx.moveTo(lastPos.x, lastPos.y);
          ctx.lineTo(pos.x, pos.y);
          ctx.stroke();
          break;
      }

      ctx.setLineDash([]);
    }
  }, [onMouseMove, isDrawing, imageLoaded, cachedImage, annotations, activeTool, activeProblem, lastPos, problemTypes, drawSingleAnnotation, getMousePos]);

  // Redraw when annotations change (handled by parent component)

  return (
    <div className="flex-1 bg-gray-100 rounded-lg overflow-hidden">
      <div className="relative w-full h-full">
        <canvas
          ref={canvasRef}
          className="max-w-full max-h-full cursor-crosshair"
          onMouseDown={onMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={onMouseUp}
        />
        {!imageLoaded && (
          <div className="absolute inset-0 flex items-center justify-center text-gray-500">
            Loading image...
          </div>
        )}
      </div>
    </div>
  );
};

export default AnnotationCanvas;
