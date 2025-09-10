// API utility functions
export const getApiUrl = (): string => {
  return import.meta.env.VITE_API_URL || 'http://localhost:5001';
};

export const getFullImageUrl = (imagePath: string): string => {
  if (!imagePath) return '';
  
  // If it's already a full URL, return as is
  if (imagePath.startsWith('http://') || imagePath.startsWith('https://')) {
    return imagePath;
  }
  
  // If it starts with '/', it's a relative path, prepend API URL
  if (imagePath.startsWith('/')) {
    return `${getApiUrl()}${imagePath}`;
  }
  
  // Otherwise, assume it's a relative path and prepend API URL with '/'
  return `${getApiUrl()}/${imagePath}`;
};
