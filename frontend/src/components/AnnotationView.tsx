import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { 
  Square, 
  Circle, 
  Minus, 
  Pencil, 
  Undo2, 
  Redo2, 
  ZoomIn, 
  ZoomOut, 
  RotateCcw,
  Download,
  Save, 
  ArrowLeft,
  X
} from 'lucide-react';

const AnnotationView: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // State
  const [submission, setSubmission] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [annotations, setAnnotations] = useState<any[]>([]);
  const [imageAnnotations, setImageAnnotations] = useState<{[key: number]: any[]}>({});
  const [activeTool, setActiveTool] = useState('rectangle');
  const [activeProblem, setActiveProblem] = useState('inflamed');
  const [isDrawing, setIsDrawing] = useState(false);
  const [deletedAnnotations, setDeletedAnnotations] = useState<any[]>([]);
  const [adminNotes, setAdminNotes] = useState('');
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [imageLoaded, setImageLoaded] = useState(false);
  const [cachedImage, setCachedImage] = useState<HTMLImageElement | null>(null);
  const [lastPos, setLastPos] = useState({ x: 0, y: 0 });
  const [allImages, setAllImages] = useState<string[]>([]);
  const annotationsRef = useRef<any[]>([]);

  // Problem types with colors
  const problemTypes = {
    inflamed: { name: 'Inflamed', color: '#ff0000', fillColor: 'rgba(255, 0, 0, 0.3)', treatment: 'Anti-inflammatory treatment' },
    malaligned: { name: 'Malaligned', color: '#00ff00', fillColor: 'rgba(0, 255, 0, 0.3)', treatment: 'Orthodontic treatment' },
    receded: { name: 'Receded', color: '#0000ff', fillColor: 'rgba(0, 0, 255, 0.3)', treatment: 'Gum grafting' },
    stains: { name: 'Stains', color: '#ffff00', fillColor: 'rgba(255, 255, 0, 0.3)', treatment: 'Teeth whitening' },
    attrition: { name: 'Attrition', color: '#ff00ff', fillColor: 'rgba(255, 0, 255, 0.3)', treatment: 'Restorative treatment' },
    crowns: { name: 'Crowns', color: '#00ffff', fillColor: 'rgba(0, 255, 255, 0.3)', treatment: 'Crown replacement' }
  };

  // Fetch submission data
  const fetchSubmission = async () => {
    try {
      const response = await axios.get(`admin/submissions/${id}`);
      setSubmission(response.data);
      
      // Extract and set images
      let images: string[] = [];
      if (response.data.originalImages && response.data.originalImages.length > 0) {
        images = response.data.originalImages.map((img: any) => img.url || img);
      } else if (response.data.originalImageUrl) {
        images = [response.data.originalImageUrl];
      }
      
      console.log('=== FETCH SUBMISSION ===');
      console.log('Raw submission data:', response.data);
      console.log('Extracted images:', images);
      console.log('=======================');
      
      setAllImages(images);
      
      // Reset image index when loading new submission
      setCurrentImageIndex(0);
      setImageAnnotations({});
      
      if (response.data.adminNotes) {
        setAdminNotes(response.data.adminNotes);
      }
      
      // Load existing annotations if any
      if (response.data.annotationData && response.data.annotationData.length > 0) {
        console.log('Loading existing annotations from database:', response.data.annotationData);
        // For now, put all annotations on the first image
        // In a more sophisticated system, you'd need to track which annotation belongs to which image
        setImageAnnotations({
          0: response.data.annotationData
        });
        setAnnotations(response.data.annotationData);
        annotationsRef.current = response.data.annotationData;
      }
    } catch (error) {
      console.error('Error fetching submission:', error);
    } finally {
      setLoading(false);
    }
  };

  // allImages is now stored in state and set in fetchSubmission

  // Debug function to show current state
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
    annotationsRef.current.forEach(annotation => {
      drawSingleAnnotation(ctx, annotation);
    });
  }, [cachedImage, drawSingleAnnotation]);

  // Setup canvas
  const setupCanvas = useCallback((clearAnnotations = false) => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container || !allImages.length) {
      console.log('Setup canvas skipped - missing requirements');
      return;
    }

    // Safety check for currentImageIndex
    if (currentImageIndex >= allImages.length) {
      console.log('Current image index out of bounds, resetting to 0');
      setCurrentImageIndex(0);
      return;
    }

    const currentImage = allImages[currentImageIndex];
    if (!currentImage) {
      console.log('No current image found');
      return;
    }

    // Construct the full image URL
    const imageUrl = currentImage.startsWith('http') 
      ? currentImage 
      : `http://localhost:5001${currentImage}`;

    console.log('=== SETUP CANVAS ===');
    console.log('Current Image Index:', currentImageIndex);
    console.log('Total Images:', allImages.length);
    console.log('All Images:', allImages);
    console.log('Current Image:', currentImage);
    console.log('Image URL:', imageUrl);
    console.log('==================');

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
          setAnnotations([]);
          annotationsRef.current = [];
          setDeletedAnnotations([]);
        } else {
          // Load annotations for this specific image
          const currentImageAnnotations = imageAnnotations[currentImageIndex] || [];
          console.log(`Loading annotations for image ${currentImageIndex}:`, currentImageAnnotations);
          setAnnotations(currentImageAnnotations);
          annotationsRef.current = currentImageAnnotations;
          setDeletedAnnotations([]);
          
          // Redraw after a short delay to ensure state is updated
          setTimeout(() => {
            redrawAnnotations();
          }, 100);
        }
      }
    };
    
    img.onerror = () => {
      console.error('Failed to load image:', imageUrl);
      console.log('Image URL that failed:', imageUrl);
      console.log('Current image index:', currentImageIndex);
      console.log('All images array:', allImages);
      setImageLoaded(false);
    };
    
    img.src = imageUrl;
  }, [allImages, currentImageIndex, imageAnnotations, annotations, redrawAnnotations]);

  // Get mouse position relative to canvas
  const getMousePos = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    
    const rect = canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    };
  };

  // Mouse event handlers
  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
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

    setAnnotations(prev => {
      const updated = [...prev, newAnnotation];
      annotationsRef.current = updated;
      return updated;
    });
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawing || !imageLoaded) return;

    const pos = getMousePos(e);
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Redraw base image and existing annotations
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
  };

  const handleMouseUp = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;

    const pos = getMousePos(e);
    setIsDrawing(false);

    if (activeTool === 'freehand') {
      setAnnotations(prev => {
        const newAnnotations = [...prev];
        const lastAnnotation = newAnnotations[newAnnotations.length - 1];
        if (lastAnnotation) {
          lastAnnotation.points.push(pos);
        }
        annotationsRef.current = newAnnotations;
        return newAnnotations;
      });
    } else {
      setAnnotations(prev => {
        const newAnnotations = [...prev];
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
        annotationsRef.current = newAnnotations;
        return newAnnotations;
      });
    }

    // Clear deleted annotations when new annotation is added
    setDeletedAnnotations([]);
    
    // Force immediate redraw to show the final annotation
    setTimeout(() => {
      fastRedraw();
    }, 10);
  };

  // Zoom functions (placeholder for future implementation)
  const zoomIn = () => {
    // TODO: Implement zoom functionality
  };

  const zoomOut = () => {
    // TODO: Implement zoom functionality
  };

  const resetZoom = () => {
    // TODO: Implement zoom functionality
  };

  // Image navigation
  const nextImage = () => {
    console.log('=== NEXT IMAGE ===');
    console.log('Current Index:', currentImageIndex);
    console.log('Total Images:', allImages.length);
    console.log('All Images Array:', allImages);
    console.log('Can go next:', currentImageIndex < allImages.length - 1);
    
    if (allImages.length === 0) {
      console.log('No images available');
      return;
    }
    
    if (currentImageIndex < allImages.length - 1) {
      // Save current annotations for this image
      console.log(`Saving annotations for image ${currentImageIndex}:`, annotations);
      setImageAnnotations(prev => {
        const updated = {
          ...prev,
          [currentImageIndex]: [...annotations]
        };
        console.log('Updated image annotations:', updated);
        return updated;
      });
      
      const newIndex = currentImageIndex + 1;
      console.log('Setting new index to:', newIndex);
      console.log('Next image will be:', allImages[newIndex]);
      setCurrentImageIndex(newIndex);
      
      // Force immediate canvas update
      setTimeout(() => {
        console.log('Force updating canvas after next image');
        setupCanvas(false);
      }, 150);
    } else {
      console.log('Already at last image');
    }
  };

  const prevImage = () => {
    console.log('=== PREV IMAGE ===');
    console.log('Current Index:', currentImageIndex);
    console.log('Total Images:', allImages.length);
    console.log('All Images Array:', allImages);
    console.log('Can go prev:', currentImageIndex > 0);
    
    if (allImages.length === 0) {
      console.log('No images available');
      return;
    }
    
    if (currentImageIndex > 0) {
      // Save current annotations for this image
      console.log(`Saving annotations for image ${currentImageIndex}:`, annotations);
      setImageAnnotations(prev => {
        const updated = {
          ...prev,
          [currentImageIndex]: [...annotations]
        };
        console.log('Updated image annotations:', updated);
        return updated;
      });
      
      const newIndex = currentImageIndex - 1;
      console.log('Setting new index to:', newIndex);
      console.log('Prev image will be:', allImages[newIndex]);
      setCurrentImageIndex(newIndex);
      
      // Force immediate canvas update
      setTimeout(() => {
        console.log('Force updating canvas after prev image');
        setupCanvas(false);
      }, 150);
    } else {
      console.log('Already at first image');
    }
  };

  // Undo/Redo functions
  const undoAnnotation = () => {
    if (annotations.length > 0) {
      const lastAnnotation = annotations[annotations.length - 1];
      setDeletedAnnotations(prev => [...prev, lastAnnotation]);
      setAnnotations(prev => {
        const updated = prev.slice(0, -1);
        annotationsRef.current = updated;
        return updated;
      });
      
      // Redraw immediately
      fastRedraw();
    }
  };

  const redoAnnotation = () => {
    if (deletedAnnotations.length > 0) {
      const annotationToRestore = deletedAnnotations[deletedAnnotations.length - 1];
      setAnnotations(prev => {
        const updated = [...prev, annotationToRestore];
        annotationsRef.current = updated;
        return updated;
      });
      setDeletedAnnotations(prev => prev.slice(0, -1));
      
      // Redraw immediately
      fastRedraw();
    }
  };

  // Save annotation
  const saveAnnotation = async () => {
    if (!canvasRef.current) return;

    setSaving(true);
    try {
      // Save current annotations for this image before saving
      const updatedImageAnnotations = {
        ...imageAnnotations,
        [currentImageIndex]: [...annotations]
      };
      setImageAnnotations(updatedImageAnnotations);

      const canvas = canvasRef.current;
      const annotatedImageData = canvas.toDataURL('image/png');

      // Collect all annotations from all images
      const allAnnotations = Object.values(updatedImageAnnotations).flat();
      
      console.log('Saving all annotations:', allAnnotations);
      console.log('Image annotations state:', updatedImageAnnotations);

      await axios.post(`admin/submissions/${id}/annotate`, {
        annotationData: allAnnotations,
        annotatedImagesData: [annotatedImageData]
      });

      console.log('Annotations saved successfully to database');
    } catch (error) {
      console.error('Error saving annotation:', error);
    } finally {
      setSaving(false);
    }
  };

  // Generate report
  const generateReport = async () => {
    setGenerating(true);
    try {
      await axios.post(`admin/submissions/${id}/report`, {
        adminNotes
      });
      // Don't fetch submission to avoid clearing annotations
      console.log('Report generated successfully');
    } catch (error) {
      console.error('Error generating report:', error);
    } finally {
      setGenerating(false);
    }
  };

  // Effects
  useEffect(() => {
    fetchSubmission();
  }, [id]);

  useEffect(() => {
    console.log('=== USEEFFECT TRIGGERED ===');
    console.log('All images length:', allImages.length);
    console.log('Current image index:', currentImageIndex);
    console.log('All images:', allImages);
    
    if (allImages.length > 0 && currentImageIndex < allImages.length) {
      console.log('Setting up canvas for image:', allImages[currentImageIndex]);
      // Add a small delay to ensure state is fully updated
      const timer = setTimeout(() => {
        console.log('Calling setupCanvas after delay');
        setupCanvas(false); // Don't clear annotations when changing images
      }, 100); // Increased delay to 100ms
      
      return () => clearTimeout(timer);
    }
  }, [allImages, currentImageIndex, setupCanvas]);

  useEffect(() => {
    const handleResize = () => {
      if (imageLoaded) {
        setupCanvas();
      }
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [imageLoaded]);

  useEffect(() => {
    if (canvasRef.current && imageLoaded) {
      redrawAnnotations();
    }
  }, [annotations, imageLoaded]);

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
            className="text-purple-600 hover:text-purple-500"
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
            <div className="bg-white rounded-lg shadow-sm p-4 space-y-4">
              <h3 className="text-lg font-medium text-gray-900">Tools</h3>
              
              {/* Drawing Tools */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">Drawing Tools</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => setActiveTool('rectangle')}
                    className={`p-2 rounded-lg border ${
                      activeTool === 'rectangle' 
                        ? 'bg-purple-100 border-purple-500 text-purple-700' 
                        : 'bg-gray-50 border-gray-300 text-gray-700 hover:bg-gray-100'
                    }`}
                  >
                    <Square className="h-4 w-4 mx-auto" />
                  </button>
                  <button
                    onClick={() => setActiveTool('circle')}
                    className={`p-2 rounded-lg border ${
                      activeTool === 'circle' 
                        ? 'bg-purple-100 border-purple-500 text-purple-700' 
                        : 'bg-gray-50 border-gray-300 text-gray-700 hover:bg-gray-100'
                    }`}
                  >
                    <Circle className="h-4 w-4 mx-auto" />
                  </button>
                  <button
                    onClick={() => setActiveTool('line')}
                    className={`p-2 rounded-lg border ${
                      activeTool === 'line' 
                        ? 'bg-purple-100 border-purple-500 text-purple-700' 
                        : 'bg-gray-50 border-gray-300 text-gray-700 hover:bg-gray-100'
                    }`}
                  >
                    <Minus className="h-4 w-4 mx-auto" />
                  </button>
                  <button
                    onClick={() => setActiveTool('freehand')}
                    className={`p-2 rounded-lg border ${
                      activeTool === 'freehand' 
                        ? 'bg-purple-100 border-purple-500 text-purple-700' 
                        : 'bg-gray-50 border-gray-300 text-gray-700 hover:bg-gray-100'
                    }`}
                  >
                    <Pencil className="h-4 w-4 mx-auto" />
                  </button>
                </div>
              </div>
              
              {/* Problem Types */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">Problem Type</label>
                <div className="space-y-1">
                  {Object.entries(problemTypes).map(([key, problem]) => (
                    <button
                      key={key}
                      onClick={() => setActiveProblem(key)}
                      className={`w-full flex items-center p-2 rounded-lg border text-left ${
                        activeProblem === key 
                          ? 'bg-purple-100 border-purple-500 text-purple-700' 
                          : 'bg-gray-50 border-gray-300 text-gray-700 hover:bg-gray-100'
                      }`}
                    >
                      <div 
                        className="w-4 h-4 rounded-full mr-3 border-2"
                        style={{ 
                          backgroundColor: problem.fillColor,
                          borderColor: problem.color 
                        }}
                      />
                      <span className="text-sm">{problem.name}</span>
                    </button>
                  ))}
                </div>
              </div>
              
              {/* Action Buttons */}
              <div className="space-y-2">
                <button
                  onClick={undoAnnotation}
                  disabled={annotations.length === 0}
                  className="w-full flex items-center justify-center p-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Undo2 className="h-4 w-4 mr-2" />
                  Undo
                </button>
                <button
                  onClick={redoAnnotation}
                  disabled={deletedAnnotations.length === 0}
                  className="w-full flex items-center justify-center p-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Redo2 className="h-4 w-4 mr-2" />
                  Redo
                </button>
                <button
                  onClick={() => setupCanvas(true)}
                  className="w-full flex items-center justify-center p-2 bg-red-100 text-red-700 rounded-lg hover:bg-red-200"
                >
                  <X className="h-4 w-4 mr-2" />
                  Clear All
                </button>
              </div>
              
              {/* Zoom Controls */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">Zoom</label>
                <div className="flex space-x-2">
                  <button
                    onClick={zoomOut}
                    className="flex-1 p-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200"
                  >
                    <ZoomOut className="h-4 w-4 mx-auto" />
                  </button>
                  <button
                    onClick={resetZoom}
                    className="flex-1 p-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200"
                  >
                    <RotateCcw className="h-4 w-4 mx-auto" />
                  </button>
                  <button
                    onClick={zoomIn}
                    className="flex-1 p-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200"
                  >
                    <ZoomIn className="h-4 w-4 mx-auto" />
                  </button>
                </div>
              </div>
              
              {/* Image Navigation */}
              {allImages.length > 1 && (
                <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-700">Images</label>
                  <div className="flex space-x-2">
                    <button
                      onClick={prevImage}
                      disabled={currentImageIndex === 0}
                      className="flex-1 p-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 disabled:opacity-50"
                    >
                      ←
                    </button>
                    <span className="flex-1 text-center text-sm text-gray-600 py-2">
                      {currentImageIndex + 1} / {allImages.length}
                    </span>
                    <button
                      onClick={nextImage}
                      disabled={currentImageIndex === allImages.length - 1}
                      className="flex-1 p-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 disabled:opacity-50"
                    >
                      →
                    </button>
                  </div>
                </div>
              )}

              {/* Debug Tools */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">Debug Tools</label>
                <button
                  onClick={debugState}
                  className="w-full p-2 bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200 text-sm"
                >
                  Debug State
                </button>
                <button
                  onClick={() => setupCanvas(true)}
                  className="w-full p-2 bg-red-100 text-red-700 rounded-lg hover:bg-red-200 text-sm"
                >
                  Reload Image
                </button>
                <button
                  onClick={fastRedraw}
                  className="w-full p-2 bg-green-100 text-green-700 rounded-lg hover:bg-green-200 text-sm"
                >
                  Force Redraw
                </button>
              </div>
            </div>
          </div>

          {/* Canvas Area */}
          <div className="lg:col-span-3">
            <div className="bg-white rounded-lg shadow-sm p-4">
              <div 
                ref={containerRef}
                className="relative border-2 border-dashed border-gray-300 rounded-lg overflow-hidden"
                style={{ minHeight: '70vh', maxHeight: '500px' }}
              >
                {!imageLoaded && (
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="text-center">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600 mx-auto mb-2"></div>
                      <p className="text-gray-500">Loading image...</p>
                    </div>
                  </div>
                )}
                <canvas
                  ref={canvasRef}
                  className="max-w-full max-h-full cursor-crosshair"
                  onMouseDown={handleMouseDown}
                  onMouseMove={handleMouseMove}
                  onMouseUp={handleMouseUp}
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

export default AnnotationView;