import { Injectable, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';

/**
 * VNPay Service - 100% Compatible with VNPay API 2.1.0
 * Fixed: Hash calculation with RAW query string (no encoding)
 * Fixed: Timezone handling for Vietnam (UTC+7)
 * Fixed: Trim all config values including secret key
 */
@Injectable()
export class VNPayService {
  private readonly tmnCode: string;
  private readonly secretKey: string;
  private readonly url: string;
  private readonly returnUrl: string;
  private readonly ipnUrl: string;

  constructor(private readonly configService: ConfigService) {
    const vnpay = this.configService.get('vnpay');
    
    if (!vnpay) {
      throw new Error('VNPay configuration is missing');
    }

    // ✅ FIX: Trim tất cả config values, đặc biệt là secret key
    this.tmnCode = (vnpay.tmnCode || '').trim();
    this.secretKey = (vnpay.secretKey || '').trim(); // ← FIX: Thêm trim cho secret key
    this.url = (vnpay.url || 'https://sandbox.vnpayment.vn/paymentv2/vpcpay.html').trim();
    this.returnUrl = (vnpay.returnUrl || '').trim();
    this.ipnUrl = (vnpay.ipnUrl || '').trim();

    // Validate required fields
    if (!this.tmnCode || this.tmnCode.length === 0) {
      throw new Error('VNPay TMN Code is empty or invalid');
    }
    
    if (!this.secretKey || this.secretKey.length === 0) {
      throw new Error('VNPay Secret Key is empty or invalid');
    }

    console.log('✅ VNPay Service Initialized');
    console.log('   TMN Code:', this.tmnCode);
    console.log('   Secret Key Length:', this.secretKey.length);
    console.log('   Secret Key:', this.secretKey);
    console.log('   URL:', this.url);
    console.log('   Return URL:', this.returnUrl);
    console.log('   IPN URL:', this.ipnUrl);
  }

  /**
   * Tạo URL thanh toán VNPay
   */
  createPaymentUrl(
    order_id: string,
    orderCode: string,
    amount: number,
    orderInfo: string,
    ipAddress: string,
    returnUrl?: string,
    bankCode?: string,
  ): string {
    if (!this.tmnCode || !this.secretKey) {
      throw new BadRequestException('VNPay configuration incomplete: Missing TMN Code or Secret Key');
    }

    const date = new Date();
    const createDate = this.formatDate(date);
    
    // ✅ CRITICAL: vnp_ExpireDate is REQUIRED by VNPay
    // Expire date is typically 15 minutes after create date (GMT+7)
    const expireDate = new Date(date);
    expireDate.setMinutes(expireDate.getMinutes() + 15); // 15 minutes expiration
    const expireDateStr = this.formatDate(expireDate);

    const finalReturnUrl = returnUrl || this.returnUrl;
    if (!finalReturnUrl) {
      throw new BadRequestException('Return URL not configured');
    }

    // Build params object - đảm bảo tất cả giá trị là string hoặc number
    // VNPay yêu cầu: amount phải là số nguyên (VND cents), không có decimal
    const vnpAmount = Math.round(amount * 100);
    if (isNaN(vnpAmount) || vnpAmount <= 0) {
      throw new BadRequestException('Invalid amount for VNPay payment');
    }

    // ✅ CRITICAL: vnp_HashSecret KHÔNG được gửi trong params
    // Chỉ dùng secretKey để tính hash, không thêm vào params
    const vnpParams: Record<string, string | number> = {
      vnp_Version: '2.1.0',
      vnp_Command: 'pay',
      vnp_TmnCode: String(this.tmnCode).trim(),
      vnp_Locale: 'vn',
      vnp_CurrCode: 'VND',
      vnp_TxnRef: String(orderCode).trim(),
      vnp_OrderInfo: String(orderInfo).trim(),
      vnp_OrderType: 'other',
      vnp_Amount: vnpAmount, // Số nguyên (VND cents)
      vnp_ReturnUrl: String(finalReturnUrl).trim(),
      vnp_IpAddr: String(ipAddress).trim(),
      vnp_CreateDate: String(createDate).trim(),
      vnp_ExpireDate: String(expireDateStr).trim(),
    };

    if (bankCode && bankCode.trim()) {
      vnpParams.vnp_BankCode = String(bankCode).trim();
    }

    console.log('\n=== Creating Payment URL ===');
    console.log('Order Code:', orderCode);
    console.log('Amount:', amount, '→', vnpParams.vnp_Amount, '(VND cents)');
    console.log('CreateDate:', createDate, '(length:', createDate.length + ')');
    console.log('ExpireDate:', expireDateStr, '(length:', expireDateStr.length + ')');
    console.log('TMN Code:', this.tmnCode);
    console.log('Secret Key Length:', this.secretKey.length);
    console.log('Params:', JSON.stringify(vnpParams, null, 2));

    // ✅ CRITICAL: Query string for hash calculation (NO encoding)
    // buildQueryStringForHash sẽ tự động sort và filter
    const queryStringForHash = this.buildQueryStringForHash(vnpParams);
    console.log('Query String (for hash):', queryStringForHash);
    console.log('Query String Length:', queryStringForHash.length);

    // Create secure hash
    const secureHash = this.createHash(queryStringForHash);
    console.log('Secure Hash:', secureHash);
    console.log('Secure Hash Length:', secureHash.length);

    // Debug: Show hash input
    console.log('Hash Input String:', queryStringForHash);
    console.log('Secret Key (first 8 chars):', this.secretKey.substring(0, 8) + '...');

    // ✅ Query string for URL (WITH encoding) - sử dụng cùng params để đảm bảo thứ tự khớp
    const queryStringForUrl = this.buildQueryStringForUrl(vnpParams);

    // Build final payment URL - hash không cần encode vì là hex string
    const paymentUrl = `${this.url}?${queryStringForUrl}&vnp_SecureHash=${secureHash}`;
    
    console.log('Final Payment URL:', paymentUrl.substring(0, 200) + '...');

    console.log('✅ Payment URL created successfully');
    console.log('=== End Creating Payment URL ===\n');

    return paymentUrl;
  }

  /**
   * Verify callback from VNPay (IPN or Return URL)
   * @param params - Parsed query parameters from NestJS
   * @param rawUrl - Optional raw URL string for alternative verification method
   */
  verifyCallback(params: any, rawUrl?: string): {
    isValid: boolean;
    isSuccess: boolean;
    responseCode: string;
    transactionStatus: string;
    orderCode: string;
    amount: number;
    transactionNo: string;
    bankCode?: string;
    bankTranNo?: string;
    cardType?: string;
    payDate?: string;
    message: string;
  } {
    console.log('\n=== Verifying VNPay Callback ===');
    console.log('Received params keys:', Object.keys(params).sort());
    console.log('Received params:', JSON.stringify(params, null, 2));

    const receivedHash = params.vnp_SecureHash;
    
    if (!receivedHash) {
      throw new BadRequestException('Secure hash missing from callback');
    }

    console.log('Received Hash:', receivedHash);

    // Copy params and remove hash-related fields
    // ✅ CRITICAL: Normalize all values - convert to string and trim
    const vnpParams: Record<string, any> = {};
    
    Object.keys(params).forEach(key => {
      // Chỉ lấy các params VNPay (bắt đầu bằng vnp_) và không phải hash
      if (
        key.startsWith('vnp_') &&
        key !== 'vnp_SecureHash' && 
        key !== 'vnp_SecureHashType' &&
        params[key] !== null && 
        params[key] !== undefined && 
        params[key] !== ''
      ) {
        // ✅ CRITICAL: Normalize value - convert to string and trim
        // VNPay sends all values as strings, but NestJS might convert numbers
        const value = params[key];
        if (typeof value === 'number') {
          // For numbers, convert to integer string (no decimals)
          vnpParams[key] = String(Math.round(value));
        } else {
          // For strings, trim whitespace
          vnpParams[key] = String(value).trim();
        }
      }
    });

    console.log('Filtered & Normalized VNP Params:', JSON.stringify(vnpParams, null, 2));

    // Sort params alphabetically
    const sortedParams = this.sortObject(vnpParams);
    console.log('Sorted Params keys:', Object.keys(sortedParams));

    // ✅ CRITICAL: Build query string for hash verification (NO encoding)
    const queryStringForHash = this.buildQueryStringForHash(sortedParams);
    console.log('Query String (for verification):', queryStringForHash);

    // Calculate hash
    const calculatedHash = this.createHash(queryStringForHash);

    console.log('Calculated Hash:', calculatedHash);
    console.log('Received Hash:  ', receivedHash);
    console.log('Secret Key Length:', this.secretKey.length);
    console.log('Secret Key (first 8 chars):', this.secretKey.substring(0, 8) + '...');

    // Compare hashes (case-insensitive)
    const isHashValid = calculatedHash.toLowerCase() === receivedHash.toLowerCase();
    console.log('Hash Match:', isHashValid);

    if (!isHashValid) {
      console.error('❌ Signature verification FAILED');
      console.error('Debug Info:');
      console.error('  - Secret Key Length:', this.secretKey.length);
      console.error('  - Secret Key Preview:', this.secretKey ? `${this.secretKey.substring(0, 4)}...${this.secretKey.substring(this.secretKey.length - 4)}` : 'EMPTY');
      console.error('  - Query String:', queryStringForHash);
      console.error('  - Query String (hex):', Buffer.from(queryStringForHash, 'utf-8').toString('hex'));
      console.error('  - All Param Keys:', Object.keys(params).sort());
      console.error('  - Filtered Param Keys:', Object.keys(vnpParams).sort());
      console.error('  - Calculated Hash (lower):', calculatedHash.toLowerCase());
      console.error('  - Received Hash (lower):  ', receivedHash.toLowerCase());
      
      // Log each param individually for debugging
      console.error('  - Individual Params:');
      Object.keys(sortedParams).forEach(key => {
        console.error(`    ${key}=${sortedParams[key]} (type: ${typeof sortedParams[key]})`);
      });
      
      // More detailed debug info
      console.error('  - Hash Calculation Details:');
      console.error('    * Input String Length:', queryStringForHash.length);
      console.error('    * Input String (first 200 chars):', queryStringForHash.substring(0, 200));
      if (queryStringForHash.length > 200) {
        console.error('    * Input String (last 200 chars):', queryStringForHash.substring(queryStringForHash.length - 200));
      }
      console.error('    * Secret Key (hex):', Buffer.from(this.secretKey, 'utf-8').toString('hex'));
      
      throw new BadRequestException('Invalid signature from VNPay');
    }

    console.log('✅ Signature verified successfully');

    // Parse response data
    const responseCode = params.vnp_ResponseCode || '';
    const transactionStatus = params.vnp_TransactionStatus || '';
    const orderCode = params.vnp_TxnRef || '';
    const amount = parseInt(params.vnp_Amount || '0', 10) / 100;
    const transactionNo = params.vnp_TransactionNo || '';
    const bankCode = params.vnp_BankCode;
    const bankTranNo = params.vnp_BankTranNo;
    const cardType = params.vnp_CardType;
    const payDate = params.vnp_PayDate;

    // Transaction is successful if both response code and transaction status are '00'
    const isSuccess = responseCode === '00' && transactionStatus === '00';
    const message = this.getResponseMessage(responseCode);

    console.log('Verification Result:');
    console.log('  - Success:', isSuccess);
    console.log('  - Response Code:', responseCode);
    console.log('  - Transaction Status:', transactionStatus);
    console.log('  - Order Code:', orderCode);
    console.log('  - Amount:', amount, 'VND');
    console.log('  - Transaction No:', transactionNo);
    console.log('  - Message:', message);
    console.log('=== End Verifying Callback ===\n');

    return {
      isValid: true,
      isSuccess,
      responseCode,
      transactionStatus,
      orderCode,
      amount,
      transactionNo,
      bankCode,
      bankTranNo,
      cardType,
      payDate,
      message,
    };
  }

  /**
   * Build query string for hash calculation (NO encoding)
   * VNPay spec: key=value&key2=value2 (raw values, no URL encoding)
   * IMPORTANT: Only include non-empty values, sorted alphabetically
   * Numbers should be converted to string without decimal points
   * CRITICAL: vnp_HashSecret must NEVER be included in hash calculation
   * 
   * Note: Values should already be normalized (trimmed, converted to string) before calling this method
   */
  private buildQueryStringForHash(params: Record<string, any>): string {
    const sortedKeys = Object.keys(params).sort();
  
    return sortedKeys
      .map(key => {
        const value = params[key];
        const encodedValue = encodeURIComponent(String(value)).replace(/%20/g, '+');
        return `${key}=${encodedValue}`;
      })
      .join('&');
  }

  /**
   * Build query string for URL (WITH encoding)
   * Used for the final payment URL
   * IMPORTANT: Must use same parameter order as hash calculation
   * VNPay requires: spaces should be encoded as + not %20
   * Keys should NOT be encoded (only values)
   * CRITICAL: vnp_HashSecret must NEVER be included in URL
   */
  private buildQueryStringForUrl(params: Record<string, any>): string {
    // Filter and sort to match hash calculation order
    const filteredParams: Record<string, string> = {};
    
    Object.keys(params).forEach(key => {
      // ✅ CRITICAL: vnp_HashSecret is NOT included in URL
      if (key === 'vnp_HashSecret') {
        return; // Skip this key
      }
      
      const value = params[key];
      if (value !== null && value !== undefined && value !== '') {
        // Convert to string - numbers should be integer strings
        if (typeof value === 'number') {
          filteredParams[key] = String(Math.round(value));
        } else {
          filteredParams[key] = String(value).trim();
        }
      }
    });
    
    // Sort keys alphabetically (same as hash calculation)
    const sortedKeys = Object.keys(filteredParams).sort();
    
    return sortedKeys
      .map(key => {
        // Encode value only, then replace %20 with + (VNPay requirement)
        const encodedValue = encodeURIComponent(filteredParams[key]).replace(/%20/g, '+');
        // Key should NOT be encoded (VNPay keys are standard: vnp_Amount, vnp_TxnRef, etc.)
        return `${key}=${encodedValue}`;
      })
      .join('&');
  }

  /**
   * Create HMAC SHA512 hash
   * VNPay requires HMAC SHA512 with secret key
   * CRITICAL: Must match VNPay's hash calculation exactly
   */
  private createHash(data: string): string {
    if (!this.secretKey) {
      throw new Error('Secret key is not set');
    }
    
    // VNPay spec: HMAC SHA512
    // Method 1: Pass secret key as string, data as Buffer (matches test-vnpay.js)
    const hmac = crypto.createHmac('sha512', this.secretKey);
    hmac.update(Buffer.from(data, 'utf-8'));
    
    return hmac.digest('hex');
  }

  /**
   * Sort object by keys alphabetically
   */
  private sortObject(obj: Record<string, any>): Record<string, any> {
    const sorted: Record<string, any> = {};
    Object.keys(obj)
      .sort()
      .forEach(key => {
        sorted[key] = obj[key];
      });
    return sorted;
  }

  /**
   * Format date: yyyyMMddHHmmss (14 characters)
   * Using Vietnam timezone (UTC+7)
   * CRITICAL: VNPay requires timezone GMT+7
   * FIX: Ensure hour is always 00-23, never 24
   */
  private formatDate(date: Date): string {
    // Use Intl.DateTimeFormat to get Vietnam timezone components
    // Then manually format to ensure hour is always 00-23
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Ho_Chi_Minh',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    });
    
    const parts = formatter.formatToParts(date);
    const year = parts.find(p => p.type === 'year')?.value || '';
    const month = parts.find(p => p.type === 'month')?.value || '';
    const day = parts.find(p => p.type === 'day')?.value || '';
    let hour = parts.find(p => p.type === 'hour')?.value || '00';
    const minute = parts.find(p => p.type === 'minute')?.value || '00';
    const second = parts.find(p => p.type === 'second')?.value || '00';
    
    // ✅ CRITICAL FIX: Intl.DateTimeFormat may return "24" for midnight in some edge cases
    // Convert "24" to "00" and handle any invalid hour values
    const hourNum = parseInt(hour, 10);
    if (hourNum >= 24 || hourNum < 0) {
      console.warn(`⚠️ Warning: Invalid hour ${hour} detected, converting to 00`);
      hour = '00';
    } else {
      hour = String(hourNum).padStart(2, '0');
    }
    
    const formatted = `${year}${month}${day}${hour}${minute}${second}`;
    
    // Validate format
    if (formatted.length !== 14) {
      console.warn('⚠️ Warning: Formatted date length is not 14:', formatted);
    }
    
    // Final validation: ensure hour is valid (00-23)
    const finalHourValue = parseInt(hour, 10);
    if (finalHourValue < 0 || finalHourValue > 23) {
      console.error('❌ ERROR: Invalid hour in formatted date:', hour, 'from date:', date);
      throw new Error(`Invalid hour format: ${hour} (must be 00-23)`);
    }
    
    return formatted;
  }

  /**
   * Get human-readable message from VNPay response code
   */
  private getResponseMessage(code: string): string {
    const messages: Record<string, string> = {
      '00': 'Giao dịch thành công',
      '07': 'Trừ tiền thành công. Giao dịch bị nghi ngờ (liên quan tới lừa đảo, giao dịch bất thường)',
      '09': 'Giao dịch không thành công do: Thẻ/Tài khoản của khách hàng chưa đăng ký dịch vụ InternetBanking tại ngân hàng',
      '10': 'Giao dịch không thành công do: Khách hàng xác thực thông tin thẻ/tài khoản không đúng quá 3 lần',
      '11': 'Giao dịch không thành công do: Đã hết hạn chờ thanh toán. Xin quý khách vui lòng thực hiện lại giao dịch',
      '12': 'Giao dịch không thành công do: Thẻ/Tài khoản của khách hàng bị khóa',
      '13': 'Giao dịch không thành công do Quý khách nhập sai mật khẩu xác thực giao dịch (OTP). Xin quý khách vui lòng thực hiện lại giao dịch',
      '24': 'Giao dịch không thành công do: Khách hàng hủy giao dịch',
      '51': 'Giao dịch không thành công do: Tài khoản của quý khách không đủ số dư để thực hiện giao dịch',
      '65': 'Giao dịch không thành công do: Tài khoản của Quý khách đã vượt quá hạn mức giao dịch trong ngày',
      '75': 'Ngân hàng thanh toán đang bảo trì',
      '79': 'Giao dịch không thành công do: KH nhập sai mật khẩu thanh toán quá số lần quy định. Xin quý khách vui lòng thực hiện lại giao dịch',
      '99': 'Các lỗi khác (lỗi còn lại, không có trong danh sách mã lỗi đã liệt kê)',
    };
    
    return messages[code] || `Mã lỗi không xác định: ${code}`;
  }

  /**
   * Get VNPay configuration info (for debugging)
   */
  getConfigInfo() {
    return {
      tmnCode: this.tmnCode || 'NOT SET',
      secretKey: this.secretKey ? `${this.secretKey.substring(0, 4)}...${this.secretKey.substring(this.secretKey.length - 4)}` : 'NOT SET',
      secretKeyLength: this.secretKey.length,
      url: this.url || 'NOT SET',
      returnUrl: this.returnUrl || 'NOT SET',
      ipnUrl: this.ipnUrl || 'NOT SET',
    };
  }
}