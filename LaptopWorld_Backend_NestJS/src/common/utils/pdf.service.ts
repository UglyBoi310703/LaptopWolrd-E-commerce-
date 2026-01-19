import { Injectable } from '@nestjs/common';
import * as path from 'path';
import * as fs from 'fs';
import { PaymentMethod } from 'common/enums/payment-method.enum';
const PDFDocument = require('pdfkit');

@Injectable()
export class PdfService {
  private readonly fontPath: string;
  private readonly fontBoldPath: string;
  private readonly useCustomFont: boolean;

  constructor() {
    // Khởi tạo font - giữ nguyên logic tìm font
    const fontSearchPaths = [
      {
        regular: path.join(process.cwd(), 'assets', 'fonts', 'NotoSans-Regular.ttf'),
        bold: path.join(process.cwd(), 'assets', 'fonts', 'NotoSans-Bold.ttf'),
      },
      {
        regular: path.join(process.cwd(), 'node_modules', '@fontsource', 'noto-sans', 'files', 'noto-sans-latin-400-normal.woff'),
        bold: path.join(process.cwd(), 'node_modules', '@fontsource', 'noto-sans', 'files', 'noto-sans-latin-700-normal.woff'),
      },
    ];

    let foundFont = false;
    
    for (const fontPath of fontSearchPaths) {
      if (fs.existsSync(fontPath.regular)) {
        this.fontPath = fontPath.regular;
        this.fontBoldPath = fs.existsSync(fontPath.bold) ? fontPath.bold : fontPath.regular;
        this.useCustomFont = true;
        foundFont = true;
        console.log('✅ Đã tìm thấy font tiếng Việt');
        break;
      }
    }

    if (!foundFont) {
      this.fontPath = '';
      this.fontBoldPath = '';
      this.useCustomFont = false;
      console.error('❌ Không tìm thấy font tiếng Việt!');
    }
  }

  /**
   * Đăng ký font cho PDF document
   */
  private registerFonts(doc: any): void {
    if (this.useCustomFont) {
      try {
        const regularPath = path.isAbsolute(this.fontPath)
          ? this.fontPath
          : path.resolve(process.cwd(), this.fontPath);

        if (!fs.existsSync(regularPath)) {
          throw new Error(`Font file not found: ${regularPath}`);
        }

        doc.registerFont('Vietnamese', regularPath);
        
        const boldPath = path.isAbsolute(this.fontBoldPath)
          ? this.fontBoldPath
          : path.resolve(process.cwd(), this.fontBoldPath);
        
        if (fs.existsSync(boldPath) && boldPath !== regularPath) {
          doc.registerFont('VietnameseBold', boldPath);
        } else {
          doc.registerFont('VietnameseBold', regularPath);
        }
        
        doc.font('Vietnamese');
      } catch (error) {
        console.error('❌ Lỗi khi đăng ký font:', error);
        throw error;
      }
    }
  }

  /**
   * Lấy font name
   */
  private getFont(weight: 'normal' | 'bold' = 'normal'): string {
    if (this.useCustomFont) {
      return weight === 'bold' ? 'VietnameseBold' : 'Vietnamese';
    }
    return weight === 'bold' ? 'Helvetica-Bold' : 'Helvetica';
  }

  /**
   * Đảm bảo có đủ không gian
   */
  private ensureSpace(doc: any, neededHeight: number): void {
    if (doc.y + neededHeight > doc.page.height - 50) {
      doc.addPage();
    }
  }

  /**
   * Format số tiền
   */
  formatCurrency(amount: number | string | null | undefined): string {
    if (amount === null || amount === undefined) {
      return '0';
    }
    const numAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
    if (isNaN(numAmount)) {
      return '0';
    }
    return new Intl.NumberFormat('vi-VN').format(Math.round(numAmount));
  }

