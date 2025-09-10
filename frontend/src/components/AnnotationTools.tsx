import React from 'react';
import { Square, Circle, Minus, Pencil } from 'lucide-react';

interface AnnotationToolsProps {
  activeTool: string;
  setActiveTool: (tool: string) => void;
  activeProblem: string;
  setActiveProblem: (problem: string) => void;
  problemTypes: any;
  onUndo: () => void;
  onRedo: () => void;
  onReload: () => void;
  onDebug: () => void;
  onForceRedraw: () => void;
  canUndo: boolean;
  canRedo: boolean;
}

const AnnotationTools: React.FC<AnnotationToolsProps> = ({
  activeTool,
  setActiveTool,
  activeProblem,
  setActiveProblem,
  problemTypes,
  onUndo,
  onRedo,
  onReload,
  onDebug,
  onForceRedraw,
  canUndo,
  canRedo
}) => {
  return (
    <div className="bg-white rounded-lg shadow-sm p-4 space-y-4">
      <h3 className="text-lg font-medium text-gray-900">Tools</h3>
      
      {/* Drawing Tools */}
      <div className="space-y-2">
        <label className="text-sm font-medium text-gray-700">Drawing Tools</label>
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={() => setActiveTool('rectangle')}
            className={`p-2 rounded-lg flex items-center justify-center ${
              activeTool === 'rectangle' 
                ? 'bg-purple-100 text-purple-700 border-2 border-purple-300' 
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            <Square className="h-4 w-4 mr-1" />
            Rectangle
          </button>
          <button
            onClick={() => setActiveTool('circle')}
            className={`p-2 rounded-lg flex items-center justify-center ${
              activeTool === 'circle' 
                ? 'bg-purple-100 text-purple-700 border-2 border-purple-300' 
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            <Circle className="h-4 w-4 mr-1" />
            Circle
          </button>
          <button
            onClick={() => setActiveTool('line')}
            className={`p-2 rounded-lg flex items-center justify-center ${
              activeTool === 'line' 
                ? 'bg-purple-100 text-purple-700 border-2 border-purple-300' 
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            <Minus className="h-4 w-4 mr-1" />
            Line
          </button>
          <button
            onClick={() => setActiveTool('freehand')}
            className={`p-2 rounded-lg flex items-center justify-center ${
              activeTool === 'freehand' 
                ? 'bg-purple-100 text-purple-700 border-2 border-purple-300' 
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            <Pencil className="h-4 w-4 mr-1" />
            Freehand
          </button>
        </div>
      </div>

      {/* Problem Types */}
      <div className="space-y-2">
        <label className="text-sm font-medium text-gray-700">Problem Type</label>
        <div className="space-y-1">
          {Object.entries(problemTypes).map(([key, problem]: [string, any]) => (
            <button
              key={key}
              onClick={() => setActiveProblem(key)}
              className={`w-full p-2 rounded-lg text-left flex items-center ${
                activeProblem === key 
                  ? 'bg-purple-100 text-purple-700 border-2 border-purple-300' 
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              <div 
                className="w-3 h-3 rounded-full mr-2 border"
                style={{ 
                  backgroundColor: problem.fillColor,
                  borderColor: problem.color 
                }}
              />
              {problem.name}
            </button>
          ))}
        </div>
      </div>

      {/* Undo/Redo */}
      <div className="space-y-2">
        <label className="text-sm font-medium text-gray-700">Actions</label>
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={onUndo}
            disabled={!canUndo}
            className="p-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Undo
          </button>
          <button
            onClick={onRedo}
            disabled={!canRedo}
            className="p-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Redo
          </button>
        </div>
      </div>

      {/* Debug Tools */}
      <div className="space-y-2">
        <label className="text-sm font-medium text-gray-700">Debug Tools</label>
        <div className="space-y-1">
          <button
            onClick={onDebug}
            className="w-full p-2 bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200 text-sm"
          >
            Debug State
          </button>
          <button
            onClick={onReload}
            className="w-full p-2 bg-red-100 text-red-700 rounded-lg hover:bg-red-200 text-sm"
          >
            Reload Image
          </button>
          <button
            onClick={onForceRedraw}
            className="w-full p-2 bg-green-100 text-green-700 rounded-lg hover:bg-green-200 text-sm"
          >
            Force Redraw
          </button>
        </div>
      </div>
    </div>
  );
};

export default AnnotationTools;
