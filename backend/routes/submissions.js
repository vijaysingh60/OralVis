import express from 'express';
import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';
import Submission from '../models/Submission.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Configure multer for file uploads
const storage = multer.memoryStorage();

const upload = multer({ 
  storage,
  fileFilter: (req, file, cb) => {
    // Check file type
    if (!file.mimetype.startsWith('image/')) {
      return cb(new Error('Only image files are allowed'), false);
    }
    
    // Check specific image types
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
    if (!allowedTypes.includes(file.mimetype)) {
      return cb(new Error('Only JPEG, PNG, GIF, and WebP images are allowed'), false);
    }
    
    cb(null, true);
  },
  limits: { 
    fileSize: 5 * 1024 * 1024, // 5MB limit per file
    files: 10 // Allow up to 10 files per request
  }
});

// Multer error handler middleware
const handleMulterError = (err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ message: 'File too large. Maximum size is 5MB.' });
    }
    if (err.code === 'LIMIT_FILE_COUNT') {
      return res.status(400).json({ message: 'Too many files. Maximum 10 files allowed.' });
    }
    return res.status(400).json({ message: err.message });
  }
  if (err) {
    req.fileError = err;
  }
  next();
};

// Create submission
router.post('/', authenticateToken, upload.array('images', 10), handleMulterError, async (req, res) => {
  try {
    // Handle multer errors
    if (req.fileError) {
      return res.status(400).json({ message: req.fileError.message });
    }

    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ message: 'At least one image file is required' });
    }

    const { name, patientId, email, note } = req.body;

    // Input validation
    if (!name || !patientId || !email) {
      return res.status(400).json({ message: 'Name, Patient ID, and Email are required' });
    }

    if (!email.includes('@')) {
      return res.status(400).json({ message: 'Please provide a valid email address' });
    }
    
    // Ensure directory exists
    const fs = await import('fs');
    const uploadDir = path.join(__dirname, '../uploads/images');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    
    // Process multiple files
    const originalImages = [];
    const baseTimestamp = Date.now();
    
    for (let i = 0; i < req.files.length; i++) {
      const file = req.files[i];
      const uniqueSuffix = baseTimestamp + '-' + i + '-' + Math.round(Math.random() * 1E9);
      const filename = uniqueSuffix + path.extname(file.originalname);
      const filePath = path.join(__dirname, '../uploads/images', filename);
      
      fs.writeFileSync(filePath, file.buffer);
      const imageUrl = `/uploads/images/${filename}`;
      
      originalImages.push({
        url: imageUrl,
        filename: filename,
        originalName: file.originalname
      });
    }
    
    // For backward compatibility, set the first image as the main image
    const mainImageUrl = originalImages.length > 0 ? originalImages[0].url : '';
    
    const submission = new Submission({
      patientId,
      userId: req.user._id,
      name,
      email,
      note,
      originalImages: originalImages,
      originalImageUrl: mainImageUrl // Backward compatibility
    });

    await submission.save();

    res.status(201).json({
      message: 'Submission created successfully',
      submission
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get user's submissions
router.get('/my', authenticateToken, async (req, res) => {
  try {
    const submissions = await Submission.find({ userId: req.user._id })
      .sort({ createdAt: -1 });

    res.json(submissions);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get single submission
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const submission = await Submission.findById(req.params.id);
    
    if (!submission) {
      return res.status(404).json({ message: 'Submission not found' });
    }

    // Check if user owns submission or is admin
    if (submission.userId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Access denied' });
    }

    res.json(submission);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

export default router;