  /**
   * Format ngày tháng
   */
  formatDate(date: Date | string): string {
    const d = typeof date === 'string' ? new Date(date) : date;
    return d.toLocaleDateString('vi-VN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
  }

  /**
   * Chuyển số thành chữ tiếng Việt
   */
  numberToVietnameseWords(num: number): string {
    if (num === 0) return 'Không đồng';
    
    const ones = ['', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín'];
    const units = ['', 'nghìn', 'triệu', 'tỷ'];
    
    const numStr = Math.floor(num).toString();
    const groups: string[] = [];
    
    // Chia thành các nhóm 3 chữ số
    for (let i = numStr.length; i > 0; i -= 3) {
      groups.unshift(numStr.substring(Math.max(0, i - 3), i));
    }
    
    const result: string[] = [];
    
    for (let i = 0; i < groups.length; i++) {
      const groupValue = parseInt(groups[i]);
      if (groupValue === 0) continue;
      
      const groupWords = this.readThreeDigitsSimple(groupValue, ones);
      const unitIndex = groups.length - i - 1;
      
      if (groupWords) {
        result.push(groupWords + (unitIndex > 0 ? ' ' + units[unitIndex] : ''));
      }
    }
    
    return result.join(' ') + ' đồng';
  }

  private readThreeDigitsSimple(num: number, ones: string[]): string {
    if (num === 0) return '';
    
    const hundred = Math.floor(num / 100);
    const ten = Math.floor((num % 100) / 10);
    const one = num % 10;
    
    const result: string[] = [];
    
    if (hundred > 0) {
      result.push(ones[hundred] + ' trăm');
    }
    
    if (ten > 1) {
      result.push(ones[ten] + ' mươi');
      if (one > 0) {
        result.push(one === 5 ? 'lăm' : ones[one]);
      }
    } else if (ten === 1) {
      result.push('mười');
      if (one > 0) {
        result.push(one === 5 ? 'lăm' : ones[one]);
      }
    } else if (one > 0) {
      if (hundred > 0) {
        result.push('lẻ');
      }
      result.push(ones[one]);
    }
    
    return result.join(' ');
  }

  /**
   * TẠO PHIẾU NHẬP KHO - THEO THÔNG TƯ 99/2025/TT-BTC
   * Mẫu số: 01-VT
   */
  async generateWarehouseReceipt(receipt: any): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      try {
        const doc = new PDFDocument({
          size: 'A4',
          margins: { top: 30, bottom: 30, left: 40, right: 40 },
        });
  
        this.registerFonts(doc);
  
        const chunks: Buffer[] = [];
        doc.on('data', (chunk) => chunks.push(chunk));
        doc.on('end', () => resolve(Buffer.concat(chunks)));
        doc.on('error', reject);
  
        // ===== HELPER FUNCTIONS =====
        
        // Tính chiều cao cần thiết cho text
        const calculateTextHeight = (text: string, width: number, fontSize: number): number => {
          doc.fontSize(fontSize);
          const height = doc.heightOfString(text, { width: width - 6 });
          return height + 12; // padding top + bottom
        };
  
        // Vẽ cell với text tự động wrap
        const drawCell = (
          text: string, 
          x: number, 
          y: number, 
          width: number, 
          height: number, 
          options: { 
            align?: 'left' | 'center' | 'right', 
            valign?: 'top' | 'middle' | 'bottom',
            fontSize?: number,
            bold?: boolean,
            padding?: number
          } = {}
        ) => {
          const {
            align = 'left',
            valign = 'middle',
            fontSize = 10,
            bold = false,
            padding = 3
          } = options;
  
          // Vẽ border
          doc.rect(x, y, width, height).stroke();
  
          // Set font
          doc.fontSize(fontSize).font(this.getFont(bold ? 'bold' : undefined));
  
          // Tính vị trí Y dựa trên valign
          const textHeight = doc.heightOfString(text, { 
            width: width - (padding * 2),
            align: align
          });
          
          let textY = y + padding;
          if (valign === 'middle') {
            textY = y + (height - textHeight) / 2;
          } else if (valign === 'bottom') {
            textY = y + height - textHeight - padding;
          }
  
          // Vẽ text
          doc.text(text, x + padding, textY, {
            width: width - (padding * 2),
            align: align,
            lineGap: 0
          });
        };
  
        // ===== HEADER =====
        let y = 40;
        
        doc.fontSize(11).font(this.getFont());
        doc.text(`Đơn vị: ${receipt.unit_name || '................'}`, 40, y);
        
        y += 15;
        doc.text(`Bộ phận: ${receipt.department || '…………'}`, 40, y);
        
        y += 35;
  
        // ===== TIÊU ĐỀ =====
        doc.fontSize(16).font(this.getFont('bold'));
        doc.text('PHIẾU NHẬP KHO', 0, y, { align: 'center', width: 555 });
        y += 25;
  
        doc.fontSize(11).font(this.getFont());
        const receiptDate = receipt.receipt_date ? new Date(receipt.receipt_date) : new Date();
        doc.text(
          `Ngày ${receiptDate.getDate()} tháng ${receiptDate.getMonth() + 1} năm ${receiptDate.getFullYear()}`,
          0, y, { align: 'center', width: 555 }
        );
        y += 18;
        
        doc.text(`Số: ${receipt.receipt_number || '............'}`, 0, y, { align: 'center', width: 555 });
        y += 25;
  
        // ===== THÔNG TIN KẾ TOÁN =====
        doc.fontSize(11).font(this.getFont());
        doc.text(`Nợ: ${receipt.debit_account || '............'}`, 40, y);
        y += 15;
        doc.text(`Có: ${receipt.credit_account || '............'}`, 40, y);
        y += 20;
  
        // ===== THÔNG TIN NHẬP HÀNG =====
        doc.text(`- Họ và tên người giao: ${receipt.supplier_name || ''}`, 40, y);
        y += 15;
        
        const sourceDoc = receipt.source_document || '.......................';
        const sourceNo = receipt.source_number || '.......';
        const sourceDate = receipt.source_date ? new Date(receipt.source_date) : null;
        const sourceDateStr = sourceDate 
          ? `ngày ${sourceDate.getDate()} tháng ${sourceDate.getMonth() + 1} năm ${sourceDate.getFullYear()}`
          : 'ngày ...... tháng .... năm ......';
        
        doc.text(`- Theo ${sourceDoc} số ${sourceNo} ${sourceDateStr} của`, 40, y);
        y += 15;
        
        const warehouse = receipt.warehouse?.warehouse_name || '.........................................';
        const location = receipt.location || '';
        doc.text(`Nhập tại kho: ${warehouse}${location ? ' địa điểm ' + location : ' địa điểm'}`, 40, y);
        y += 25;
  
        // ===== BẢNG CHI TIẾT =====
        const tableTop = y;
        
        // Tính toán độ rộng để vừa với trang A4 (595pt width, margins 40pt mỗi bên = 515pt available)
        const availableWidth = 515;
        const colWidths = {
          stt: 30,              // 5.8%
          ten: 180,             // 35%
          maso: 60,             // 11.7%
          dvt: 40,              // 7.8%
          slChungTu: 40,        // 7.8%
          slThucNhap: 40,       // 7.8%
          donGia: 60,           // 11.7%
          thanhTien: 65,        // 12.6%
        };
        
        const totalWidth = Object.values(colWidths).reduce((a, b) => a + b, 0);
        console.log('Total table width:', totalWidth, 'Available:', availableWidth);
        
        const startX = 40;
  
        // ===== HEADER BẢNG =====
        const headerMainHeight = 20;
        const headerSubHeight = 30;
        const totalHeaderHeight = headerMainHeight + headerSubHeight;
        
        let x = startX;
        
        doc.fontSize(9).font(this.getFont('bold'));
        
        // STT
        drawCell('STT', x, tableTop, colWidths.stt, totalHeaderHeight, {
          align: 'center',
          valign: 'middle',
          fontSize: 9,
          bold: true
        });
        x += colWidths.stt;
        
        // Tên sản phẩm
        drawCell('Tên, nhãn hiệu, quy cách, phẩm chất vật tư, dụng cụ sản phẩm, hàng hóa', 
          x, tableTop, colWidths.ten, totalHeaderHeight, {
          align: 'center',
          valign: 'middle',
          fontSize: 8,
          bold: true
        });
        x += colWidths.ten;
        
        // Mã số
        drawCell('Mã\nsố', x, tableTop, colWidths.maso, totalHeaderHeight, {
          align: 'center',
          valign: 'middle',
          fontSize: 9,
          bold: true
        });
        x += colWidths.maso;
        
        // Đơn vị tính
        drawCell('Đơn\nvị tính', x, tableTop, colWidths.dvt, totalHeaderHeight, {
          align: 'center',
          valign: 'middle',
          fontSize: 8.5,
          bold: true
        });
        x += colWidths.dvt;
        
        // Cột "Số lượng" - có 2 cột con
        const slX = x;
        const slWidth = colWidths.slChungTu + colWidths.slThucNhap;
        
        // Border ngoài
        doc.rect(slX, tableTop, slWidth, totalHeaderHeight).stroke();
        
        // Text "Số lượng"
        doc.fontSize(9).font(this.getFont('bold'));
        doc.text('Số lượng', slX, tableTop + 5, { 
          width: slWidth, 
          align: 'center',
          lineBreak: false
        });
        
        // Đường kẻ ngang
        doc.moveTo(slX, tableTop + headerMainHeight)
           .lineTo(slX + slWidth, tableTop + headerMainHeight)
           .stroke();
        
        // Đường kẻ dọc
        doc.moveTo(slX + colWidths.slChungTu, tableTop + headerMainHeight)
           .lineTo(slX + colWidths.slChungTu, tableTop + totalHeaderHeight)
           .stroke();
        
        // Sub-columns - không dùng drawCell để tránh vẽ border trùng
        doc.fontSize(7.5).font(this.getFont());
        const subY = tableTop + headerMainHeight;
        
        // Theo chứng từ
        const subTextY = subY + (headerSubHeight - doc.heightOfString('Theo\nchứng\ntừ', { width: colWidths.slChungTu - 4 })) / 2;
        doc.text('Theo\nchứng\ntừ', slX + 2, subTextY, { 
          width: colWidths.slChungTu - 4, 
          align: 'center',
          lineGap: 0
        });
        
        // Thực nhập
        const subTextY2 = subY + (headerSubHeight - doc.heightOfString('Thực\nnhập', { width: colWidths.slThucNhap - 4 })) / 2;
        doc.text('Thực\nnhập', slX + colWidths.slChungTu + 2, subTextY2, { 
          width: colWidths.slThucNhap - 4, 
          align: 'center',
          lineGap: 0
        });
        
        x = slX + slWidth;
        
        // Đơn giá
        drawCell('Đơn\ngiá', x, tableTop, colWidths.donGia, totalHeaderHeight, {
          align: 'center',
          valign: 'middle',
          fontSize: 9,
          bold: true
        });
        x += colWidths.donGia;
        
        // Thành tiền
        drawCell('Thành\ntiền', x, tableTop, colWidths.thanhTien, totalHeaderHeight, {
          align: 'center',
          valign: 'middle',
          fontSize: 9,
          bold: true
        });
  
        // ===== DATA ROWS =====
        y = tableTop + totalHeaderHeight;
        doc.fontSize(10).font(this.getFont());
        
        // Nhóm items theo product_id
        const groupedItems = (receipt.items || []).reduce((acc: any, item: any) => {
          const productId = item.product_id;
          if (!acc[productId]) {
            acc[productId] = {
              product: item.product,
              items: [],
              quantity: 0,
              totalAmount: 0,
            };
          }
          acc[productId].items.push(item);
          acc[productId].quantity += 1;
          const unitPrice = typeof item.unit_price === 'string' 
            ? parseFloat(item.unit_price) 
            : (item.unit_price || 0);
          acc[productId].totalAmount += (isNaN(unitPrice) ? 0 : unitPrice);
          return acc;
        }, {});
  
        const productGroups = Object.values(groupedItems);
        let rowIndex = 1;
        let totalAmount = 0;
  
        productGroups.forEach((group: any) => {
          const productName = group.product?.product_name || '';
          const productSku = group.product?.sku || '';
          const quantity = group.quantity;
          const totalGroupAmount = group.totalAmount;
          const avgUnitPrice = quantity > 0 ? totalGroupAmount / quantity : 0;
          totalAmount += totalGroupAmount;
  
          // Tính chiều cao cần thiết cho row này
          const minRowHeight = 18;
          const productNameHeight = calculateTextHeight(productName, colWidths.ten, 9);
          const productSkuHeight = calculateTextHeight(productSku, colWidths.maso, 9);
          
          const dataRowHeight = Math.max(minRowHeight, productNameHeight, productSkuHeight);
          
          this.ensureSpace(doc, dataRowHeight + 10);
  
          x = startX;
          
          // STT
          drawCell(rowIndex.toString(), x, y, colWidths.stt, dataRowHeight, {
            align: 'center',
            valign: 'middle',
            fontSize: 9
          });
          x += colWidths.stt;
          
          // Tên sản phẩm - Tự động wrap
          drawCell(productName, x, y, colWidths.ten, dataRowHeight, {
            align: 'left',
            valign: 'middle',
            fontSize: 9
          });
          x += colWidths.ten;
          
          // Mã số - Tự động wrap nếu dài
          drawCell(productSku, x, y, colWidths.maso, dataRowHeight, {
            align: 'center',
            valign: 'middle',
            fontSize: 9
          });
          x += colWidths.maso;
          
          // Đơn vị tính
          drawCell('Cái', x, y, colWidths.dvt, dataRowHeight, {
            align: 'center',
            valign: 'middle',
            fontSize: 9
          });
          x += colWidths.dvt;
          
          // Số lượng theo chứng từ
          drawCell(quantity.toString(), x, y, colWidths.slChungTu, dataRowHeight, {
            align: 'center',
            valign: 'middle',
            fontSize: 9
          });
          x += colWidths.slChungTu;
          
          // Số lượng thực nhập
          drawCell(quantity.toString(), x, y, colWidths.slThucNhap, dataRowHeight, {
            align: 'center',
            valign: 'middle',
            fontSize: 9
          });
          x += colWidths.slThucNhap;
          
          // Đơn giá
          drawCell(this.formatCurrency(avgUnitPrice), x, y, colWidths.donGia, dataRowHeight, {
            align: 'right',
            valign: 'middle',
            fontSize: 9
          });
          x += colWidths.donGia;
          
          // Thành tiền
          drawCell(this.formatCurrency(totalGroupAmount), x, y, colWidths.thanhTien, dataRowHeight, {
            align: 'right',
            valign: 'middle',
            fontSize: 9
          });
  
          y += dataRowHeight;
          rowIndex++;
        });
  
        // ===== DÒNG CỘNG =====
        const totalRowHeight = 18;
        
        x = startX;
        
        drawCell('', x, y, colWidths.stt, totalRowHeight, {
          align: 'center',
          valign: 'middle',
          fontSize: 9,
          bold: true
        });
        x += colWidths.stt;
        
        drawCell('Cộng', x, y, colWidths.ten, totalRowHeight, {
          align: 'left',
          valign: 'middle',
          fontSize: 10,
          bold: true
        });
        x += colWidths.ten;
        
        drawCell('x', x, y, colWidths.maso, totalRowHeight, {
          align: 'center',
          valign: 'middle',
          fontSize: 9,
          bold: true
        });
        x += colWidths.maso;
        
        drawCell('x', x, y, colWidths.dvt, totalRowHeight, {
          align: 'center',
          valign: 'middle',
          fontSize: 9,
          bold: true
        });
        x += colWidths.dvt;
        
        drawCell('x', x, y, colWidths.slChungTu, totalRowHeight, {
          align: 'center',
          valign: 'middle',
          fontSize: 9,
          bold: true
        });
        x += colWidths.slChungTu;
        
        drawCell('x', x, y, colWidths.slThucNhap, totalRowHeight, {
          align: 'center',
          valign: 'middle',
          fontSize: 9,
          bold: true
        });
        x += colWidths.slThucNhap;
        
        drawCell('x', x, y, colWidths.donGia, totalRowHeight, {
          align: 'center',
          valign: 'middle',
          fontSize: 9,
          bold: true
        });
        x += colWidths.donGia;
        
        drawCell(this.formatCurrency(totalAmount), x, y, colWidths.thanhTien, totalRowHeight, {
          align: 'right',
          valign: 'middle',
          fontSize: 9,
          bold: true
        });
        
        y += totalRowHeight + 15;
  
        // ===== FOOTER =====
        doc.fontSize(11).font(this.getFont());
        
        doc.text(`- Tổng số tiền (viết bằng chữ): ${this.numberToVietnameseWords(totalAmount)}`, startX, y);
        y += 15;
        
        doc.text('- Số chứng từ gốc kèm theo:', startX, y);
        y += 35;
  
      // ===== CHỮ KÝ =====
this.ensureSpace(doc, 100);

const signY = y;
const signSpacing = 128;
const signWidth = 120;

// Dòng "Ngày... tháng... năm..." ở trên cùng bên phải, in thường
doc.fontSize(10).font(this.getFont()); // Font thường
const lastSignX = startX + signSpacing * 3;
doc.text('Ngày... tháng... năm...', lastSignX, signY, { width: signWidth, align: 'center' });

// Cách xuống 20px cho các chức danh
const titleY = signY + 20;

// Người lập phiếu
doc.fontSize(10).font(this.getFont('bold'));
doc.text('Người lập phiếu', startX, titleY, { width: signWidth, align: 'center' });
doc.fontSize(9).font(this.getFont());
doc.text('(Ký, họ tên)', startX, titleY + 15, { width: signWidth, align: 'center' });
if (receipt.creator?.full_name) {
  doc.text(receipt.creator.full_name, startX, titleY + 60, { width: signWidth, align: 'center' });
}

// Người giao hàng
doc.fontSize(10).font(this.getFont('bold'));
doc.text('Người giao hàng', startX + signSpacing, titleY, { width: signWidth, align: 'center' });
doc.fontSize(9).font(this.getFont());
doc.text('(Ký, họ tên)', startX + signSpacing, titleY + 15, { width: signWidth, align: 'center' });
if (receipt.supplier_name) {
  doc.text(receipt.supplier_name, startX + signSpacing, titleY + 60, { width: signWidth, align: 'center' });
}

// Thủ kho
doc.fontSize(10).font(this.getFont('bold'));
doc.text('Thủ kho', startX + signSpacing * 2, titleY, { width: signWidth, align: 'center' });
doc.fontSize(9).font(this.getFont());
doc.text('(Ký, họ tên)', startX + signSpacing * 2, titleY + 15, { width: signWidth, align: 'center' });

// Kế toán trưởng
doc.fontSize(10).font(this.getFont('bold'));
doc.text('Kế toán trưởng', lastSignX, titleY, { width: signWidth, align: 'center' });
doc.fontSize(8).font(this.getFont());
doc.text('(Hoặc bộ phận có nhu', lastSignX, titleY + 15, { width: signWidth, align: 'center' });
doc.text('cầu nhập)', lastSignX, titleY + 25, { width: signWidth, align: 'center' });
doc.fontSize(9).font(this.getFont());
doc.text('(Ký, họ tên)', lastSignX, titleY + 35, { width: signWidth, align: 'center' });

doc.end();
      } catch (error) {
        reject(error);
      }
    });
  }
  /**
   * TẠO PHIẾU NHẬP KHO NỘI BỘ - KHÁCH TRẢ HÀNG
   * Phiếu nhập kho loại CUSTOMER_RETURN
   * Dựa trên mẫu phiếu nhập kho thông thường nhưng điều chỉnh cho phù hợp với nhập lại từ khách hàng
   */
  async generateWarehouseReceiptCustomerReturn(receipt: any): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      try {
        const doc = new PDFDocument({
          size: 'A4',
          margins: { top: 30, bottom: 30, left: 40, right: 40 },
        });
  
        this.registerFonts(doc);
  
        const chunks: Buffer[] = [];
        doc.on('data', (chunk) => chunks.push(chunk));
        doc.on('end', () => resolve(Buffer.concat(chunks)));
        doc.on('error', reject);
  
        // ===== HELPER FUNCTIONS =====
        
        // Tính chiều cao cần thiết cho text
        const calculateTextHeight = (text: string, width: number, fontSize: number): number => {
          doc.fontSize(fontSize);
          const height = doc.heightOfString(text, { width: width - 6 });
          return height + 12; // padding top + bottom
        };
  
        // Vẽ cell với text tự động wrap
        const drawCell = (
          text: string, 
          x: number, 
          y: number, 
          width: number, 
          height: number, 
          options: { 
            align?: 'left' | 'center' | 'right', 
            valign?: 'top' | 'middle' | 'bottom',
            fontSize?: number,
            bold?: boolean,
            padding?: number
          } = {}
        ) => {
          const {
            align = 'left',
            valign = 'middle',
            fontSize = 10,
            bold = false,
            padding = 3
          } = options;
  
          // Vẽ border
          doc.rect(x, y, width, height).stroke();
  
          // Set font
          doc.fontSize(fontSize).font(this.getFont(bold ? 'bold' : undefined));
  
          // Tính vị trí Y dựa trên valign
          const textHeight = doc.heightOfString(text, { 
            width: width - (padding * 2),
            align: align
          });
          
          let textY = y + padding;
          if (valign === 'middle') {
            textY = y + (height - textHeight) / 2;
          } else if (valign === 'bottom') {
            textY = y + height - textHeight - padding;
          }
  
          // Vẽ text
          doc.text(text, x + padding, textY, {
            width: width - (padding * 2),
            align: align,
            lineGap: 0
          });
        };
  
        // ===== HEADER =====
        let y = 40;
        
        doc.fontSize(11).font(this.getFont());
        doc.text(`Đơn vị: ${receipt.unit_name || '................'}`, 40, y);
        
        y += 15;
        doc.text(`Bộ phận: ${receipt.department || '…………'}`, 40, y);
        
        y += 35;
  
        // ===== TIÊU ĐỀ =====
        doc.fontSize(16).font(this.getFont('bold'));
        doc.text('PHIẾU NHẬP KHO', 0, y, { align: 'center', width: 555 });
        y += 20;
        
        doc.fontSize(11).font(this.getFont());
        doc.text('(Nhập lại từ khách hàng trả hàng)', 0, y, { align: 'center', width: 555 });
        y += 25;
  
        doc.fontSize(11).font(this.getFont());
        const receiptDate = receipt.receipt_date ? new Date(receipt.receipt_date) : new Date();
        doc.text(
          `Ngày ${receiptDate.getDate()} tháng ${receiptDate.getMonth() + 1} năm ${receiptDate.getFullYear()}`,
          0, y, { align: 'center', width: 555 }
        );
        y += 18;
        
        doc.text(`Số: ${receipt.receipt_code || '............'}`, 0, y, { align: 'center', width: 555 });
        y += 25;
  
        // ===== THÔNG TIN KẾ TOÁN =====
        doc.fontSize(11).font(this.getFont());
        doc.text(`Nợ: ${receipt.debit_account || '............'}`, 40, y);
        y += 15;
        doc.text(`Có: ${receipt.credit_account || '............'}`, 40, y);
        y += 20;
  
        // ===== THÔNG TIN NHẬP HÀNG =====
        // Lấy mã đơn hàng (có thể có nhiều đơn hàng)
        const orderCodes = (receipt as any).order_codes || [];
        const orderCodesText = orderCodes.length > 0 
          ? ` - Mã đơn hàng: ${orderCodes.join(', ')}`
          : '';
        
        doc.text(`- Lý do nhập kho: Nhập kho sản phẩm từ đơn hàng bị hủy${orderCodesText}`, 40, y);
        y += 15;
        
        if (receipt.notes) {
          doc.text(`- Ghi chú: ${receipt.notes}`, 40, y);
          y += 15;
        }
        
        const warehouse = receipt.warehouse?.warehouse_name || '.........................................';
        const location = receipt.location || '';
        doc.text(`Nhập tại kho: ${warehouse}${location ? ' địa điểm ' + location : ' địa điểm'}`, 40, y);
        y += 25;
  
        // ===== BẢNG CHI TIẾT =====
        const tableTop = y;
        
        // Tính toán độ rộng để vừa với trang A4 (595pt width, margins 40pt mỗi bên = 515pt available)
        const availableWidth = 515;
        const colWidths = {
          stt: 30,              // 5.8%
          ten: 180,             // 35%
          maso: 60,             // 11.7%
          dvt: 40,              // 7.8%
          slChungTu: 40,        // 7.8%
          slThucNhap: 40,       // 7.8%
          donGia: 60,           // 11.7%
          thanhTien: 65,        // 12.6%
        };
        
        const totalWidth = Object.values(colWidths).reduce((a, b) => a + b, 0);
        const startX = 40;
  
        // ===== HEADER BẢNG =====
        const headerMainHeight = 20;
        const headerSubHeight = 30;
        const totalHeaderHeight = headerMainHeight + headerSubHeight;
        
        let x = startX;
        
        doc.fontSize(9).font(this.getFont('bold'));
        
        // STT
        drawCell('STT', x, tableTop, colWidths.stt, totalHeaderHeight, {
          align: 'center',
          valign: 'middle',
          fontSize: 9,
          bold: true
        });
        x += colWidths.stt;
        
        // Tên sản phẩm
        drawCell('Tên, nhãn hiệu, quy cách, phẩm chất vật tư, dụng cụ sản phẩm, hàng hóa', 
          x, tableTop, colWidths.ten, totalHeaderHeight, {
          align: 'center',
          valign: 'middle',
          fontSize: 8,
          bold: true
        });
        x += colWidths.ten;
        
        // Mã số
        drawCell('Mã\nsố', x, tableTop, colWidths.maso, totalHeaderHeight, {
          align: 'center',
          valign: 'middle',
          fontSize: 9,
          bold: true
        });
        x += colWidths.maso;
        
        // Đơn vị tính
        drawCell('Đơn\nvị tính', x, tableTop, colWidths.dvt, totalHeaderHeight, {
          align: 'center',
          valign: 'middle',
          fontSize: 8.5,
          bold: true
        });
        x += colWidths.dvt;
        
        // Cột "Số lượng" - có 2 cột con
        const slX = x;
        const slWidth = colWidths.slChungTu + colWidths.slThucNhap;
        
        // Border ngoài
        doc.rect(slX, tableTop, slWidth, totalHeaderHeight).stroke();
        
        // Text "Số lượng"
        doc.fontSize(9).font(this.getFont('bold'));
        doc.text('Số lượng', slX, tableTop + 5, { 
          width: slWidth, 
          align: 'center',
          lineBreak: false
        });
        
        // Đường kẻ ngang
        doc.moveTo(slX, tableTop + headerMainHeight)
           .lineTo(slX + slWidth, tableTop + headerMainHeight)
           .stroke();
        
        // Đường kẻ dọc
        doc.moveTo(slX + colWidths.slChungTu, tableTop + headerMainHeight)
           .lineTo(slX + colWidths.slChungTu, tableTop + totalHeaderHeight)
           .stroke();
        
        // Sub-columns - không dùng drawCell để tránh vẽ border trùng
        doc.fontSize(7.5).font(this.getFont());
        const subY = tableTop + headerMainHeight;
        
        // Theo chứng từ
        const subTextY = subY + (headerSubHeight - doc.heightOfString('Theo\nchứng\ntừ', { width: colWidths.slChungTu - 4 })) / 2;
        doc.text('Theo\nchứng\ntừ', slX + 2, subTextY, { 
          width: colWidths.slChungTu - 4, 
          align: 'center',
          lineGap: 0
        });
        
        // Thực nhập
        const subTextY2 = subY + (headerSubHeight - doc.heightOfString('Thực\nnhập', { width: colWidths.slThucNhap - 4 })) / 2;
        doc.text('Thực\nnhập', slX + colWidths.slChungTu + 2, subTextY2, { 
          width: colWidths.slThucNhap - 4, 
          align: 'center',
          lineGap: 0
        });
        
        x = slX + slWidth;
        
        // Đơn giá
        drawCell('Đơn\ngiá', x, tableTop, colWidths.donGia, totalHeaderHeight, {
          align: 'center',
          valign: 'middle',
          fontSize: 9,
          bold: true
        });
        x += colWidths.donGia;
        
        // Thành tiền
        drawCell('Thành\ntiền', x, tableTop, colWidths.thanhTien, totalHeaderHeight, {
          align: 'center',
          valign: 'middle',
          fontSize: 9,
          bold: true
        });
  
        // ===== DATA ROWS =====
        y = tableTop + totalHeaderHeight;
        doc.fontSize(10).font(this.getFont());
        
        // Nhóm items theo product_id
        const groupedItems = (receipt.items || []).reduce((acc: any, item: any) => {
          const productId = item.product_id;
          if (!acc[productId]) {
            acc[productId] = {
              product: item.product,
              items: [],
              quantity: 0,
              totalAmount: 0,
            };
          }
          acc[productId].items.push(item);
          acc[productId].quantity += 1;
          const unitPrice = typeof item.unit_price === 'string' 
            ? parseFloat(item.unit_price) 
            : (item.unit_price || 0);
          acc[productId].totalAmount += (isNaN(unitPrice) ? 0 : unitPrice);
          return acc;
        }, {});
  
        const productGroups = Object.values(groupedItems);
        let rowIndex = 1;
        let totalAmount = 0;
  
        productGroups.forEach((group: any) => {
          const productName = group.product?.product_name || '';
          const productSku = group.product?.sku || '';
          const quantity = group.quantity;
          const totalGroupAmount = group.totalAmount;
          const avgUnitPrice = quantity > 0 ? totalGroupAmount / quantity : 0;
          totalAmount += totalGroupAmount;
  
          // Tính chiều cao cần thiết cho row này
          const minRowHeight = 18;
          const productNameHeight = calculateTextHeight(productName, colWidths.ten, 9);
          const productSkuHeight = calculateTextHeight(productSku, colWidths.maso, 9);
          
          const dataRowHeight = Math.max(minRowHeight, productNameHeight, productSkuHeight);
          
          this.ensureSpace(doc, dataRowHeight + 10);
  
          x = startX;
          
          // STT
          drawCell(rowIndex.toString(), x, y, colWidths.stt, dataRowHeight, {
            align: 'center',
            valign: 'middle',
            fontSize: 9
          });
          x += colWidths.stt;
          
          // Tên sản phẩm - Tự động wrap
          drawCell(productName, x, y, colWidths.ten, dataRowHeight, {
            align: 'left',
            valign: 'middle',
            fontSize: 9
          });
          x += colWidths.ten;
          
          // Mã số - Tự động wrap nếu dài
          drawCell(productSku, x, y, colWidths.maso, dataRowHeight, {
            align: 'center',
            valign: 'middle',
            fontSize: 9
          });
          x += colWidths.maso;
          
          // Đơn vị tính
          drawCell('Cái', x, y, colWidths.dvt, dataRowHeight, {
            align: 'center',
            valign: 'middle',
            fontSize: 9
          });
          x += colWidths.dvt;
          
          // Số lượng theo chứng từ
          drawCell(quantity.toString(), x, y, colWidths.slChungTu, dataRowHeight, {
            align: 'center',
            valign: 'middle',
            fontSize: 9
          });
          x += colWidths.slChungTu;
          
          // Số lượng thực nhập
          drawCell(quantity.toString(), x, y, colWidths.slThucNhap, dataRowHeight, {
            align: 'center',
            valign: 'middle',
            fontSize: 9
          });
          x += colWidths.slThucNhap;
          
          // Đơn giá
          drawCell(this.formatCurrency(avgUnitPrice), x, y, colWidths.donGia, dataRowHeight, {
            align: 'right',
            valign: 'middle',
            fontSize: 9
          });
          x += colWidths.donGia;
          
          // Thành tiền
          drawCell(this.formatCurrency(totalGroupAmount), x, y, colWidths.thanhTien, dataRowHeight, {
            align: 'right',
            valign: 'middle',
            fontSize: 9
          });
  
          y += dataRowHeight;
          rowIndex++;
        });
  
        // ===== DÒNG CỘNG =====
        const totalRowHeight = 18;
        
        x = startX;
        
        drawCell('', x, y, colWidths.stt, totalRowHeight, {
          align: 'center',
          valign: 'middle',
          fontSize: 9,
          bold: true
        });
        x += colWidths.stt;
        
        drawCell('Cộng', x, y, colWidths.ten, totalRowHeight, {
          align: 'left',
          valign: 'middle',
          fontSize: 10,
          bold: true
        });
        x += colWidths.ten;
        
        drawCell('x', x, y, colWidths.maso, totalRowHeight, {
          align: 'center',
          valign: 'middle',
          fontSize: 9,
          bold: true
        });
        x += colWidths.maso;
        
        drawCell('x', x, y, colWidths.dvt, totalRowHeight, {
          align: 'center',
          valign: 'middle',
          fontSize: 9,
          bold: true
        });
        x += colWidths.dvt;
        
        drawCell('x', x, y, colWidths.slChungTu, totalRowHeight, {
          align: 'center',
          valign: 'middle',
          fontSize: 9,
          bold: true
        });
        x += colWidths.slChungTu;
        
        drawCell('x', x, y, colWidths.slThucNhap, totalRowHeight, {
          align: 'center',
          valign: 'middle',
          fontSize: 9,
          bold: true
        });
        x += colWidths.slThucNhap;
        
        drawCell('x', x, y, colWidths.donGia, totalRowHeight, {
          align: 'center',
          valign: 'middle',
          fontSize: 9,
          bold: true
        });
        x += colWidths.donGia;
        
        drawCell(this.formatCurrency(totalAmount), x, y, colWidths.thanhTien, totalRowHeight, {
          align: 'right',
          valign: 'middle',
          fontSize: 9,
          bold: true
        });
        
        y += totalRowHeight + 15;
  
        // ===== FOOTER =====
        doc.fontSize(11).font(this.getFont());
        
        doc.text(`- Tổng số tiền (viết bằng chữ): ${this.numberToVietnameseWords(totalAmount)}`, startX, y);
        y += 15;
        
        doc.text('- Số chứng từ gốc kèm theo:', startX, y);
        y += 35;
  
        // ===== CHỮ KÝ =====
        this.ensureSpace(doc, 100);

        const signY = y;
        const signSpacing = 128;
        const signWidth = 120;

        // Dòng "Ngày... tháng... năm..." ở trên cùng bên phải, in thường
        doc.fontSize(10).font(this.getFont()); // Font thường
        const lastSignX = startX + signSpacing * 3;
        doc.text('Ngày... tháng... năm...', lastSignX, signY, { width: signWidth, align: 'center' });

        // Cách xuống 20px cho các chức danh
        const titleY = signY + 20;

        // Người lập phiếu
        doc.fontSize(10).font(this.getFont('bold'));
        doc.text('Người lập phiếu', startX, titleY, { width: signWidth, align: 'center' });
        doc.fontSize(9).font(this.getFont());
        doc.text('(Ký, họ tên)', startX, titleY + 15, { width: signWidth, align: 'center' });
        if (receipt.creator?.full_name) {
          doc.text(receipt.creator.full_name, startX, titleY + 60, { width: signWidth, align: 'center' });
        }

        // Người giao hàng (trong trường hợp CUSTOMER_RETURN, có thể để trống hoặc ghi "Nhập nội bộ")
        doc.fontSize(10).font(this.getFont('bold'));
        doc.text('Người giao hàng', startX + signSpacing, titleY, { width: signWidth, align: 'center' });
        doc.fontSize(9).font(this.getFont());
        doc.text('(Ký, họ tên)', startX + signSpacing, titleY + 15, { width: signWidth, align: 'center' });
        doc.text('Nhập nội bộ', startX + signSpacing, titleY + 60, { width: signWidth, align: 'center' });

        // Thủ kho
        doc.fontSize(10).font(this.getFont('bold'));
        doc.text('Thủ kho', startX + signSpacing * 2, titleY, { width: signWidth, align: 'center' });
        doc.fontSize(9).font(this.getFont());
        doc.text('(Ký, họ tên)', startX + signSpacing * 2, titleY + 15, { width: signWidth, align: 'center' });

        // Kế toán trưởng
        doc.fontSize(10).font(this.getFont('bold'));
        doc.text('Kế toán trưởng', lastSignX, titleY, { width: signWidth, align: 'center' });
        doc.fontSize(8).font(this.getFont());
        doc.text('(Hoặc bộ phận có nhu', lastSignX, titleY + 15, { width: signWidth, align: 'center' });
        doc.text('cầu nhập)', lastSignX, titleY + 25, { width: signWidth, align: 'center' });
        doc.fontSize(9).font(this.getFont());
        doc.text('(Ký, họ tên)', lastSignX, titleY + 35, { width: signWidth, align: 'center' });

        doc.end();
      } catch (error) {
        reject(error);
      }
    });
  }

  /**
   * TẠO PHIẾU XUẤT KHO - THEO THÔNG TƯ 71/2024/TT-BTC
   * Mẫu số: 02-VT
   */
  async generateWarehouseIssue(issue: any): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      try {
        const doc = new PDFDocument({
          size: 'A4',
          margins: { top: 30, bottom: 30, left: 40, right: 40 },
        });
  
        this.registerFonts(doc);
  
        const chunks: Buffer[] = [];
        doc.on('data', (chunk) => chunks.push(chunk));
        doc.on('end', () => resolve(Buffer.concat(chunks)));
        doc.on('error', reject);
  
        // ===== HELPER FUNCTIONS =====
        
        // Tính chiều cao cần thiết cho text
        const calculateTextHeight = (text: string, width: number, fontSize: number): number => {
          doc.fontSize(fontSize);
          const height = doc.heightOfString(text, { width: width - 6 });
          return height + 12; // padding top + bottom
        };
  
        // Vẽ cell với text tự động wrap
        const drawCell = (
          text: string, 
          x: number, 
          y: number, 
          width: number, 
          height: number, 
          options: { 
            align?: 'left' | 'center' | 'right', 
            valign?: 'top' | 'middle' | 'bottom',
            fontSize?: number,
            bold?: boolean,
            padding?: number
          } = {}
        ) => {
          const {
            align = 'left',
            valign = 'middle',
            fontSize = 10,
            bold = false,
            padding = 3
          } = options;
  
          // Vẽ border
          doc.rect(x, y, width, height).stroke();
  
          // Set font
          doc.fontSize(fontSize).font(this.getFont(bold ? 'bold' : undefined));
  
          // Tính vị trí Y dựa trên valign
          const textHeight = doc.heightOfString(text, { 
            width: width - (padding * 2),
            align: align
          });
          
          let textY = y + padding;
          if (valign === 'middle') {
            textY = y + (height - textHeight) / 2;
          } else if (valign === 'bottom') {
            textY = y + height - textHeight - padding;
          }
  
          // Vẽ text
          doc.text(text, x + padding, textY, {
            width: width - (padding * 2),
            align: align,
            lineGap: 0
          });
        };
  
        // ===== HEADER =====
        let y = 40;
        
        // Dòng 1: Đơn vị và Mẫu số
        doc.fontSize(11).font(this.getFont());
        doc.text(`Đơn vị: ${issue.unit_name || '………………'}`, 40, y);
      
        
        y += 15;
        doc.text(`Bộ phận: ${issue.department || '……………..'}`, 40, y);
        
        y += 35;
  
        // ===== TIÊU ĐỀ =====
        doc.fontSize(16).font(this.getFont('bold'));
        doc.text('PHIẾU XUẤT KHO', 0, y, { align: 'center', width: 555 });
        y += 25;
  
        // Ngày tháng năm
        doc.fontSize(11).font(this.getFont());
        const issueDate = issue.issue_date ? new Date(issue.issue_date) : new Date();
        doc.text(
          `Ngày ${issueDate.getDate()} tháng ${issueDate.getMonth() + 1} năm ${issueDate.getFullYear()}`,
          0, y, { align: 'center', width: 555 }
        );
        y += 18;
        
        // Số phiếu
        doc.text(`Số: ${issue.issue_number || '………………………'}`, 0, y, { align: 'center', width: 555 });
        y += 25;
  
        // ===== THÔNG TIN KẾ TOÁN =====
        doc.fontSize(11).font(this.getFont());
        doc.text(`Nợ: ${issue.debit_account || '…………………'}`, 40, y);
        doc.text(`Có: ${issue.credit_account || '…………………..'}`, 320, y);
        y += 20;
  
        // ===== THÔNG TIN XUẤT HÀNG =====
        const receiverName = issue.recipient || '';
        const receiverAddress = issue.destination || '';
        doc.text(`- Họ và tên người nhận hàng: ${receiverName}    Địa chỉ (bộ phận) ${receiverAddress}`, 40, y);
        y += 15;
        
        const issueReason = issue.notes || '………………………………………………………...';
        doc.text(`- Lý do xuất kho: ${issueReason}`, 40, y);
        y += 15;
        
        const warehouse = issue.warehouse?.warehouse_name || 'LapTopWorld';
        const location = issue.location || '99 Hai Bà Trưng, Hà Nội';
        doc.text(`- Xuất tại kho: ${warehouse}    Địa điểm ${location}`, 40, y);
        y += 25;
  
        // ===== BẢNG CHI TIẾT =====
        const tableTop = y;
        
        // Độ rộng cột vừa với trang A4
        const colWidths = {
          stt: 30,
          ten: 180,
          maso: 60,
          dvt: 40,
          slYeuCau: 40,
          slThucXuat: 40,
          donGia: 60,
          thanhTien: 65,
        };
        
        const startX = 40;
  
        // ===== HEADER BẢNG =====
        const headerMainHeight = 20;
        const headerSubHeight = 30;
        const totalHeaderHeight = headerMainHeight + headerSubHeight;
        
        let x = startX;
        
        doc.fontSize(9).font(this.getFont('bold'));
        
        // STT
        drawCell('STT', x, tableTop, colWidths.stt, totalHeaderHeight, {
          align: 'center',
          valign: 'middle',
          fontSize: 9,
          bold: true
        });
        x += colWidths.stt;
        
        // Tên sản phẩm
        drawCell('Tên, nhãn hiệu, quy cách, phẩm chất vật tư, dụng cụ, sản phẩm, hàng hoá', 
          x, tableTop, colWidths.ten, totalHeaderHeight, {
          align: 'center',
          valign: 'middle',
          fontSize: 8,
          bold: true
        });
        x += colWidths.ten;
        
        // Mã số
        drawCell('Mã số', x, tableTop, colWidths.maso, totalHeaderHeight, {
          align: 'center',
          valign: 'middle',
          fontSize: 9,
          bold: true
        });
        x += colWidths.maso;
        
        // Đơn vị tính
        drawCell('Đơn vị\ntính', x, tableTop, colWidths.dvt, totalHeaderHeight, {
          align: 'center',
          valign: 'middle',
          fontSize: 8.5,
          bold: true
        });
        x += colWidths.dvt;
        
        // Cột "Số lượng" - có 2 cột con
        const slX = x;
        const slWidth = colWidths.slYeuCau + colWidths.slThucXuat;
        
        // Border ngoài
        doc.rect(slX, tableTop, slWidth, totalHeaderHeight).stroke();
        
        // Text "Số lượng"
        doc.fontSize(9).font(this.getFont('bold'));
        doc.text('Số lượng', slX, tableTop + 5, { 
          width: slWidth, 
          align: 'center',
          lineBreak: false
        });
        
        // Đường kẻ ngang
        doc.moveTo(slX, tableTop + headerMainHeight)
           .lineTo(slX + slWidth, tableTop + headerMainHeight)
           .stroke();
        
        // Đường kẻ dọc
        doc.moveTo(slX + colWidths.slYeuCau, tableTop + headerMainHeight)
           .lineTo(slX + colWidths.slYeuCau, tableTop + totalHeaderHeight)
           .stroke();
        
        // Sub-columns
        doc.fontSize(7.5).font(this.getFont());
        const subY = tableTop + headerMainHeight;
        
        const subTextY = subY + (headerSubHeight - doc.heightOfString('Yêu\ncầu', { width: colWidths.slYeuCau - 4 })) / 2;
        doc.text('Yêu\ncầu', slX + 2, subTextY, { 
          width: colWidths.slYeuCau - 4, 
          align: 'center',
          lineGap: 0
        });
        
        const subTextY2 = subY + (headerSubHeight - doc.heightOfString('Thực\nxuất', { width: colWidths.slThucXuat - 4 })) / 2;
        doc.text('Thực\nxuất', slX + colWidths.slYeuCau + 2, subTextY2, { 
          width: colWidths.slThucXuat - 4, 
          align: 'center',
          lineGap: 0
        });
        
        x = slX + slWidth;
        
        // Đơn giá
        drawCell('Đơn giá', x, tableTop, colWidths.donGia, totalHeaderHeight, {
          align: 'center',
          valign: 'middle',
          fontSize: 9,
          bold: true
        });
        x += colWidths.donGia;
        
        // Thành tiền
        drawCell('Thành\ntiền', x, tableTop, colWidths.thanhTien, totalHeaderHeight, {
          align: 'center',
          valign: 'middle',
          fontSize: 9,
          bold: true
        });
  
        // ===== DATA ROWS =====
        y = tableTop + totalHeaderHeight;
        doc.fontSize(10).font(this.getFont());
        
        // Nhóm items theo product_id
        const groupedItems = (issue.items || []).reduce((acc: any, item: any) => {
          const productId = item.product_id;
          if (!acc[productId]) {
            acc[productId] = {
              product: item.product,
              items: [],
              quantity: 0,
              totalAmount: 0,
            };
          }
          acc[productId].items.push(item);
          acc[productId].quantity += 1;
          const unitPrice = typeof item.unit_price === 'string' 
            ? parseFloat(item.unit_price) 
            : (item.unit_price || 0);
          acc[productId].totalAmount += (isNaN(unitPrice) ? 0 : unitPrice);
          return acc;
        }, {});
  
        const productGroups = Object.values(groupedItems);
        let rowIndex = 1;
        let totalAmount = 0;
  
        productGroups.forEach((group: any) => {
          const productName = group.product?.product_name || '';
          const productSku = group.product?.sku || '';
          const quantity = group.quantity;
          const totalGroupAmount = group.totalAmount;
          const avgUnitPrice = quantity > 0 ? totalGroupAmount / quantity : 0;
          totalAmount += totalGroupAmount;
  
          // Tính chiều cao cần thiết cho row này
          const minRowHeight = 18;
          const productNameHeight = calculateTextHeight(productName, colWidths.ten, 9);
          const productSkuHeight = calculateTextHeight(productSku, colWidths.maso, 9);
          
          const dataRowHeight = Math.max(minRowHeight, productNameHeight, productSkuHeight);
          
          this.ensureSpace(doc, dataRowHeight + 10);
  
          x = startX;
          
          // STT
          drawCell(rowIndex.toString(), x, y, colWidths.stt, dataRowHeight, {
            align: 'center',
            valign: 'middle',
            fontSize: 9
          });
          x += colWidths.stt;
          
          // Tên sản phẩm - Tự động wrap
          drawCell(productName, x, y, colWidths.ten, dataRowHeight, {
            align: 'left',
            valign: 'middle',
            fontSize: 9
          });
          x += colWidths.ten;
          
          // Mã số
          drawCell(productSku, x, y, colWidths.maso, dataRowHeight, {
            align: 'center',
            valign: 'middle',
            fontSize: 9
          });
          x += colWidths.maso;
          
          // Đơn vị tính
          drawCell('Cái', x, y, colWidths.dvt, dataRowHeight, {
            align: 'center',
            valign: 'middle',
            fontSize: 9
          });
          x += colWidths.dvt;
          
          // Số lượng yêu cầu
          drawCell(quantity.toString(), x, y, colWidths.slYeuCau, dataRowHeight, {
            align: 'center',
            valign: 'middle',
            fontSize: 9
          });
          x += colWidths.slYeuCau;
          
          // Số lượng thực xuất
          drawCell(quantity.toString(), x, y, colWidths.slThucXuat, dataRowHeight, {
            align: 'center',
            valign: 'middle',
            fontSize: 9
          });
          x += colWidths.slThucXuat;
          
          // Đơn giá
          drawCell(this.formatCurrency(avgUnitPrice), x, y, colWidths.donGia, dataRowHeight, {
            align: 'right',
            valign: 'middle',
            fontSize: 9
          });
          x += colWidths.donGia;
          
          // Thành tiền
          drawCell(this.formatCurrency(totalGroupAmount), x, y, colWidths.thanhTien, dataRowHeight, {
            align: 'right',
            valign: 'middle',
            fontSize: 9
          });
  
          y += dataRowHeight;
          rowIndex++;
        });
  
        // ===== DÒNG CỘNG =====
        const totalRowHeight = 18;
        
        x = startX;
        
        drawCell('', x, y, colWidths.stt, totalRowHeight, {
          align: 'center',
          valign: 'middle',
          fontSize: 9,
          bold: true
        });
        x += colWidths.stt;
        
        drawCell('Cộng', x, y, colWidths.ten, totalRowHeight, {
          align: 'left',
          valign: 'middle',
          fontSize: 10,
          bold: true
        });
        x += colWidths.ten;
        
        drawCell('x', x, y, colWidths.maso, totalRowHeight, {
          align: 'center',
          valign: 'middle',
          fontSize: 9,
          bold: true
        });
        x += colWidths.maso;
        
        drawCell('x', x, y, colWidths.dvt, totalRowHeight, {
          align: 'center',
          valign: 'middle',
          fontSize: 9,
          bold: true
        });
        x += colWidths.dvt;
        
        drawCell('x', x, y, colWidths.slYeuCau, totalRowHeight, {
          align: 'center',
          valign: 'middle',
          fontSize: 9,
          bold: true
        });
        x += colWidths.slYeuCau;
        
        drawCell('x', x, y, colWidths.slThucXuat, totalRowHeight, {
          align: 'center',
          valign: 'middle',
          fontSize: 9,
          bold: true
        });
        x += colWidths.slThucXuat;
        
        drawCell('x', x, y, colWidths.donGia, totalRowHeight, {
          align: 'center',
          valign: 'middle',
          fontSize: 9,
          bold: true
        });
        x += colWidths.donGia;
        
        drawCell(this.formatCurrency(totalAmount), x, y, colWidths.thanhTien, totalRowHeight, {
          align: 'right',
          valign: 'middle',
          fontSize: 9,
          bold: true
        });
        
        y += totalRowHeight + 15;
  
        // ===== FOOTER =====
        doc.fontSize(11).font(this.getFont());
        
        doc.text(`- Tổng số tiền (viết bằng chữ): ${this.numberToVietnameseWords(totalAmount)}`, startX, y);
        y += 15;
        
        doc.text('- Số chứng từ gốc kèm theo: ………………………………………………...', startX, y);
        y += 35;
  
        // ===== CHỮ KÝ =====
        this.ensureSpace(doc, 100);
        
        const signY = y;
        const signWidth = 120;
        
        // Dòng "Ngày... tháng... năm..." ở trên cùng, căn giữa, in thường
        doc.fontSize(10).font(this.getFont());
        doc.text('Ngày …. tháng …. năm…', 0, signY, { align: 'center', width: 555 });
        
        // Cách xuống 20px cho các chức danh
        const titleY = signY + 20;
        const signSpacing = 128;
        
        // NGƯỜI LẬP PHIẾU
        doc.fontSize(10).font(this.getFont('bold'));
        doc.text('NGƯỜI LẬP PHIẾU', startX, titleY, { width: signWidth, align: 'center' });
        doc.fontSize(9).font(this.getFont());
        doc.text('(Ký, họ tên)', startX, titleY + 15, { width: signWidth, align: 'center' });
        if (issue.creator?.full_name) {
          doc.text(issue.creator.full_name, startX, titleY + 60, { width: signWidth, align: 'center' });
        }
        
        // NGƯỜI NHẬN HÀNG
        doc.fontSize(10).font(this.getFont('bold'));
        doc.text('NGƯỜI NHẬN HÀNG', startX + signSpacing, titleY, { width: signWidth, align: 'center' });
        doc.fontSize(9).font(this.getFont());
        doc.text('(Ký, họ tên)', startX + signSpacing, titleY + 15, { width: signWidth, align: 'center' });
        if (receiverName) {
          doc.text(receiverName, startX + signSpacing, titleY + 60, { width: signWidth, align: 'center' });
        }
        
        // THỦ KHO
        doc.fontSize(10).font(this.getFont('bold'));
        doc.text('THỦ KHO', startX + signSpacing * 2, titleY, { width: signWidth, align: 'center' });
        doc.fontSize(9).font(this.getFont());
        doc.text('(Ký, họ tên)', startX + signSpacing * 2, titleY + 15, { width: signWidth, align: 'center' });
        
        // KẾ TOÁN TRƯỞNG
        const lastSignX = startX + signSpacing * 3;
        doc.fontSize(10).font(this.getFont('bold'));
        doc.text('KẾ TOÁN TRƯỞNG', lastSignX, titleY, { width: signWidth, align: 'center' });
        doc.fontSize(8).font(this.getFont());
        doc.text('(Hoặc bộ phận có', lastSignX, titleY + 15, { width: signWidth, align: 'center' });
        doc.text('nhu cầu nhập)', lastSignX, titleY + 25, { width: signWidth, align: 'center' });
        doc.fontSize(9).font(this.getFont());
        doc.text('(Ký, họ tên)', lastSignX, titleY + 35, { width: signWidth, align: 'center' });
        
        doc.end();
      } catch (error) {
        reject(error);
      }
    });
  }
 /**
 * TẠO HÓA ĐƠN GIÁ TRỊ GIA TĂNG (VAT INVOICE)
 * Theo Nghị định 123/2020/NĐ-CP và Thông tư 78/2021/TT-BTC
 */
