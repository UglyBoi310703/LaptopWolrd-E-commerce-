import { DataSource } from 'typeorm';
import configuration from './configuration';

const config = configuration();

// THÊM: Hỗ trợ Railway MySQL URL
const getDatabaseConfig = () => {
  // Railway cung cấp MYSQL_URL format: mysql://user:pass@host:port/database
  if (process.env.MYSQL_URL) {
    const url = new URL(process.env.MYSQL_URL);
    return {
      host: url.hostname,
      port: parseInt(url.port) || 3306,
      username: url.username,
      password: url.password,
      database: url.pathname.slice(1), // Remove leading '/'
    };
  }

  // Fallback to individual env vars
  return {
    host: process.env.MYSQLHOST || process.env.DATABASE_HOST || config.database.host,
    port: Number(process.env.MYSQLPORT || process.env.DATABASE_PORT || config.database.port),
    username: process.env.MYSQLUSER || process.env.DATABASE_USER || config.database.username,
    password: process.env.MYSQLPASSWORD || process.env.DATABASE_PASSWORD || config.database.password,
    database: process.env.MYSQLDATABASE || process.env.DATABASE_NAME || config.database.name,
  };
};

const dbConfig = getDatabaseConfig();

const dataSource = new DataSource({
  type: 'mysql',
  ...dbConfig,
  timezone: process.env.DATABASE_TIMEZONE || config.database.timezone || '+07:00',
  entities: ['dist/**/*.entity.js'], // ✅ SỬA: dist thay vì src (production build)
  migrations: ['dist/migrations/*.js'], // ✅ SỬA: dist thay vì src
  synchronize: false,
  // THÊM: SSL cho Railway
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
  // THÊM: Connection pool config
  extra: {
    connectionLimit: 10,
    waitForConnections: true,
    queueLimit: 0,
  },
});

export default dataSource;
