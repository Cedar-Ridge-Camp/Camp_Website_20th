/**
 * Build-time image optimization script
 * Generates responsive images and WebP variants for zero runtime cost
 */
const sharp = require('sharp');
const { glob } = require('glob');
const path = require('path');
const fs = require('fs').promises;

// Image processing configuration
const SIZES = [640, 1024, 1920];
const QUALITIES = {
  jpeg: 85,
  webp: 85,
  avif: 80
};

const FORMATS = ['webp']; // Focus on WebP for broad support

async function optimizeImages() {
  console.log('🖼️  Starting image optimization...');
  
  try {
    // Find all images in public directory
    const images = await glob('public/images/**/*.{jpg,jpeg,png,JPG,JPEG,PNG}');
    
    if (images.length === 0) {
      console.log('ℹ️  No images found to optimize');
      return;
    }
    
    console.log(`📸 Found ${images.length} images to process`);
    
    let processedCount = 0;
    let totalSavings = 0;
    
    for (const imagePath of images) {
      try {
        const stats = await processImage(imagePath);
        processedCount++;
        totalSavings += stats.savings;
        
        console.log(`✅ ${path.basename(imagePath)} - Saved ${formatBytes(stats.savings)}`);
      } catch (error) {
        console.error(`❌ Failed to process ${imagePath}:`, error.message);
      }
    }
    
    console.log('\n🎉 Image optimization complete!');
    console.log(`📊 Processed: ${processedCount} images`);
    console.log(`💾 Total savings: ${formatBytes(totalSavings)}`);
    
    // Generate image manifest for runtime use
    await generateImageManifest(images);
    
  } catch (error) {
    console.error('💥 Image optimization failed:', error);
    process.exit(1);
  }
}

async function processImage(imagePath) {
  const originalStats = await fs.stat(imagePath);
  const originalSize = originalStats.size;
  
  const { dir, name, ext } = path.parse(imagePath);
  const outputDir = dir;
  
  let totalOutputSize = 0;
  
  // Process each size variant
  for (const size of SIZES) {
    for (const format of FORMATS) {
      const outputPath = path.join(outputDir, `${name}-${size}.${format}`);
      
      await sharp(imagePath)
        .resize(size, null, { 
          withoutEnlargement: true,
          kernel: sharp.kernel.lanczos3
        })
        .toFormat(format, { 
          quality: QUALITIES[format],
          progressive: true,
          mozjpeg: format === 'jpeg'
        })
        .toFile(outputPath);
      
      const outputStats = await fs.stat(outputPath);
      totalOutputSize += outputStats.size;
    }
  }
  
  // Also create a default optimized version
  const defaultPath = path.join(outputDir, `${name}-optimized${ext}`);
  await sharp(imagePath)
    .jpeg({ quality: QUALITIES.jpeg, progressive: true, mozjpeg: true })
    .toFile(defaultPath);
  
  const defaultStats = await fs.stat(defaultPath);
  totalOutputSize += defaultStats.size;
  
  return {
    original: originalSize,
    optimized: totalOutputSize,
    savings: Math.max(0, originalSize - totalOutputSize)
  };
}

async function generateImageManifest(images) {
  console.log('📋 Generating image manifest...');
  
  const manifest = {};
  
  for (const imagePath of images) {
    const relativePath = imagePath.replace('public/', '/');
    const { dir, name } = path.parse(relativePath);
    
    // Generate responsive image data
    manifest[relativePath] = {
      original: relativePath,
      variants: {
        '640w': `${dir}/${name}-640.webp`,
        '1024w': `${dir}/${name}-1024.webp`,
        '1920w': `${dir}/${name}-1920.webp`
      },
      optimized: `${dir}/${name}-optimized.jpg`
    };
  }
  
  // Write manifest to public directory
  await fs.writeFile(
    'public/image-manifest.json',
    JSON.stringify(manifest, null, 2)
  );
  
  // Generate TypeScript types
  const types = `
// Auto-generated image manifest types
export interface ImageVariants {
  original: string;
  variants: {
    '640w': string;
    '1024w': string;
    '1920w': string;
  };
  optimized: string;
}

export type ImageManifest = Record<string, ImageVariants>;

export const imageManifest: ImageManifest = ${JSON.stringify(manifest, null, 2)};
  `.trim();
  
  await fs.writeFile('lib/imageManifest.ts', types);
  
  console.log(`✅ Generated manifest for ${Object.keys(manifest).length} images`);
}

function formatBytes(bytes) {
  if (bytes === 0) return '0 Bytes';
  
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

// Performance monitoring
async function analyzeImagePerformance() {
  const images = await glob('public/images/**/*.{jpg,jpeg,png,webp,avif}');
  
  const stats = {
    totalImages: images.length,
    formats: {},
    sizes: {
      small: 0,    // < 100KB
      medium: 0,   // 100KB - 500KB  
      large: 0,    // 500KB - 1MB
      xlarge: 0    // > 1MB
    },
    totalSize: 0
  };
  
  for (const image of images) {
    const imageStats = await fs.stat(image);
    const size = imageStats.size;
    const ext = path.extname(image).toLowerCase().slice(1);
    
    stats.totalSize += size;
    stats.formats[ext] = (stats.formats[ext] || 0) + 1;
    
    if (size < 100 * 1024) stats.sizes.small++;
    else if (size < 500 * 1024) stats.sizes.medium++;
    else if (size < 1024 * 1024) stats.sizes.large++;
    else stats.sizes.xlarge++;
  }
  
  console.log('\n📊 Image Performance Analysis:');
  console.log(`Total images: ${stats.totalImages}`);
  console.log(`Total size: ${formatBytes(stats.totalSize)}`);
  console.log(`Average size: ${formatBytes(stats.totalSize / stats.totalImages)}`);
  console.log('\nSize distribution:');
  console.log(`  Small (<100KB): ${stats.sizes.small}`);
  console.log(`  Medium (100-500KB): ${stats.sizes.medium}`);
  console.log(`  Large (500KB-1MB): ${stats.sizes.large}`);
  console.log(`  X-Large (>1MB): ${stats.sizes.xlarge}`);
  console.log('\nFormat distribution:');
  Object.entries(stats.formats).forEach(([format, count]) => {
    console.log(`  ${format.toUpperCase()}: ${count}`);
  });
  
  // Warn about large images
  if (stats.sizes.xlarge > 0) {
    console.log(`\n⚠️  ${stats.sizes.xlarge} images are larger than 1MB and may impact performance`);
  }
}

// Run optimization if called directly
if (require.main === module) {
  optimizeImages()
    .then(() => analyzeImagePerformance())
    .then(() => {
      console.log('\n🏁 Image optimization pipeline complete!');
    })
    .catch(error => {
      console.error('Pipeline failed:', error);
      process.exit(1);
    });
}

module.exports = { optimizeImages, generateImageManifest, analyzeImagePerformance };
