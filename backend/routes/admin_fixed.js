import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import PDFDocument from 'pdfkit';
import Submission from '../models/Submission.js';
import { authenticateToken, requireAdmin } from '../middleware/auth.js';

const router = express.Router();

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(process.cwd(), 'uploads', 'annotated');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, `annotated-${uniqueSuffix}${path.extname(file.originalname)}`);
  }
});

const upload = multer({ 
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['image/jpeg', 'image/png', 'image/gif'];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only JPEG, PNG and GIF allowed.'));
    }
  }
});

// Get all submissions (admin only)
router.get('/submissions', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const submissions = await Submission.find().sort({ createdAt: -1 });
    res.json(submissions);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Save annotation
router.post('/submissions/:id/annotate', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { annotationData, annotatedImagesData } = req.body;
    
    // Input validation
    if (!annotationData) {
      return res.status(400).json({ message: 'Annotation data is required' });
    }

    const submission = await Submission.findById(req.params.id);
    if (!submission) {
      return res.status(404).json({ message: 'Submission not found' });
    }

    // Save annotated images if provided
    const annotatedImages = [];
    if (annotatedImagesData && Array.isArray(annotatedImagesData)) {
      annotatedImagesData.forEach((imageData, index) => {
        if (imageData && imageData.startsWith('data:image/')) {
          const matches = imageData.match(/^data:image\/([a-zA-Z]*);base64,(.+)$/);
          if (matches) {
            const extension = matches[1] === 'jpeg' ? 'jpg' : matches[1];
            const data = matches[2];
            const filename = `annotated-${submission.patientId}-${index + 1}-${Date.now()}.${extension}`;
            const filePath = path.join(process.cwd(), 'uploads', 'annotated', filename);
            
            // Ensure directory exists
            const uploadDir = path.dirname(filePath);
            if (!fs.existsSync(uploadDir)) {
              fs.mkdirSync(uploadDir, { recursive: true });
            }
            
            fs.writeFileSync(filePath, data, 'base64');
            annotatedImages.push({
              url: `/uploads/annotated/${filename}`,
              filename: filename
            });
          }
        }
      });
    }

    // Store annotation data and annotated images
    submission.annotationData = annotationData;
    submission.annotatedImages = annotatedImages;
    
    // Backward compatibility - store the first annotated image as main
    const mainAnnotatedImageUrl = annotatedImages.length > 0 ? annotatedImages[0].url : null;
    submission.annotatedImages = annotatedImages;
    submission.annotatedImageUrl = mainAnnotatedImageUrl; // Backward compatibility
    submission.status = 'annotated';
    submission.reviewedBy = req.user._id;

    await submission.save();

    res.json({
      message: 'Annotation saved successfully',
      submission
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get single submission (admin only)
router.get('/submissions/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const submission = await Submission.findById(req.params.id);
    if (!submission) {
      return res.status(404).json({ message: 'Submission not found' });
    }
    res.json(submission);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Generate PDF report
router.post('/submissions/:id/report', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { adminNotes } = req.body;
    const submission = await Submission.findById(req.params.id);

    if (!submission) {
      return res.status(404).json({ message: 'Submission not found' });
    }

    // Generate PDF
    const filename = `report-${submission.patientId}-${Date.now()}.pdf`;
    const filePath = path.join(process.cwd(), 'uploads', 'reports', filename);
    
    // Ensure reports directory exists
    const reportsDir = path.join(process.cwd(), 'uploads', 'reports');
    if (!fs.existsSync(reportsDir)) {
      fs.mkdirSync(reportsDir, { recursive: true });
    }
    
    const doc = new PDFDocument({ 
      size: 'A4',
      margin: 50,
      info: {
        Title: 'Oral Health Screening Report',
        Author: 'OralVis Healthcare System',
        Subject: `Report for Patient ${submission.patientId}`,
        Creator: 'OralVis Healthcare System'
      }
    });
    
    const stream = fs.createWriteStream(filePath);
    doc.pipe(stream);

    // Header with purple background
    doc.rect(0, 0, doc.page.width, 80)
       .fill('#8B5CF6');
    
    doc.fontSize(24)
       .fillColor('white')
       .font('Helvetica-Bold')
       .text('ORAL HEALTH SCREENING REPORT', 50, 25, { align: 'center' });

    // Patient information section
    const patientInfoY = 100;
    doc.fillColor('black')
       .fontSize(14)
       .font('Helvetica-Bold')
       .text('PATIENT INFORMATION', 50, patientInfoY);

    const patientInfo = [
      `Name: ${submission.name}`,
      `Patient ID: ${submission.patientId}`,
      `Email: ${submission.email}`,
      `Date: ${new Date(submission.createdAt).toLocaleDateString('en-US', { 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
      })}`
    ];

    patientInfo.forEach((info, index) => {
      doc.fontSize(11)
         .font('Helvetica')
         .text(info, 50, patientInfoY + 25 + (index * 15));
    });

    // Images section
    const imageY = patientInfoY + 120;
    const imageWidth = 150;
    const imageHeight = 120;
    const imageSpacing = 20;

    // Problem colors for annotations
    const problemColors = {
      'inflamed': '#8B0000', // Dark red
      'malaligned': '#FFD700', // Gold
      'receded': '#808080', // Gray
      'stains': '#FF0000', // Red
      'attrition': '#00BFFF', // Light blue
      'crowns': '#FF69B4' // Pink
    };

    // Helper function to add image with annotations to PDF
    const addImageWithAnnotationsToPDF = (imagePath, x, y, caption, annotations = []) => {
      try {
        if (fs.existsSync(imagePath)) {
          const stats = fs.statSync(imagePath);
          console.log(`Image stats: size=${stats.size} bytes, path=${imagePath}`);
          
          // Check if it's a supported image format
          const ext = path.extname(imagePath).toLowerCase();
          const supportedFormats = ['.jpg', '.jpeg', '.png', '.gif', '.bmp'];
          if (!supportedFormats.includes(ext)) {
            console.error(`Unsupported image format: ${ext}`);
            return false;
          }
          
          if (stats.size > 0) {
            // Add the original image
            console.log(`Adding image to PDF at position (${x}, ${y}) with size ${imageWidth}x${imageHeight}`);
            try {
              doc.image(imagePath, x, y, { width: imageWidth, height: imageHeight });
              console.log(`Successfully added image to PDF`);
            } catch (imageError) {
              console.error(`Error adding image to PDF:`, imageError.message);
              return false;
            }
            
            // Draw annotations on top of the image
            if (annotations && annotations.length > 0) {
              annotations.forEach(annotation => {
                const color = problemColors[annotation.problemType] || '#FF0000';
                
                // Scale annotation coordinates to match PDF image size
                const scaleX = imageWidth / 800; // Assuming original canvas width was 800
                const scaleY = imageHeight / 600; // Assuming original canvas height was 600
                
                doc.strokeColor(color)
                   .lineWidth(2);
                
                if (annotation.type === 'rectangle') {
                  const rectX = x + (annotation.x * scaleX);
                  const rectY = y + (annotation.y * scaleY);
                  const rectWidth = annotation.width * scaleX;
                  const rectHeight = annotation.height * scaleY;
                  
                  doc.rect(rectX, rectY, rectWidth, rectHeight)
                     .stroke();
                } else if (annotation.type === 'circle') {
                  const centerX = x + (annotation.x + annotation.width/2) * scaleX;
                  const centerY = y + (annotation.y + annotation.height/2) * scaleY;
                  const radius = Math.min(annotation.width, annotation.height) * scaleX / 2;
                  
                  doc.circle(centerX, centerY, radius)
                     .stroke();
                } else if (annotation.type === 'line') {
                  const startX = x + annotation.x * scaleX;
                  const startY = y + annotation.y * scaleY;
                  const endX = x + (annotation.x + annotation.width) * scaleX;
                  const endY = y + (annotation.y + annotation.height) * scaleY;
                  
                  doc.moveTo(startX, startY)
                     .lineTo(endX, endY)
                     .stroke();
                } else if (annotation.type === 'freehand' && annotation.points) {
                  if (annotation.points.length > 1) {
                    const startPoint = annotation.points[0];
                    doc.moveTo(x + startPoint.x * scaleX, y + startPoint.y * scaleY);
                    
                    for (let i = 1; i < annotation.points.length; i++) {
                      const point = annotation.points[i];
                      doc.lineTo(x + point.x * scaleX, y + point.y * scaleY);
                    }
                    doc.stroke();
                  }
                }
              });
            }
            
            // Image caption with purple background
            doc.rect(x, y + imageHeight + 5, imageWidth, 20)
               .fill('#8B5CF6')
               .stroke();
            
            doc.fillColor('white')
               .fontSize(10)
               .font('Helvetica-Bold')
               .text(caption, x + 5, y + imageHeight + 8, { width: imageWidth - 10, align: 'center' });
            return true;
          }
        }
        return false;
      } catch (err) {
        console.error(`Error adding image ${caption}:`, err);
        return false;
      }
    };

    // Helper function to add placeholder
    const addImagePlaceholder = (x, y, caption) => {
      doc.rect(x, y, imageWidth, imageHeight)
         .fill('#F3F4F6')
         .stroke();
      doc.fillColor('#6B7280')
         .fontSize(10)
         .text('Image not available', x + imageWidth/2 - 40, y + imageHeight/2 - 5);
      
      // Add caption with purple background
      doc.rect(x, y + imageHeight + 5, imageWidth, 20)
         .fill('#8B5CF6')
         .stroke();
      
      doc.fillColor('white')
         .fontSize(10)
         .font('Helvetica-Bold')
         .text(caption, x + 5, y + imageHeight + 8, { width: imageWidth - 10, align: 'center' });
    };

    // Get annotation data from submission
    const annotationData = submission.annotationData || [];
    
    // Display exactly three images side by side like the sample
    const imageTitles = ['Upper Teeth', 'Front Teeth', 'Lower Teeth'];
    let currentX = 50;
    let currentY = imageY;
    
    // Display up to 3 images with specific titles
    const imagesToShow = submission.originalImages && submission.originalImages.length > 0 
      ? submission.originalImages.slice(0, 3) 
      : submission.originalImageUrl 
        ? [submission.originalImageUrl] 
        : [];
    
    for (let i = 0; i < 3; i++) {
      const title = imageTitles[i];
      let imagePath;
      let imageAnnotations = [];
      
      if (i < imagesToShow.length) {
        let imageUrl;
        if (typeof imagesToShow[i] === 'string') {
          imageUrl = imagesToShow[i];
        } else {
          imageUrl = imagesToShow[i].url;
        }
        
        // Convert URL path to file system path
        if (imageUrl.startsWith('/uploads/')) {
          imagePath = path.join(process.cwd(), imageUrl.substring(1));
        } else if (imageUrl.startsWith('uploads/')) {
          imagePath = path.join(process.cwd(), imageUrl);
        } else {
          imagePath = path.join(process.cwd(), 'uploads', 'images', path.basename(imageUrl));
        }
        
        imageAnnotations = Array.isArray(annotationData) ? annotationData : [];
        
        console.log(`Image ${i + 1}:`);
        console.log(`  Original URL: ${imageUrl}`);
        console.log(`  Constructed path: ${imagePath}`);
        console.log(`  File exists: ${fs.existsSync(imagePath)}`);
      }
      
      if (imagePath && fs.existsSync(imagePath)) {
        console.log(`Adding image ${i + 1} to PDF: ${imagePath}`);
        const success = addImageWithAnnotationsToPDF(imagePath, currentX, currentY, title, imageAnnotations);
        if (!success) {
          console.log(`Failed to add image ${i + 1}, using placeholder`);
          addImagePlaceholder(currentX, currentY, title);
        }
      } else {
        console.log(`Image ${i + 1} not found, using placeholder`);
        addImagePlaceholder(currentX, currentY, title);
      }
      
      currentX += imageWidth + imageSpacing;
    }
    
    imageY = currentY + imageHeight + 30;

    // Legend and Treatment Recommendations - matching the sample format
    const legendY = imageY + 20;
    
    // Legend section
    doc.fillColor('black')
       .fontSize(12)
       .font('Helvetica-Bold')
       .text('Legend:', 50, legendY);

    const legendItems = [
      { color: '#8B0000', problem: 'Inflammed / Red gums', treatment: 'Scaling.' },
      { color: '#FFD700', problem: 'Malaligned', treatment: 'Braces or Clear Aligner' },
      { color: '#808080', problem: 'Receded gums', treatment: 'Gum Surgery.' },
      { color: '#FF0000', problem: 'Stains', treatment: 'Teeth cleaning and polishing.' },
      { color: '#00BFFF', problem: 'Attrition', treatment: 'Filling/ Night Guard.' },
      { color: '#FF69B4', problem: 'Crowns', treatment: 'If the crown is loose or broken, better get it checked. Teeth coloured caps are the best ones.' }
    ];

    let legendX = 50;
    let legendRow = 0;
    legendItems.forEach((item, index) => {
      if (index % 2 === 0 && index > 0) {
        legendRow++;
        legendX = 50;
      } else if (index > 0) {
        legendX += 250;
      }

      const itemY = legendY + 20 + (legendRow * 25);
      
      // Color square
      doc.rect(legendX, itemY, 10, 10)
         .fill(item.color)
         .stroke();
      
      // Problem name
      doc.fillColor('black')
         .fontSize(10)
         .font('Helvetica-Bold')
         .text(item.problem, legendX + 15, itemY + 1);
      
      // Treatment recommendation
      doc.fontSize(9)
         .font('Helvetica')
         .text(item.treatment, legendX + 15, itemY + 12, { width: 220 });
    });

    // Treatment Recommendations section (matching the sample)
    const treatmentY = legendY + 180;
    doc.fillColor('black')
       .fontSize(12)
       .font('Helvetica-Bold')
       .text('TREATMENT RECOMMENDATIONS:', 50, treatmentY);

    // List all treatment recommendations
    const treatmentItems = [
      'Inflammed or Red gums: Scaling.',
      'Malaligned: Braces or Clear Aligner',
      'Receded gums: Gum Surgery.',
      'Stains: Teeth cleaning and polishing.',
      'Attrition: Filling/ Night Guard.',
      'Crowns: If the crown is loose or broken, better get it checked. Teeth coloured caps are the best ones.'
    ];

    treatmentItems.forEach((item, index) => {
      const itemY = treatmentY + 20 + (index * 15);
      doc.fontSize(10)
         .font('Helvetica-Bold')
         .text(item, 50, itemY);
    });

    // Doctor's Notes section
    const doctorsNotesY = treatmentY + 140;
    if (adminNotes) {
      doc.fontSize(12)
         .font('Helvetica-Bold')
         .text('Doctor\'s Notes:', 50, doctorsNotesY);
      
      doc.fontSize(10)
         .font('Helvetica')
         .text(adminNotes, 50, doctorsNotesY + 20, { width: 500 });
    }

    // Patient Notes (if available)
    if (submission.note) {
      const patientNotesY = doctorsNotesY + (adminNotes ? 60 : 0);
      doc.fontSize(12)
         .font('Helvetica-Bold')
         .text('Patient Notes:', 50, patientNotesY);
      
      doc.fontSize(10)
         .font('Helvetica')
         .text(submission.note, 50, patientNotesY + 20, { width: 500 });
    }

    // Footer
    doc.fontSize(10)
       .fillColor('#6B7280')
       .text('Generated by OralVis Healthcare System', 50, doc.page.height - 30);

    doc.end();

    // Wait for PDF to be written
    await new Promise((resolve, reject) => {
      stream.on('finish', () => {
        console.log('✅ PDF generated successfully:', filePath);
        resolve();
      });
      stream.on('error', (err) => {
        console.error('❌ PDF generation error:', err);
        reject(err);
      });
    });

    const reportUrl = `/uploads/reports/${filename}`;

    // Update submission
    submission.reportUrl = reportUrl;
    submission.status = 'reported';
    submission.adminNotes = adminNotes || '';

    await submission.save();

    res.json({
      message: 'Report generated successfully',
      reportUrl: submission.reportUrl,
      submission
    });
  } catch (error) {
    console.error('PDF generation error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

export default router;
