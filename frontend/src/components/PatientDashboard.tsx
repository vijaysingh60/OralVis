import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Upload, FileText, Clock, CheckCircle, Download, Image, Plus, X } from 'lucide-react';
import axios from 'axios';
import { getFullImageUrl } from '../utils/api';

interface ImageFile {
  url: string;
  filename: string;
  originalName: string;
}

interface Submission {
  _id: string;
  patientId: string;
  name: string;
  email: string;
  note: string;
  originalImages?: ImageFile[];
  annotatedImages?: ImageFile[];
  originalImageUrl: string;
  annotatedImageUrl: string;
  reportUrl: string;
  status: 'uploaded' | 'annotated' | 'reported';
  createdAt: string;
}

const PatientDashboard: React.FC = () => {
  const { user } = useAuth();
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [showUploadForm, setShowUploadForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [formData, setFormData] = useState({
    name: user?.name || '',
    patientId: user?.patientId || '',
    email: user?.email || '',
    note: ''
  });
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetchSubmissions();
  }, []);

  // Cleanup object URLs when component unmounts or files change
  useEffect(() => {
    return () => {
      selectedFiles.forEach(file => {
        URL.revokeObjectURL(URL.createObjectURL(file));
      });
    };
  }, [selectedFiles]);

  const fetchSubmissions = async () => {
    try {
      const response = await axios.get('/api/submissions/my');
      setSubmissions(response.data);
    } catch (error) {
      console.error('Error fetching submissions:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedFiles.length === 0) return;

    setUploading(true);
    const formDataToSend = new FormData();
    formDataToSend.append('name', formData.name);
    formDataToSend.append('patientId', formData.patientId);
    formDataToSend.append('email', formData.email);
    formDataToSend.append('note', formData.note);
    
    // Append all selected files
    selectedFiles.forEach((file) => {
      formDataToSend.append('images', file);
    });

    try {
      await axios.post('/api/submissions', formDataToSend, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });
      
      setShowUploadForm(false);
      setSelectedFiles([]);
      setFormData({ ...formData, note: '' });
      // Reset the file input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      fetchSubmissions();
    } catch (error) {
      console.error('Upload error:', error);
    } finally {
      setUploading(false);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'uploaded':
        return <Clock className="h-5 w-5 text-yellow-500" />;
      case 'annotated':
        return <FileText className="h-5 w-5 text-blue-500" />;
      case 'reported':
        return <CheckCircle className="h-5 w-5 text-green-500" />;
      default:
        return <Clock className="h-5 w-5 text-gray-500" />;
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'uploaded':
        return 'Pending Review';
      case 'annotated':
        return 'Under Review';
      case 'reported':
        return 'Report Ready';
      default:
        return 'Unknown';
    }
  };

  const downloadReport = (reportUrl: string, patientId: string) => {
    const link = document.createElement('a');
    link.href = getFullImageUrl(reportUrl);
    link.download = `report-${patientId}.pdf`;
    link.click();
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto py-4 px-4 sm:py-6 sm:px-6 lg:px-8">
      <div className="space-y-4 sm:space-y-6">
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center space-y-4 sm:space-y-0">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Patient Dashboard</h1>
            <p className="text-gray-600">Welcome back, {user?.name}</p>
          </div>
          <button
            onClick={() => {
              setShowUploadForm(true);
              // Reset file input when opening form
              setTimeout(() => {
                if (fileInputRef.current) {
                  fileInputRef.current.value = '';
                }
                setSelectedFiles([]);
              }, 100);
            }}
            className="flex items-center justify-center space-x-2 bg-purple-600 text-white px-4 py-3 rounded-lg hover:bg-purple-700 transition-colors w-full sm:w-auto"
          >
            <Plus className="h-4 w-4" />
            <span>New Submission</span>
          </button>
        </div>

        {showUploadForm && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg p-4 sm:p-6 w-full max-w-md max-h-screen overflow-y-auto">
              <h2 className="text-lg sm:text-xl font-bold mb-4">Upload Dental Image</h2>
              
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-3 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500 text-base sm:text-sm"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Patient ID
                  </label>
                  <input
                    type="text"
                    value={formData.patientId}
                    onChange={(e) => setFormData({ ...formData, patientId: e.target.value })}
                    className="w-full px-3 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500 text-base sm:text-sm"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Email
                  </label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full px-3 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500 text-base sm:text-sm"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Notes (Optional)
                  </label>
                  <textarea
                    value={formData.note}
                    onChange={(e) => setFormData({ ...formData, note: e.target.value })}
                    className="w-full px-3 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500 text-base sm:text-sm"
                    rows={3}
                    placeholder="Any additional notes or concerns..."
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Dental Images (Select multiple or drag & drop)
                  </label>
                  <div className="space-y-2">
                    <div
                      className={`border-2 border-dashed rounded-lg p-4 text-center transition-colors cursor-pointer ${
                        isDragOver 
                          ? 'border-purple-500 bg-purple-50' 
                          : 'border-gray-300 hover:border-purple-400'
                      }`}
                      onClick={() => fileInputRef.current?.click()}
                      onDragOver={(e) => {
                        e.preventDefault();
                        setIsDragOver(true);
                      }}
                      onDragLeave={(e) => {
                        e.preventDefault();
                        setIsDragOver(false);
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        setIsDragOver(false);
                        
                        const files = e.dataTransfer.files;
                        if (files) {
                          const newFiles = Array.from(files);
                          console.log('Files dropped:', newFiles.length, newFiles.map(f => f.name));
                          
                          if (newFiles.length > 1) {
                            setSelectedFiles(newFiles);
                          } else if (newFiles.length === 1) {
                            setSelectedFiles(prev => {
                              const exists = prev.some(f => f.name === newFiles[0].name && f.size === newFiles[0].size);
                              if (exists) {
                                console.log('File already exists, not adding duplicate');
                                return prev;
                              }
                              console.log('Adding new file to existing selection');
                              return [...prev, ...newFiles];
                            });
                          }
                        }
                      }}
                    >
                      <div className="flex flex-col items-center space-y-2">
                        <Upload className="h-8 w-8 text-gray-400" />
                        <div className="text-sm text-gray-600">
                          <span className="font-medium text-purple-600">Click to browse</span> or drag and drop images here
                        </div>
                        <div className="text-xs text-gray-500">
                          PNG, JPG, JPEG up to 5MB each
                        </div>
                      </div>
                    </div>
                    
                  <input
                      ref={fileInputRef}
                    type="file"
                    accept="image/*"
                      multiple
                      onChange={(e) => {
                        const newFiles = Array.from(e.target.files || []);
                        console.log('New files selected:', newFiles.length, newFiles.map(f => f.name));
                        
                        // If this is a multiple selection (more than 1 file), replace all
                        // If this is a single selection, add to existing files
                        if (newFiles.length > 1) {
                          setSelectedFiles(newFiles);
                        } else if (newFiles.length === 1) {
                          setSelectedFiles(prev => {
                            // Check if file already exists (by name and size)
                            const exists = prev.some(f => f.name === newFiles[0].name && f.size === newFiles[0].size);
                            if (exists) {
                              console.log('File already exists, not adding duplicate');
                              return prev;
                            }
                            console.log('Adding new file to existing selection');
                            return [...prev, ...newFiles];
                          });
                        }
                        
                        // Clear the input so the same file can be selected again
                        e.target.value = '';
                      }}
                      className="hidden"
                    />
                    <div className="flex items-center justify-between">
                      <p className="text-xs text-gray-500">
                        💡 Tip: Hold Ctrl/Cmd and click to select multiple files at once, or select files one by one
                      </p>
                      {selectedFiles.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            if (fileInputRef.current) {
                              fileInputRef.current.click();
                            }
                          }}
                          className="text-xs text-purple-600 hover:text-purple-700 underline"
                        >
                          + Add More Files
                        </button>
                      )}
                    </div>
                  </div>
                  {selectedFiles.length > 0 && (
                    <div className="mt-2">
                      <div className="flex items-center justify-between mb-2">
                        <p className="text-sm text-gray-600">
                          Selected {selectedFiles.length} file(s):
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedFiles([]);
                            // Reset the file input
                            if (fileInputRef.current) {
                              fileInputRef.current.value = '';
                            }
                          }}
                          className="text-xs text-red-600 hover:text-red-700 underline"
                        >
                          Clear All
                        </button>
                      </div>
                      <div className="space-y-2 max-h-64 overflow-y-auto">
                        {selectedFiles.length <= 3 ? (
                          // List view for few files
                          selectedFiles.map((file, index) => (
                            <div key={`${file.name}-${file.size}-${index}`} className="flex items-center space-x-2 sm:space-x-3 p-2 bg-gray-50 rounded border">
                              {/* Image Preview */}
                              <div className="relative flex-shrink-0">
                                <img
                                  src={URL.createObjectURL(file)}
                                  alt={file.name}
                                  className="w-10 h-10 sm:w-12 sm:h-12 object-cover rounded border"
                                  onLoad={(e) => {
                                    // Clean up the object URL after the image loads
                                    URL.revokeObjectURL((e.target as HTMLImageElement).src);
                                  }}
                                />
                                <div className="absolute -top-1 -right-1 bg-purple-600 text-white text-xs rounded-full w-4 h-4 sm:w-5 sm:h-5 flex items-center justify-center font-bold">
                                  {index + 1}
                                </div>
                              </div>
                              
                              {/* File Info */}
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center space-x-1 sm:space-x-2">
                                  <Image className="h-3 w-3 text-gray-400 flex-shrink-0" />
                                  <span className="text-xs text-gray-700 font-medium truncate">{file.name}</span>
                                </div>
                                <div className="text-xs text-gray-500 mt-1">
                                  {(file.size / 1024 / 1024).toFixed(2)} MB
                                </div>
                              </div>
                              
                              {/* Remove Button */}
                              <button
                                type="button"
                                onClick={() => {
                                  const newFiles = selectedFiles.filter((_, i) => i !== index);
                                  setSelectedFiles(newFiles);
                                }}
                                className="text-red-500 hover:text-red-700 hover:bg-red-50 rounded p-1 flex-shrink-0"
                                title="Remove this file"
                              >
                                <X className="h-3 w-3 sm:h-4 sm:w-4" />
                              </button>
                            </div>
                          ))
                        ) : (
                          // Grid view for many files
                          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                            {selectedFiles.map((file, index) => (
                              <div key={`${file.name}-${file.size}-${index}`} className="relative bg-gray-50 rounded border p-2">
                                {/* Image Preview */}
                                <div className="relative mb-2">
                                  <img
                                    src={URL.createObjectURL(file)}
                                    alt={file.name}
                                    className="w-full h-16 sm:h-20 object-cover rounded border"
                                    onLoad={(e) => {
                                      URL.revokeObjectURL((e.target as HTMLImageElement).src);
                                    }}
                                  />
                                  <div className="absolute -top-1 -right-1 bg-purple-600 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center font-bold">
                                    {index + 1}
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const newFiles = selectedFiles.filter((_, i) => i !== index);
                                      setSelectedFiles(newFiles);
                                    }}
                                    className="absolute -top-1 -left-1 bg-red-500 text-white rounded-full w-5 h-5 flex items-center justify-center hover:bg-red-600"
                                    title="Remove this file"
                                  >
                                    <X className="h-3 w-3" />
                                  </button>
                                </div>
                                
                                {/* File Info */}
                                <div className="text-center">
                                  <div className="flex items-center justify-center space-x-1 mb-1">
                                    <Image className="h-3 w-3 text-gray-400" />
                                    <span className="text-xs text-gray-700 font-medium truncate">{file.name}</span>
                                  </div>
                                  <div className="text-xs text-gray-500">
                                    {(file.size / 1024 / 1024).toFixed(2)} MB
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-3">
                  <button
                    type="submit"
                    disabled={uploading || selectedFiles.length === 0}
                    className="w-full bg-purple-600 text-white py-3 px-4 rounded-lg hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-base font-medium"
                  >
                    {uploading ? 'Uploading...' : 'Upload'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowUploadForm(false)}
                    className="w-full bg-gray-300 text-gray-700 py-3 px-4 rounded-lg hover:bg-gray-400 transition-colors text-base font-medium"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {submissions.length === 0 ? (
          <div className="text-center py-12">
            <Upload className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">No submissions yet</h3>
            <p className="text-gray-600 mb-4">Upload your first dental image to get started.</p>
          </div>
        ) : (
          <div className="grid gap-4 sm:gap-6 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
            {submissions.map((submission) => (
              <div key={submission._id} className="bg-white rounded-lg shadow-md p-4 sm:p-6 hover:shadow-lg transition-shadow">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center space-x-2">
                    {getStatusIcon(submission.status)}
                    <span className="text-sm font-medium text-gray-600">
                      {getStatusText(submission.status)}
                    </span>
                  </div>
                  <span className="text-sm text-gray-500">
                    {new Date(submission.createdAt).toLocaleDateString()}
                  </span>
                </div>

                <div className="mb-4">
                  <h3 className="font-semibold text-gray-900">Patient ID: {submission.patientId}</h3>
                  <p className="text-sm text-gray-600">{submission.email}</p>
                </div>

                {/* Display multiple images if available, otherwise fallback to single image */}
                {(submission.originalImages && submission.originalImages.length > 0) ? (
                  <div className="mb-4">
                    <p className="text-sm text-gray-600 mb-2">
                      {submission.originalImages.length} image(s) uploaded:
                    </p>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {submission.originalImages.map((image, index) => (
                        <div key={index} className="relative">
                          <img
                            src={getFullImageUrl(image.url)}
                            alt={`Dental submission ${index + 1}`}
                            className="w-full h-20 sm:h-24 object-cover rounded-md border"
                          />
                          <div className="absolute top-1 left-1 bg-black bg-opacity-50 text-white text-xs px-1 rounded">
                            {index + 1}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : submission.originalImageUrl ? (
                  <div className="mb-4">
                    <img
                      src={getFullImageUrl(submission.originalImageUrl)}
                      alt="Dental submission"
                      className="w-full h-32 object-cover rounded-md border"
                    />
                  </div>
                ) : null}

                {submission.note && (
                  <div className="mb-4">
                    <p className="text-sm text-gray-700 bg-gray-50 p-2 rounded">
                      {submission.note}
                    </p>
                  </div>
                )}

                <div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-2">
                  
                  {submission.reportUrl && (
                    <button
                      onClick={() => downloadReport(submission.reportUrl, submission.patientId)}
                      className="flex items-center justify-center space-x-1 text-green-600 hover:text-green-700 text-sm py-2 px-3 border border-green-200 rounded-lg hover:bg-green-50 transition-colors"
                    >
                      <Download className="h-4 w-4" />
                      <span>Download Report</span>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default PatientDashboard;