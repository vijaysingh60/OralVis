import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Save, Download, ArrowLeft } from 'lucide-react';
import { getFullImageUrl } from '../utils/api';
import AnnotationCanvas from './AnnotationCanvas';
import AnnotationTools from './AnnotationTools';
import ImageNavigation from './ImageNavigation';
import { useAnnotationCanvas } from '../hooks/useAnnotationCanvas';

const AnnotationViewNew: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  
  // Main state
  const [submission, setSubmission] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [imageAnnotations, setImageAnnotations] = useState<{[key: number]: any[]}>({});
  const [activeTool, setActiveTool] = useState('rectangle');
  const [activeProblem, setActiveProblem] = useState('inflamed');
  const [deletedAnnotations, setDeletedAnnotations] = useState<any[]>([]);
  const [adminNotes, setAdminNotes] = useState('');
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [allImages, setAllImages] = useState<string[]>([]);

  // Use custom hook for canvas functionality
  const {
    canvasRef,
    containerRef,
    annotations,
    imageLoaded,
    cachedImage,
    isDrawing,
    lastPos,
    problemTypes,
    drawSingleAnnotation,
    fastRedraw,
    getMousePos,
    updateAnnotations,
    setImageLoaded,
    setCachedImage,
    setIsDrawing,
    setLastPos
  } = useAnnotationCanvas();

  // Fetch submission data
  const fetchSubmission = useCallback(async () => {
    try {
      const response = await axios.get(`/api/admin/submissions/${id}`);
      setSubmission(response.data);
      
      // Extract and set images
      let images: string[] = [];
      if (response.data.originalImages && response.data.originalImages.length > 0) {
        images = response.data.originalImages.map((img: any) => img.url || img);
      } else if (response.data.originalImageUrl) {
        images = [response.data.originalImageUrl];
      }
      
      setAllImages(images);
      setCurrentImageIndex(0);
      setImageAnnotations({});
      
      if (response.data.adminNotes) {
        setAdminNotes(response.data.adminNotes);
      }
      
      // Load existing annotations if any
      if (response.data.annotationData && response.data.annotationData.length > 0) {
        setImageAnnotations({
          0: response.data.annotationData
        });
        updateAnnotations(response.data.annotationData);
      }
    } catch (error) {
      console.error('Error fetching submission:', error);
    } finally {
      setLoading(false);
    }
  }, [id, updateAnnotations]);

  // Setup canvas
  const setupCanvas = (clearAnnotations = false) => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container || !allImages.length) {
      return;
    }

    if (currentImageIndex >= allImages.length) {
      setCurrentImageIndex(0);
      return;
    }

    const currentImage = allImages[currentImageIndex];
    if (!currentImage) {
      return;
    }

    const imageUrl = currentImage.startsWith('http') 
      ? currentImage 
      : getFullImageUrl(currentImage);

    const img = new Image();
    img.crossOrigin = 'anonymous';
    
    img.onload = () => {
      const containerRect = container.getBoundingClientRect();
      const maxWidth = containerRect.width - 40;
      const maxHeight = window.innerHeight * 0.7;
      
      let { width, height } = img;
      
      if (width > maxWidth) {
        height = (height * maxWidth) / width;
        width = maxWidth;
      }
      
      if (height > maxHeight) {
        width = (width * maxHeight) / height;
        height = maxHeight;
      }
      
      canvas.width = width;
      canvas.height = height;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.clearRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        
        setImageLoaded(true);
        setCachedImage(img);
        
        if (clearAnnotations) {
          updateAnnotations([]);
          setDeletedAnnotations([]);
        } else {
          const currentImageAnnotations = imageAnnotations[currentImageIndex] || [];
          console.log('Loading annotations for image', currentImageIndex, ':', currentImageAnnotations.length, 'annotations');
          updateAnnotations(currentImageAnnotations);
          setDeletedAnnotations([]);
        }
      }
    };
    
    img.onerror = () => {
      console.error('Failed to load image:', imageUrl);
      setImageLoaded(false);
    };
    
    img.src = imageUrl;
  };

  // Mouse event handlers
  const handleMouseDown = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!imageLoaded) return;

    const pos = getMousePos(e);
    setIsDrawing(true);
    setLastPos(pos);

    const newAnnotation = {
      id: Date.now(),
      type: activeTool,
      problemType: activeProblem,
      x: pos.x,
      y: pos.y,
      points: activeTool === 'freehand' ? [pos] : []
    };

    updateAnnotations([...annotations, newAnnotation]);
  }, [imageLoaded, activeTool, activeProblem, annotations, getMousePos, setIsDrawing, setLastPos, updateAnnotations]);

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawing || !imageLoaded) return;

    const pos = getMousePos(e);

    if (activeTool === 'freehand') {
      const newAnnotations = [...annotations];
      const lastAnnotation = newAnnotations[newAnnotations.length - 1];
      if (lastAnnotation) {
        lastAnnotation.points.push(pos);
      }
      updateAnnotations(newAnnotations);
    } else {
      const newAnnotations = [...annotations];
      const lastAnnotation = newAnnotations[newAnnotations.length - 1];
      if (lastAnnotation) {
        switch (activeTool) {
          case 'rectangle':
            lastAnnotation.width = pos.x - lastPos.x;
            lastAnnotation.height = pos.y - lastPos.y;
            break;
          case 'circle':
            lastAnnotation.radius = Math.sqrt(Math.pow(pos.x - lastPos.x, 2) + Math.pow(pos.y - lastPos.y, 2));
            break;
          case 'line':
            lastAnnotation.x1 = lastPos.x;
            lastAnnotation.y1 = lastPos.y;
            lastAnnotation.x2 = pos.x;
            lastAnnotation.y2 = pos.y;
            break;
        }
      }
      updateAnnotations(newAnnotations);
    }

    // Don't redraw here - let the canvas handle it
  }, [isDrawing, imageLoaded, activeTool, lastPos, getMousePos, updateAnnotations, annotations, fastRedraw]);

  const handleMouseUp = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;

    const pos = getMousePos(e);
    setIsDrawing(false);

    if (activeTool === 'freehand') {
      const newAnnotations = [...annotations];
      const lastAnnotation = newAnnotations[newAnnotations.length - 1];
      if (lastAnnotation) {
        lastAnnotation.points.push(pos);
      }
      updateAnnotations(newAnnotations);
    } else {
      const newAnnotations = [...annotations];
      const lastAnnotation = newAnnotations[newAnnotations.length - 1];
      if (lastAnnotation) {
        switch (activeTool) {
          case 'rectangle':
            lastAnnotation.width = pos.x - lastPos.x;
            lastAnnotation.height = pos.y - lastPos.y;
            break;
          case 'circle':
            lastAnnotation.radius = Math.sqrt(Math.pow(pos.x - lastPos.x, 2) + Math.pow(pos.y - lastPos.y, 2));
            break;
          case 'line':
            lastAnnotation.x1 = lastPos.x;
            lastAnnotation.y1 = lastPos.y;
            lastAnnotation.x2 = pos.x;
            lastAnnotation.y2 = pos.y;
            break;
        }
      }
      updateAnnotations(newAnnotations);
    }

    setDeletedAnnotations([]);
    
    setTimeout(() => {
      fastRedraw();
    }, 10);
  }, [isDrawing, activeTool, lastPos, getMousePos, setIsDrawing, updateAnnotations, fastRedraw]);

  // Image navigation
  const nextImage = useCallback(() => {
    if (allImages.length === 0 || currentImageIndex >= allImages.length - 1) return;
    
    const nextIndex = currentImageIndex + 1;
    
    // Save current annotations and move to next image
    setImageAnnotations(prev => {
      const newImageAnnotations = {
        ...prev,
        [currentImageIndex]: [...annotations]
      };
      
      // Load annotations for next image immediately
      const nextImageAnnotations = newImageAnnotations[nextIndex] || [];
      updateAnnotations(nextImageAnnotations);
      
      // Setup canvas after state updates
      setTimeout(() => {
        setupCanvas(false);
      }, 100);
      
      return newImageAnnotations;
    });
    
    setCurrentImageIndex(nextIndex);
  }, [allImages.length, currentImageIndex, annotations, updateAnnotations, setupCanvas]);

  const prevImage = useCallback(() => {
    if (allImages.length === 0 || currentImageIndex <= 0) return;
    
    const prevIndex = currentImageIndex - 1;
    
    // Save current annotations and move to previous image
    setImageAnnotations(prev => {
      const newImageAnnotations = {
        ...prev,
        [currentImageIndex]: [...annotations]
      };
      
      // Load annotations for previous image immediately
      const prevImageAnnotations = newImageAnnotations[prevIndex] || [];
      updateAnnotations(prevImageAnnotations);
      
      // Setup canvas after state updates
      setTimeout(() => {
        setupCanvas(false);
      }, 100);
      
      return newImageAnnotations;
    });
    
    setCurrentImageIndex(prevIndex);
  }, [allImages.length, currentImageIndex, annotations, updateAnnotations, setupCanvas]);

  // Go to specific image
  const goToImage = useCallback((index: number) => {
    if (index < 0 || index >= allImages.length || index === currentImageIndex) return;
    
    // Save current annotations and move to specified image
    setImageAnnotations(prev => {
      const newImageAnnotations = {
        ...prev,
        [currentImageIndex]: [...annotations]
      };
      
      // Load annotations for the new image immediately
      const newImageAnnotationsForIndex = newImageAnnotations[index] || [];
      updateAnnotations(newImageAnnotationsForIndex);
      
      // Setup canvas after state updates
      setTimeout(() => {
        setupCanvas(false);
      }, 100);
      
      return newImageAnnotations;
    });
    
    setCurrentImageIndex(index);
  }, [allImages.length, currentImageIndex, annotations, updateAnnotations, setupCanvas]);

  // Undo/Redo
  const undoAnnotation = useCallback(() => {
    if (annotations.length > 0) {
      const lastAnnotation = annotations[annotations.length - 1];
      setDeletedAnnotations(prev => [...prev, lastAnnotation]);
      updateAnnotations(annotations.slice(0, -1));
      fastRedraw();
    }
  }, [annotations, updateAnnotations, fastRedraw]);

  const redoAnnotation = useCallback(() => {
    if (deletedAnnotations.length > 0) {
      const annotationToRestore = deletedAnnotations[deletedAnnotations.length - 1];
      updateAnnotations([...annotations, annotationToRestore]);
      setDeletedAnnotations(prev => prev.slice(0, -1));
      fastRedraw();
    }
  }, [deletedAnnotations, annotations, updateAnnotations, fastRedraw]);

  // Debug functions
  const debugState = () => {
    console.log('=== DEBUG STATE ===');
    console.log('Current Image Index:', currentImageIndex);
    console.log('Total Images:', allImages.length);
    console.log('All Images:', allImages);
    console.log('Current Image:', allImages[currentImageIndex]);
    console.log('Image Annotations:', imageAnnotations);
    console.log('Current Annotations:', annotations);
    console.log('==================');
  };

  const forceRedrawAnnotations = () => {
    console.log('=== FORCE REDRAW START ===');
    console.log('Canvas ref:', !!canvasRef.current);
    console.log('Cached image:', !!cachedImage);
    console.log('Current annotations:', annotations.length);
    console.log('Image annotations for current index:', imageAnnotations[currentImageIndex]?.length || 0);
    
    if (canvasRef.current && cachedImage) {
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(cachedImage, 0, 0, canvas.width, canvas.height);
        
        // Use current annotations from state
        annotations.forEach((annotation, index) => {
          console.log(`Force drawing annotation ${index}:`, annotation);
          drawSingleAnnotation(ctx, annotation);
        });
        console.log('Force redraw completed with', annotations.length, 'annotations');
      }
    } else {
      console.log('Cannot force redraw - missing canvas or image');
    }
    console.log('=== FORCE REDRAW END ===');
  };

  const loadAndShowAnnotations = () => {
    console.log('=== LOAD AND SHOW ANNOTATIONS ===');
    const currentImageAnnotations = imageAnnotations[currentImageIndex] || [];
    console.log('Loading annotations for image', currentImageIndex, ':', currentImageAnnotations.length, 'annotations');
    
    updateAnnotations(currentImageAnnotations);
    
    setTimeout(() => {
      forceRedrawAnnotations();
    }, 100);
  };

  // Save annotation
  const saveAnnotation = useCallback(async () => {
    if (!canvasRef.current) return;

    setSaving(true);
    try {
      const updatedImageAnnotations = {
        ...imageAnnotations,
        [currentImageIndex]: [...annotations]
      };
      
      const allAnnotations = Object.values(updatedImageAnnotations).flat();
      
      const canvas = canvasRef.current;
      const annotatedImageData = canvas.toDataURL('image/png');
      
      await axios.post(`/api/admin/submissions/${id}/annotate`, {
        annotationData: allAnnotations,
        annotatedImagesData: [annotatedImageData]
      });

      console.log('Annotations saved successfully');
    } catch (error) {
      console.error('Error saving annotation:', error);
    } finally {
      setSaving(false);
    }
  }, [imageAnnotations, annotations, currentImageIndex, id]);

  // Generate report
  const generateReport = useCallback(async () => {
    setGenerating(true);
    try {
      await axios.post(`/api/admin/submissions/${id}/report`, {
        adminNotes
      });
      console.log('Report generated successfully');
    } catch (error) {
      console.error('Error generating report:', error);
    } finally {
      setGenerating(false);
    }
  }, [id, adminNotes]);

  // Effects
  useEffect(() => {
    fetchSubmission();
  }, [fetchSubmission]);

  useEffect(() => {
    if (allImages.length > 0 && currentImageIndex < allImages.length) {
      const timer = setTimeout(() => {
        setupCanvas(false);
      }, 100);
      
      return () => clearTimeout(timer);
    }
  }, [allImages, currentImageIndex]);

  useEffect(() => {
    const handleResize = () => {
      if (imageLoaded) {
        setupCanvas();
      }
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [imageLoaded]);

  // Redraw annotations when they change
  useEffect(() => {
    if (canvasRef.current && imageLoaded && cachedImage && annotations.length > 0) {
      console.log('useEffect triggered - redrawing with', annotations.length, 'annotations');
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(cachedImage, 0, 0, canvas.width, canvas.height);
        
        // Draw all current annotations
        annotations.forEach((annotation, index) => {
          console.log(`Drawing annotation ${index}:`, annotation);
          drawSingleAnnotation(ctx, annotation);
        });
        console.log('useEffect redraw completed');
      }
    }
  }, [annotations, imageLoaded, cachedImage, drawSingleAnnotation]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
      </div>
    );
  }

  if (!submission) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Submission not found</h2>
          <button
            onClick={() => navigate('/admin')}
            className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700"
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center space-x-4">
              <button
                onClick={() => navigate('/admin')}
                className="flex items-center text-gray-600 hover:text-gray-900"
              >
                <ArrowLeft className="h-5 w-5 mr-2" />
                Back to Dashboard
              </button>
              <h1 className="text-xl font-semibold text-gray-900">
                Annotate Submission
              </h1>
            </div>
            <div className="flex items-center space-x-2">
              <button
                onClick={saveAnnotation}
                disabled={saving}
                className="flex items-center px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50"
              >
                <Save className="h-4 w-4 mr-2" />
                {saving ? 'Saving...' : 'Save'}
              </button>
              <button
                onClick={generateReport}
                disabled={generating}
                className="flex items-center px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50"
              >
                <Download className="h-4 w-4 mr-2" />
                {generating ? 'Generating...' : 'Generate Report'}
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Tools Sidebar */}
          <div className="lg:col-span-1">
            <AnnotationTools
              activeTool={activeTool}
              setActiveTool={setActiveTool}
              activeProblem={activeProblem}
              setActiveProblem={setActiveProblem}
              problemTypes={problemTypes}
              onUndo={undoAnnotation}
              onRedo={redoAnnotation}
              onReload={() => setupCanvas(true)}
              onDebug={debugState}
              onForceRedraw={loadAndShowAnnotations}
              canUndo={annotations.length > 0}
              canRedo={deletedAnnotations.length > 0}
            />
            
            <div className="mt-4">
              <ImageNavigation
                allImages={allImages}
                currentImageIndex={currentImageIndex}
                onPrevImage={prevImage}
                onNextImage={nextImage}
                onGoToImage={goToImage}
              />
            </div>
          </div>

          {/* Canvas Area */}
          <div className="lg:col-span-3">
            <div className="bg-white rounded-lg shadow-sm p-4">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-medium text-gray-900">Annotation Canvas</h3>
                <div className="text-sm text-gray-500">
                  {allImages.length > 0 && (
                    <span>Image {currentImageIndex + 1} of {allImages.length}</span>
                  )}
                </div>
              </div>
              
              <div ref={containerRef} className="w-full h-96 border border-gray-300 rounded-lg overflow-hidden flex items-center justify-center">
                <AnnotationCanvas
                  canvasRef={canvasRef}
                  imageLoaded={imageLoaded}
                  cachedImage={cachedImage}
                  annotations={annotations}
                  activeTool={activeTool}
                  activeProblem={activeProblem}
                  isDrawing={isDrawing}
                  lastPos={lastPos}
                  problemTypes={problemTypes}
                  onMouseDown={handleMouseDown}
                  onMouseMove={handleMouseMove}
                  onMouseUp={handleMouseUp}
                  drawSingleAnnotation={drawSingleAnnotation}
                  getMousePos={getMousePos}
                />
              </div>
            </div>

            {/* Admin Notes */}
            <div className="mt-6 bg-white rounded-lg shadow-sm p-4">
              <h3 className="text-lg font-medium text-gray-900 mb-3">Admin Notes</h3>
              <textarea
                value={adminNotes}
                onChange={(e) => setAdminNotes(e.target.value)}
                placeholder="Add your notes about this submission..."
                className="w-full h-32 p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent resize-none"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AnnotationViewNew;
