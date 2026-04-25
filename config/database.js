// config/database.js - 修复后的完整代码
const mongoose = require('mongoose');

async function connectDatabase() {
  try {
    // 获取连接字符串（开发模式用默认，生产环境必须配置）
    const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/blind_map';

    // Mongoose 6+ 不需要 useNewUrlParser 等选项
    await mongoose.connect(uri);

    console.log('[Database] ✅ MongoDB 连接成功');
  } catch (error) {
    // 开发模式下，连接失败只警告，不阻止服务启动
    if (process.env.NODE_ENV === 'development') {
      console.log(`[Database] ⚠️ MongoDB 连接失败: ${error.message}`);
      console.log('[Database] 💡 提示：上传图片功能仍可用，只是无法存入数据库');
    } else {
      console.error('[Database] ❌ MongoDB 连接失败:', error.message);
      process.exit(1);
    }
  }
}

async function disconnectDatabase() {
  try {
    await mongoose.disconnect();
    console.log('[Database] MongoDB 连接已断开');
  } catch (error) {
    console.error('[Database] 断开连接时出错:', error.message);
  }
}

function getConnectionStatus() {
  return mongoose.connection.readyState;
}

// ✅ 只导出一次
module.exports = {
  connectDatabase,
  disconnectDatabase,
  getConnectionStatus
};