const mysql = require('mysql2/promise');
const logger = require('../utils/logger');

const DB_CONFIG = {
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASS || '',
  database: process.env.DB_NAME || 'feedback_system',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  enableKeepAlive: true,
  keepAliveInitialDelay: 0
};

let pool;

const initialize = async () => {
  try {
    pool = mysql.createPool(DB_CONFIG);
    
    // Test connection
    const connection = await pool.getConnection();
    logger.info('✅ MySQL pool created successfully');
    connection.release();
    
    return pool;
  } catch (error) {
    logger.error('❌ MySQL connection error:', error.message);
    throw error;
  }
};

const getPool = () => {
  if (!pool) {
    throw new Error('Database pool not initialized. Call initialize() first.');
  }
  return pool;
};

const query = async (sql, params) => {
  try {
    const [results] = await pool.query(sql, params);
    return results;
  } catch (error) {
    logger.error('Database query error:', error);
    throw error;
  }
};

const close = async () => {
  if (pool) {
    await pool.end();
    logger.info('Database connection pool closed');
  }
};

module.exports = {
  initialize,
  getPool,
  query,
  close
};
