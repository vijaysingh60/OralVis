import React from 'react';

interface ImageNavigationProps {
  allImages: string[];
  currentImageIndex: number;
  onPrevImage: () => void;
  onNextImage: () => void;
  onGoToImage?: (index: number) => void;
}

const ImageNavigation: React.FC<ImageNavigationProps> = ({
  allImages,
  currentImageIndex,
  onPrevImage,
  onNextImage,
  onGoToImage
}) => {
  if (allImages.length <= 1) return null;

  return (
    <div className="space-y-2">
      <label className="text-sm font-medium text-gray-700">Images</label>
      <div className="flex space-x-2">
        <button
          onClick={onPrevImage}
          disabled={currentImageIndex === 0}
          className="flex-1 p-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 disabled:opacity-50"
        >
          ←
        </button>
        <span 
          className="flex-1 text-center text-sm text-gray-600 py-2 cursor-pointer hover:text-gray-800"
          onClick={() => onGoToImage && onGoToImage(currentImageIndex)}
          title="Click to refresh current image"
        >
          {currentImageIndex + 1} / {allImages.length}
        </span>
        <button
          onClick={onNextImage}
          disabled={currentImageIndex === allImages.length - 1}
          className="flex-1 p-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 disabled:opacity-50"
        >
          →
        </button>
      </div>
    </div>
  );
};

export default ImageNavigation;
