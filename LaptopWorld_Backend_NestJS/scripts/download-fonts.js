const https = require('https');
const fs = require('fs');
const path = require('path');

// Đường dẫn lưu fonts
const fontsDir = path.join(__dirname, 'assets', 'fonts');

// Tạo thư mục nếu chưa có
if (!fs.existsSync(fontsDir)) {
  fs.mkdirSync(fontsDir, { recursive: true });
  console.log('✅ Đã tạo thư mục assets/fonts');
}

// URLs của font Noto Sans từ GitHub (Google Fonts repository)
const fonts = [
  {
    name: 'NotoSans-Regular.ttf',
    url: 'https://github.com/google/fonts/raw/main/ofl/notosans/NotoSans%5Bwdth%2Cwght%5D.ttf',
    fallbackUrl: 'https://github.com/notofonts/latin-greek-cyrillic/raw/main/NotoSans/googlefonts/ttf/NotoSans-Regular.ttf'
  },
  {
    name: 'NotoSans-Bold.ttf',
    url: 'https://github.com/notofonts/latin-greek-cyrillic/raw/main/NotoSans/googlefonts/ttf/NotoSans-Bold.ttf',
    fallbackUrl: 'https://github.com/google/fonts/raw/main/ofl/notosans/static/NotoSans-Bold.ttf'
  }
];

/**
 * Hàm download file với xử lý redirect
 */
function downloadFile(url, destination) {
  return new Promise((resolve, reject) => {
    console.log(`   Đang kết nối tới: ${url}`);
    
    const file = fs.createWriteStream(destination);
    
    const makeRequest = (requestUrl, redirectCount = 0) => {
      if (redirectCount > 5) {
        reject(new Error('Quá nhiều redirect'));
        return;
      }

      https.get(requestUrl, (response) => {
        // Xử lý redirect (301, 302, 307, 308)
        if ([301, 302, 307, 308].includes(response.statusCode)) {
          const redirectUrl = response.headers.location;
          console.log(`   Redirect tới: ${redirectUrl}`);
          makeRequest(redirectUrl, redirectCount + 1);
          return;
        }

        // Kiểm tra status code
        if (response.statusCode !== 200) {
          reject(new Error(`HTTP ${response.statusCode}: ${response.statusMessage}`));
          return;
        }

        // Download file
        response.pipe(file);
        
        file.on('finish', () => {
          file.close();
          
          // Kiểm tra file size
          const stats = fs.statSync(destination);
          if (stats.size === 0) {
            reject(new Error('File downloaded is empty'));
          } else {
            resolve(stats.size);
          }
        });

        file.on('error', (err) => {
          fs.unlink(destination, () => {});
          reject(err);
        });
        
      }).on('error', (err) => {
        fs.unlink(destination, () => {});
        reject(err);
      });
    };

    makeRequest(url);
  });
}

/**
 * Download font với fallback URL
 */
async function downloadFontWithFallback(font) {
  const destination = path.join(fontsDir, font.name);
  
  // Kiểm tra font đã tồn tại chưa
  if (fs.existsSync(destination)) {
    const stats = fs.statSync(destination);
    if (stats.size > 100000) { // > 100KB = valid
      console.log(`⏭️  ${font.name} đã tồn tại (${formatBytes(stats.size)}) - bỏ qua`);
      return true;
    } else {
      console.log(`⚠️  ${font.name} tồn tại nhưng bị lỗi (${stats.size} bytes) - tải lại...`);
      fs.unlinkSync(destination);
    }
  }
  
  console.log(`⬇️  Đang download ${font.name}...`);
  
  // Thử URL chính
  try {
    const size = await downloadFile(font.url, destination);
    console.log(`✅ Đã download ${font.name} (${formatBytes(size)})`);
    return true;
  } catch (error) {
    console.log(`   ❌ Lỗi URL chính: ${error.message}`);
    
    // Thử fallback URL
    if (font.fallbackUrl) {
      console.log(`   🔄 Thử fallback URL...`);
      try {
        const size = await downloadFile(font.fallbackUrl, destination);
        console.log(`✅ Đã download ${font.name} (${formatBytes(size)})`);
        return true;
      } catch (fallbackError) {
        console.log(`   ❌ Lỗi fallback URL: ${fallbackError.message}`);
      }
    }
    
    return false;
  }
}

/**
 * Format bytes thành dạng human-readable
 */
function formatBytes(bytes) {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(2) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
}

/**
 * Download tất cả fonts
 */
async function downloadAllFonts() {
  console.log('╔════════════════════════════════════════════════════════════╗');
  console.log('║         DOWNLOAD NOTO SANS FONTS CHO TIẾNG VIỆT           ║');
  console.log('╚════════════════════════════════════════════════════════════╝');
  console.log('');
  
  let successCount = 0;
  let failedFonts = [];
  
  for (const font of fonts) {
    const success = await downloadFontWithFallback(font);
    if (success) {
      successCount++;
    } else {
      failedFonts.push(font.name);
    }
    console.log(''); // Dòng trống giữa các font
  }
  
  console.log('═══════════════════════════════════════════════════════════');
  
  if (successCount === fonts.length) {
    console.log('🎉 HOÀN THÀNH! Tất cả fonts đã được download.');
    console.log('');
    console.log('📂 Vị trí:', fontsDir);
    console.log('');
    console.log('✨ Các file đã tải:');
    fonts.forEach(font => {
      const filePath = path.join(fontsDir, font.name);
      if (fs.existsSync(filePath)) {
        const stats = fs.statSync(filePath);
        console.log(`   - ${font.name}: ${formatBytes(stats.size)}`);
      }
    });
    console.log('');
    console.log('▶️  Tiếp theo: Restart ứng dụng để áp dụng font');
    console.log('   $ npm run start:dev');
  } else {
    console.log(`⚠️  Đã download ${successCount}/${fonts.length} fonts`);
    if (failedFonts.length > 0) {
      console.log('');
      console.log('❌ Các font download thất bại:');
      failedFonts.forEach(name => console.log(`   - ${name}`));
      console.log('');
      console.log('💡 Giải pháp:');
      console.log('   1. Kiểm tra kết nối internet');
      console.log('   2. Download thủ công từ: https://fonts.google.com/noto/specimen/Noto+Sans');
      console.log('   3. Copy file .ttf vào thư mục: ' + fontsDir);
    }
  }
  
  console.log('═══════════════════════════════════════════════════════════');
}

// Chạy script
downloadAllFonts().catch(error => {
  console.error('');
  console.error('❌ LỖI NGHIÊM TRỌNG:', error.message);
  console.error('');
  console.error('Vui lòng download fonts thủ công:');
  console.error('1. Truy cập: https://fonts.google.com/noto/specimen/Noto+Sans');
  console.error('2. Click "Download family"');
  console.error('3. Giải nén và copy NotoSans-Regular.ttf và NotoSans-Bold.ttf');
  console.error('4. Đặt vào thư mục:', fontsDir);
  process.exit(1);
});