async generateVATInvoice(invoice: any): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({
        size: 'A4',
        margins: { top: 30, bottom: 30, left: 40, right: 40 },
      });

      this.registerFonts(doc);

      const chunks: Buffer[] = [];
      doc.on('data', (chunk) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      // ===== HELPER FUNCTIONS =====
      const calculateTextHeight = (text: string, width: number, fontSize: number): number => {
        doc.fontSize(fontSize);
        const height = doc.heightOfString(text, { width: width - 6 });
        return height + 12;
      };

      const drawCell = (
        text: string, 
        x: number, 
        y: number, 
        width: number, 
        height: number, 
        options: { 
          align?: 'left' | 'center' | 'right', 
          valign?: 'top' | 'middle' | 'bottom',
          fontSize?: number,
          bold?: boolean,
          padding?: number
        } = {}
      ) => {
        const {
          align = 'left',
          valign = 'middle',
          fontSize = 10,
          bold = false,
          padding = 3
        } = options;

        doc.rect(x, y, width, height).stroke();
        doc.fontSize(fontSize).font(this.getFont(bold ? 'bold' : undefined));

        const textHeight = doc.heightOfString(text, { 
          width: width - (padding * 2),
          align: align
        });
        
        let textY = y + padding;
        if (valign === 'middle') {
          textY = y + (height - textHeight) / 2;
        } else if (valign === 'bottom') {
          textY = y + height - textHeight - padding;
        }

        doc.text(text, x + padding, textY, {
          width: width - (padding * 2),
          align: align,
          lineGap: 0
        });
      };

      // ===== HEADER =====
      let y = 40;
      
      doc.fontSize(12).font(this.getFont('bold'));
      doc.text(invoice.seller_name || 'TÊN ĐƠN VỊ BÁN HÀNG', 40, y);
      y += 15;
      
      doc.fontSize(10).font(this.getFont());
      doc.text(`Địa chỉ: ${invoice.seller_address || '...'}`, 40, y);
      y += 12;
      doc.text(`Điện thoại: ${invoice.seller_phone || '...'}    Fax: ${invoice.seller_fax || '...'}`, 40, y);
      y += 12;
      doc.text(`Mã số thuế: ${invoice.seller_tax_code || '...'}`, 40, y);
      y += 12;
      doc.text(`Số tài khoản: ${invoice.seller_bank_account || '...'}`, 40, y);
      y += 12;
      doc.text(`Ngân hàng: ${invoice.seller_bank_name || '...'}`, 40, y);
      y += 25;

      // ===== TIÊU ĐỀ =====
      doc.fontSize(18).font(this.getFont('bold'));
      doc.text('HÓA ĐƠN GIÁ TRỊ GIA TĂNG', 0, y, { align: 'center', width: 555 });
      y += 18;
      
      doc.fontSize(11).font(this.getFont());
      doc.text('(VAT INVOICE)', 0, y, { align: 'center', width: 555 });
      y += 20;

      const invoiceDate = invoice.invoice_date ? new Date(invoice.invoice_date) : new Date();
      doc.fontSize(10);
      doc.text(`Ngày (Date): ${invoiceDate.getDate()} tháng (month) ${invoiceDate.getMonth() + 1} năm (year) ${invoiceDate.getFullYear()}`, 0, y, { align: 'center', width: 555 });
      y += 15;
      
      doc.text(`Số (No.): ${invoice.invoice_number || '...'}`, 40, y);
      doc.text(`Ký hiệu (Serial): ${invoice.invoice_serial || '...'}`, 320, y);
      y += 25;

      // ===== THÔNG TIN NGƯỜI MUA =====
      doc.fontSize(11).font(this.getFont());
      doc.text(`Họ tên người mua hàng (Customer): ${invoice.customer_name || '...'}`, 40, y);
      y += 15;
      doc.text(`Tên đơn vị (Company name): ${invoice.customer_company || '...'}`, 40, y);
      y += 15;
      doc.text(`Địa chỉ (Address): ${invoice.customer_address || '...'}`, 40, y);
      y += 15;
      doc.text(`Hình thức thanh toán (Payment method): ${invoice.payment_method || 'Tiền mặt'}`, 40, y);
      y += 15;
      doc.text(`Mã số thuế (Tax code): ${invoice.customer_tax_code || '...'}`, 40, y);
      y += 25;

      // ===== BẢNG CHI TIẾT =====
      const tableTop = y;
      
      // Tổng độ rộng = 515pt
      const colWidths = {
        stt: 25,           // STT
        ten: 150,          // Tên hàng hóa
        dvt: 35,           // ĐVT
        soLuong: 40,       // Số lượng
        donGia: 60,        // Đơn giá
        thanhTien: 65,     // Thành tiền
        thue: 35,          // Thuế suất
        tienThue: 50,      // Tiền thuế
        tongCong: 55,      // Tổng cộng
      };
      
      const startX = 40;

      // ===== HEADER BẢNG =====
      const headerHeight = 35;
      let x = startX;
      
      doc.fontSize(8).font(this.getFont('bold'));
      
      drawCell('STT\n(No.)', x, tableTop, colWidths.stt, headerHeight, {
        align: 'center',
        valign: 'middle',
        fontSize: 8,
        bold: true
      });
      x += colWidths.stt;
      
      drawCell('Tên hàng hóa,\ndịch vụ\n(Description)', x, tableTop, colWidths.ten, headerHeight, {
        align: 'center',
        valign: 'middle',
        fontSize: 7.5,
        bold: true
      });
      x += colWidths.ten;
      
      drawCell('Đơn\nvị tính\n(Unit)', x, tableTop, colWidths.dvt, headerHeight, {
        align: 'center',
        valign: 'middle',
        fontSize: 7.5,
        bold: true
      });
      x += colWidths.dvt;
      
      drawCell('Số\nlượng\n(Qty)', x, tableTop, colWidths.soLuong, headerHeight, {
        align: 'center',
        valign: 'middle',
        fontSize: 7.5,
        bold: true
      });
      x += colWidths.soLuong;
      
      drawCell('Đơn giá\n(Unit price)', x, tableTop, colWidths.donGia, headerHeight, {
        align: 'center',
        valign: 'middle',
        fontSize: 7.5,
        bold: true
      });
      x += colWidths.donGia;
      
      drawCell('Thành tiền\n(Amount)', x, tableTop, colWidths.thanhTien, headerHeight, {
        align: 'center',
        valign: 'middle',
        fontSize: 7.5,
        bold: true
      });
      x += colWidths.thanhTien;
      
      drawCell('Thuế\nsuất\n(%)', x, tableTop, colWidths.thue, headerHeight, {
        align: 'center',
        valign: 'middle',
        fontSize: 7.5,
        bold: true
      });
      x += colWidths.thue;
      
      drawCell('Tiền thuế\nGTGT\n(VAT)', x, tableTop, colWidths.tienThue, headerHeight, {
        align: 'center',
        valign: 'middle',
        fontSize: 7.5,
        bold: true
      });
      x += colWidths.tienThue;
      
      drawCell('Tổng cộng\n(Total)', x, tableTop, colWidths.tongCong, headerHeight, {
        align: 'center',
        valign: 'middle',
        fontSize: 7.5,
        bold: true
      });

      // ===== DATA ROWS =====
      y = tableTop + headerHeight;
      doc.fontSize(9).font(this.getFont());
      
      let totalAmount = 0;
      let totalVAT = 0;
      let rowIndex = 1;

      (invoice.items || []).forEach((item: any) => {
        const productName = item.product_name || '';
        const quantity = item.quantity || 0;
        const unitPriceNum = typeof item.unit_price === 'string' 
          ? parseFloat(item.unit_price) 
          : (item.unit_price || 0);
        const unitPrice = isNaN(unitPriceNum) ? 0 : unitPriceNum;
        const amount = quantity * unitPrice;
        const vatRate = item.vat_rate || 10;
        const vatAmount = (amount * vatRate) / 100;
        const totalItemAmount = amount + vatAmount;
        
        totalAmount += amount;
        totalVAT += vatAmount;

        const minRowHeight = 18;
        const productNameHeight = calculateTextHeight(productName, colWidths.ten, 9);
        const dataRowHeight = Math.max(minRowHeight, productNameHeight);
        
        this.ensureSpace(doc, dataRowHeight + 10);

        x = startX;
        
        drawCell(rowIndex.toString(), x, y, colWidths.stt, dataRowHeight, {
          align: 'center',
          valign: 'middle',
          fontSize: 9
        });
        x += colWidths.stt;
        
        drawCell(productName, x, y, colWidths.ten, dataRowHeight, {
          align: 'left',
          valign: 'middle',
          fontSize: 9
        });
        x += colWidths.ten;
        
        drawCell(item.unit || 'Cái', x, y, colWidths.dvt, dataRowHeight, {
          align: 'center',
          valign: 'middle',
          fontSize: 9
        });
        x += colWidths.dvt;
        
        drawCell(quantity.toString(), x, y, colWidths.soLuong, dataRowHeight, {
          align: 'center',
          valign: 'middle',
          fontSize: 9
        });
        x += colWidths.soLuong;
        
        drawCell(this.formatCurrency(unitPrice), x, y, colWidths.donGia, dataRowHeight, {
          align: 'right',
          valign: 'middle',
          fontSize: 9
        });
        x += colWidths.donGia;
        
        drawCell(this.formatCurrency(amount), x, y, colWidths.thanhTien, dataRowHeight, {
          align: 'right',
          valign: 'middle',
          fontSize: 9
        });
        x += colWidths.thanhTien;
        
        drawCell(`${vatRate}%`, x, y, colWidths.thue, dataRowHeight, {
          align: 'center',
          valign: 'middle',
          fontSize: 9
        });
        x += colWidths.thue;
        
        drawCell(this.formatCurrency(vatAmount), x, y, colWidths.tienThue, dataRowHeight, {
          align: 'right',
          valign: 'middle',
          fontSize: 9
        });
        x += colWidths.tienThue;
        
        drawCell(this.formatCurrency(totalItemAmount), x, y, colWidths.tongCong, dataRowHeight, {
          align: 'right',
          valign: 'middle',
          fontSize: 9
        });

        y += dataRowHeight;
        rowIndex++;
      });

      // ===== TỔNG CỘNG =====
      const totalRowHeight = 18;
      doc.fontSize(9).font(this.getFont('bold'));
      
      x = startX;
      drawCell('', x, y, colWidths.stt, totalRowHeight, {
        align: 'center',
        valign: 'middle',
        fontSize: 9,
        bold: true
      });
      x += colWidths.stt;
      
      drawCell('Cộng tiền hàng (Total)', x, y, colWidths.ten + colWidths.dvt + colWidths.soLuong + colWidths.donGia, totalRowHeight, {
        align: 'left',
        valign: 'middle',
        fontSize: 9,
        bold: true
      });
      x += colWidths.ten + colWidths.dvt + colWidths.soLuong + colWidths.donGia;
      
      drawCell(this.formatCurrency(totalAmount), x, y, colWidths.thanhTien, totalRowHeight, {
        align: 'right',
        valign: 'middle',
        fontSize: 9,
        bold: true
      });
      x += colWidths.thanhTien;
      
      drawCell('', x, y, colWidths.thue, totalRowHeight, {
        align: 'center',
        valign: 'middle',
        fontSize: 9,
        bold: true
      });
      x += colWidths.thue;
      
      drawCell('', x, y, colWidths.tienThue, totalRowHeight, {
        align: 'center',
        valign: 'middle',
        fontSize: 9,
        bold: true
      });
      x += colWidths.tienThue;
      
      drawCell('', x, y, colWidths.tongCong, totalRowHeight, {
        align: 'center',
        valign: 'middle',
        fontSize: 9,
        bold: true
      });
      y += totalRowHeight;

      // Tiền thuế GTGT
      x = startX;
      drawCell('', x, y, colWidths.stt, totalRowHeight, {
        align: 'center',
        valign: 'middle',
        fontSize: 9,
        bold: true
      });
      x += colWidths.stt;
      
      drawCell('Tiền thuế GTGT (VAT)', x, y, colWidths.ten + colWidths.dvt + colWidths.soLuong + colWidths.donGia + colWidths.thanhTien + colWidths.thue, totalRowHeight, {
        align: 'left',
        valign: 'middle',
        fontSize: 9,
        bold: true
      });
      x += colWidths.ten + colWidths.dvt + colWidths.soLuong + colWidths.donGia + colWidths.thanhTien + colWidths.thue;
      
      drawCell(this.formatCurrency(totalVAT), x, y, colWidths.tienThue, totalRowHeight, {
        align: 'right',
        valign: 'middle',
        fontSize: 9,
        bold: true
      });
      x += colWidths.tienThue;
      
      drawCell('', x, y, colWidths.tongCong, totalRowHeight, {
        align: 'center',
        valign: 'middle',
        fontSize: 9,
        bold: true
      });
      y += totalRowHeight;

      // Tổng thanh toán
      x = startX;
      drawCell('', x, y, colWidths.stt, totalRowHeight, {
        align: 'center',
        valign: 'middle',
        fontSize: 9,
        bold: true
      });
      x += colWidths.stt;
      
      const grandTotal = totalAmount + totalVAT;
      drawCell('Tổng cộng tiền thanh toán (Grand total)', x, y, colWidths.ten + colWidths.dvt + colWidths.soLuong + colWidths.donGia + colWidths.thanhTien + colWidths.thue + colWidths.tienThue, totalRowHeight, {
        align: 'left',
        valign: 'middle',
        fontSize: 9,
        bold: true
      });
      x += colWidths.ten + colWidths.dvt + colWidths.soLuong + colWidths.donGia + colWidths.thanhTien + colWidths.thue + colWidths.tienThue;
      
      drawCell(this.formatCurrency(grandTotal), x, y, colWidths.tongCong, totalRowHeight, {
        align: 'right',
        valign: 'middle',
        fontSize: 9,
        bold: true
      });
      y += totalRowHeight + 15;

      // ===== SỐ TIỀN BẰNG CHỮ =====
      doc.fontSize(11).font(this.getFont());
      doc.text(`Số tiền viết bằng chữ (Total amount in words): ${this.numberToVietnameseWords(grandTotal)}`, startX, y);
      y += 30;

      // ===== CHỮ KÝ =====
      this.ensureSpace(doc, 100);
      
      const signY = y;
      const signWidth = 150;
      
      doc.fontSize(10).font(this.getFont('bold'));
      doc.text('Người mua hàng', startX, signY, { width: signWidth, align: 'center' });
      doc.fontSize(9).font(this.getFont());
      doc.text('(Buyer)', startX, signY + 12, { width: signWidth, align: 'center' });
      doc.text('(Ký, ghi rõ họ tên)', startX, signY + 24, { width: signWidth, align: 'center' });
      
      doc.fontSize(10).font(this.getFont('bold'));
      doc.text('Người bán hàng', startX + 185, signY, { width: signWidth, align: 'center' });
      doc.fontSize(9).font(this.getFont());
      doc.text('(Seller)', startX + 185, signY + 12, { width: signWidth, align: 'center' });
      doc.text('(Ký, đóng dấu, ghi rõ họ tên)', startX + 185, signY + 24, { width: signWidth, align: 'center' });
      
      doc.fontSize(10).font(this.getFont('bold'));
      doc.text('Thủ trưởng đơn vị', startX + 370, signY, { width: 145, align: 'center' });
      doc.fontSize(9).font(this.getFont());
      doc.text('(Director)', startX + 370, signY + 12, { width: 145, align: 'center' });
      doc.text('(Ký, đóng dấu, ghi rõ họ tên)', startX + 370, signY + 24, { width: 145, align: 'center' });

      doc.end();
    } catch (error) {
      reject(error);
    }
  });
}

