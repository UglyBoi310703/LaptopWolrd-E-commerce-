export default () => ({
  nodeEnv: process.env.NODE_ENV ?? 'development',
  port: parseInt(process.env.PORT ?? '3000', 10),
  database: {
    host: process.env.DATABASE_HOST ?? 'localhost',
    port: parseInt(process.env.DATABASE_PORT ?? '3306', 10),
    username: process.env.DATABASE_USER ?? 'estore',
    password: process.env.DATABASE_PASSWORD ?? 'estore123',
    name: process.env.DATABASE_NAME ?? 'e_store_db',
    timezone: process.env.DATABASE_TIMEZONE ?? '+07:00',
  },
  auth: {
    accessTokenSecret: process.env.JWT_ACCESS_SECRET ?? 'access',
    refreshTokenSecret: process.env.JWT_REFRESH_SECRET ?? 'refresh',
    accessTokenExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN ?? '900s',
    refreshTokenExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN ?? '7d',
    bcryptSaltRounds: parseInt(process.env.BCRYPT_SALT_ROUNDS ?? '12', 10),
  },
  mail: {
    host: process.env.MAIL_HOST ?? 'smtp.gmail.com',
    port: parseInt(process.env.MAIL_PORT ?? '587', 10),
    user: process.env.MAIL_USER ?? 'laptopworld@gmail.com',
    password: process.env.MAIL_PASSWORD ?? 'laptopworld123',
    from_name: process.env.MAIL_FROM_NAME ?? 'LaptopWorld',
  },
  google: {
    clientId: process.env.GOOGLE_CLIENT_ID,
  },
  redis: {
    host: process.env.REDIS_HOST ?? 'localhost',
    port: parseInt(process.env.REDIS_PORT ?? '6379', 10),
  },
  vnpay: (() => {
    // Backend base URL (for IPN callback from VNPay)
    // Priority: CLOUDFLARE_TUNNEL_URL > BASE_URL > localhost (fallback)
    const backendUrl = (process.env.CLOUDFLARE_TUNNEL_URL ?? process.env.BASE_URL ?? 'http://localhost:5000').trim();
    
    // Helper function to normalize URL (remove trailing slash)
    const normalizeUrl = (url: string) => url.replace(/\/+$/, '');
    
    // Frontend base URL (for user return after payment)
    // Priority: VNPAY_RETURN_URL (if set directly) > FRONTEND_URL > backendUrl (if using tunnel) > localhost
    const isUsingTunnel = !backendUrl.includes('localhost');
    const frontendUrl = process.env.FRONTEND_URL?.trim() 
      ?? (isUsingTunnel ? backendUrl : 'http://localhost:3000');
    
    return {
      tmnCode: (process.env.VNPAY_TMN_CODE ?? '').trim(),
      secretKey: (process.env.VNPAY_SECRET_KEY ?? '').trim(),
      url: process.env.VNPAY_URL?.trim() ?? 'https://sandbox.vnpayment.vn/paymentv2/vpcpay.html',
      baseUrl: normalizeUrl(backendUrl),
      // Return URL: Frontend URL where user returns after payment
      // If VNPAY_RETURN_URL is set, use it; otherwise use frontend URL
      // Note: If using tunnel, automatically uses tunnel URL to avoid localhost issue
      returnUrl: process.env.VNPAY_RETURN_URL?.trim() ?? `${normalizeUrl(frontendUrl)}/payment/vnpay/callback`,
      // IPN URL: Backend URL where VNPay sends callback (MUST be public URL)
      // If VNPAY_IPN_URL is set, use it; otherwise use backend URL
      ipnUrl: process.env.VNPAY_IPN_URL?.trim() ?? `${normalizeUrl(backendUrl)}/api/payments/vnpay-ipn`,
    };
  })(),
  warrantyDemo: {
    baseUrl: process.env.WARRANTY_DEMO_BASE_URL?.trim() ?? 'https://nxozhqsrmzwycqdnxntd.supabase.co/functions/v1',
  },
});