/**
 * TẠO HÓA ĐƠN BÁN LẺ (RETAIL INVOICE)
 */
async generateRetailInvoice(invoice: any): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({
        size: 'A4',
        margins: { top: 30, bottom: 30, left: 40, right: 40 },
      });

      this.registerFonts(doc);

      const chunks: Buffer[] = [];
      doc.on('data', (chunk) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      // ===== HELPER FUNCTIONS =====
      const calculateTextHeight = (text: string, width: number, fontSize: number): number => {
        doc.fontSize(fontSize);
        const height = doc.heightOfString(text, { width: width - 6 });
        return height + 12;
      };

      const drawCell = (
        text: string, 
        x: number, 
        y: number, 
        width: number, 
        height: number, 
        options: { 
          align?: 'left' | 'center' | 'right', 
          valign?: 'top' | 'middle' | 'bottom',
          fontSize?: number,
          bold?: boolean,
          padding?: number
        } = {}
      ) => {
        const {
          align = 'left',
          valign = 'middle',
          fontSize = 10,
          bold = false,
          padding = 3
        } = options;

        doc.rect(x, y, width, height).stroke();
        doc.fontSize(fontSize).font(this.getFont(bold ? 'bold' : undefined));

        const textHeight = doc.heightOfString(text, { 
          width: width - (padding * 2),
          align: align
        });
        
        let textY = y + padding;
        if (valign === 'middle') {
          textY = y + (height - textHeight) / 2;
        } else if (valign === 'bottom') {
          textY = y + height - textHeight - padding;
        }

        doc.text(text, x + padding, textY, {
          width: width - (padding * 2),
          align: align,
          lineGap: 0
        });
      };

      // ===== HEADER =====
      let y = 40;
      
      doc.fontSize(14).font(this.getFont('bold'));
      doc.text( 'LapTopWorld', 40, y);
      y += 18;
      
      doc.fontSize(10).font(this.getFont());
      doc.text(`Địa chỉ: ${invoice.shop_address || '99 Hai Bà Trưng, Hà Nội'}`, 40, y);
      y += 12;
      doc.text(`Điện thoại: ${invoice.shop_phone || '0912345678'}`, 40, y);
      y += 12;
      doc.text(`MST: ${invoice.shop_tax_code || '01234567890'}`, 40, y);
      y += 25;

      // ===== TIÊU ĐỀ =====
      doc.fontSize(16).font(this.getFont('bold'));
      doc.text('HÓA ĐƠN BÁN LẺ', 0, y, { align: 'center', width: 555 });
      y += 20;

      doc.fontSize(11).font(this.getFont());
      const invoiceDate = invoice.invoice_date ? new Date(invoice.invoice_date) : new Date();
      doc.text(`Số: ${invoice.invoice_number || '...'}`, 0, y, { align: 'center', width: 555 });
      y += 12;
      doc.text(`Ngày ${invoiceDate.getDate()} tháng ${invoiceDate.getMonth() + 1} năm ${invoiceDate.getFullYear()}`, 0, y, { align: 'center', width: 555 });
      y += 25;

      // ===== THÔNG TIN KHÁCH HÀNG =====
      doc.fontSize(11).font(this.getFont());
      doc.text(`Khách hàng: ${invoice.customer_name || '...'}`, 40, y);
      y += 15;
      doc.text(`Địa chỉ: ${invoice.customer_address || '...'}`, 40, y);
      y += 15;
      doc.text(`Điện thoại: ${invoice.customer_phone || '...'}`, 40, y);
      y += 25;

      // ===== BẢNG CHI TIẾT =====
      const tableTop = y;
      
      // Tổng độ rộng = 515pt
      const colWidths = {
        stt: 30,
        ten: 210,
        dvt: 45,
        soLuong: 55,
        donGia: 80,
        thanhTien: 95,
      };
      
      const startX = 40;

      // ===== HEADER BẢNG =====
      const headerHeight = 25;
      let x = startX;
      
      doc.fontSize(10).font(this.getFont('bold'));
      
      drawCell('STT', x, tableTop, colWidths.stt, headerHeight, {
        align: 'center',
        valign: 'middle',
        fontSize: 10,
        bold: true
      });
      x += colWidths.stt;
      
      drawCell('Tên hàng hóa, dịch vụ', x, tableTop, colWidths.ten, headerHeight, {
        align: 'center',
        valign: 'middle',
        fontSize: 10,
        bold: true
      });
      x += colWidths.ten;
      
      drawCell('Đơn vị', x, tableTop, colWidths.dvt, headerHeight, {
        align: 'center',
        valign: 'middle',
        fontSize: 10,
        bold: true
      });
      x += colWidths.dvt;
      
      drawCell('Số lượng', x, tableTop, colWidths.soLuong, headerHeight, {
        align: 'center',
        valign: 'middle',
        fontSize: 10,
        bold: true
      });
      x += colWidths.soLuong;
      
      drawCell('Đơn giá', x, tableTop, colWidths.donGia, headerHeight, {
        align: 'center',
        valign: 'middle',
        fontSize: 10,
        bold: true
      });
      x += colWidths.donGia;
      
      drawCell('Thành tiền', x, tableTop, colWidths.thanhTien, headerHeight, {
        align: 'center',
        valign: 'middle',
        fontSize: 10,
        bold: true
      });

      // ===== DATA ROWS =====
      y = tableTop + headerHeight;
      doc.fontSize(10).font(this.getFont());
      
      let totalAmount = 0;
      let rowIndex = 1;

      (invoice.items || []).forEach((item: any) => {
        const productName = item.product.product_name || '';
        const quantity = item.quantity || 0;
        const unitPriceNum = typeof item.unit_price === 'string' 
          ? parseFloat(item.unit_price) 
          : (item.unit_price || 0);
        const unitPrice = isNaN(unitPriceNum) ? 0 : unitPriceNum;
        const amount = quantity * unitPrice;
        totalAmount += amount;

        const minRowHeight = 18;
        const productNameHeight = calculateTextHeight(productName, colWidths.ten, 10);
        const dataRowHeight = Math.max(minRowHeight, productNameHeight);
        
        this.ensureSpace(doc, dataRowHeight + 10);

        x = startX;
        
        drawCell(rowIndex.toString(), x, y, colWidths.stt, dataRowHeight, {
          align: 'center',
          valign: 'middle',
          fontSize: 10
        });
        x += colWidths.stt;
        
        drawCell(productName, x, y, colWidths.ten, dataRowHeight, {
          align: 'left',
          valign: 'middle',
          fontSize: 10
        });
        x += colWidths.ten;
        
        drawCell(item.unit || 'Cái', x, y, colWidths.dvt, dataRowHeight, {
          align: 'center',
          valign: 'middle',
          fontSize: 10
        });
        x += colWidths.dvt;
        
        drawCell(quantity.toString(), x, y, colWidths.soLuong, dataRowHeight, {
          align: 'center',
          valign: 'middle',
          fontSize: 10
        });
        x += colWidths.soLuong;
        
        drawCell(this.formatCurrency(unitPrice), x, y, colWidths.donGia, dataRowHeight, {
          align: 'right',
          valign: 'middle',
          fontSize: 10
        });
        x += colWidths.donGia;
        
        drawCell(this.formatCurrency(amount), x, y, colWidths.thanhTien, dataRowHeight, {
          align: 'right',
          valign: 'middle',
          fontSize: 10
        });

        y += dataRowHeight;
        rowIndex++;
      });

      // ===== TỔNG CỘNG =====
      const totalRowHeight = 20;
      doc.fontSize(11).font(this.getFont('bold'));
      
      x = startX;
      
      drawCell('TỔNG CỘNG', x, y, colWidths.stt + colWidths.ten + colWidths.dvt + colWidths.soLuong + colWidths.donGia, totalRowHeight, {
        align: 'center',
        valign: 'middle',
        fontSize: 11,
        bold: true
      });
      x += colWidths.stt + colWidths.ten + colWidths.dvt + colWidths.soLuong + colWidths.donGia;
      
      drawCell(this.formatCurrency(totalAmount), x, y, colWidths.thanhTien, totalRowHeight, {
        align: 'right',
        valign: 'middle',
        fontSize: 11,
        bold: true
      });
      
      y += totalRowHeight + 15;

      // ===== SỐ TIỀN BẰNG CHỮ =====
      doc.fontSize(11).font(this.getFont());
      doc.text(`Tổng tiền (viết bằng chữ): ${this.numberToVietnameseWords(totalAmount)}`, startX, y);
      y += 20;
      const paymentMethod = invoice.payment_method || 'COD';
      doc.text(`Hình thức thanh toán: ${paymentMethod === PaymentMethod.COD || paymentMethod === PaymentMethod.CASH ? 'Tiền mặt' : 'Chuyển khoản'}`, startX, y);
      y += 30;
      // ===== CHỮ KÝ =====
      this.ensureSpace(doc, 80);
      
      const signY = y;
      const signWidth = 200;
      
      doc.fontSize(10).font(this.getFont('bold'));
      doc.text('Khách hàng', startX + 50, signY, { width: signWidth, align: 'center' });
      doc.fontSize(9).font(this.getFont());
      doc.text('(Ký, ghi rõ họ tên)', startX + 50, signY + 15, { width: signWidth, align: 'center' });
      
      doc.fontSize(10).font(this.getFont('bold'));
      doc.text('Người bán hàng', startX + 280, signY, { width: signWidth, align: 'center' });
      doc.fontSize(9).font(this.getFont());
      doc.text('(Ký, ghi rõ họ tên)', startX + 280, signY + 15, { width: signWidth, align: 'center' });
      if (invoice.seller_name) {
        doc.text(invoice.seller_name, startX + 280, signY + 45, { width: signWidth, align: 'center' });
      }

      y += 80;
      doc.fontSize(9).font(this.getFont());
      doc.text('Cảm ơn quý khách và hẹn gặp lại!', 0, y, { align: 'center', width: 555 });

      doc.end();
    } catch (error) {
      reject(error);
    }
  });
}
}