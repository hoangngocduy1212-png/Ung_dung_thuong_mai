import mongoose from 'mongoose';
import config from './config.js';

export async function connectDB() {
  mongoose.set('strictQuery', true);

  const targetDbName = config.dbName;

  try {
    const connectOptions = { autoIndex: true };
    if (targetDbName) {
      connectOptions.dbName = targetDbName;
    }

    await mongoose.connect(config.mongoUri, connectOptions);

    const activeDbName = mongoose.connection.name;
    const activeHost = mongoose.connection.host || 'unknown-host';

    // RÀNG BUỘC BẢO VỆ: Chỉ được sử dụng database được cấu hình (ecommerce_electronics_lab)
    if (targetDbName && activeDbName !== targetDbName) {
      await mongoose.disconnect();
      throw new Error(
        `[CRITICAL DB MISMATCH] Connected to database "${activeDbName}" instead of required "${targetDbName}". Connection aborted immediately to protect other databases.`
      );
    }

    const isAtlas = activeHost.includes('mongodb.net');
    const isTestDb = /^ecom_test_[a-z0-9_-]+$/i.test(activeDbName);
    const isSeedProcess = process.argv.some((arg) => arg.endsWith('seed.js'));
    if (process.env.NODE_ENV === 'test' && !isTestDb) {
      await mongoose.disconnect();
      throw new Error(`[SAFETY GUARD BLOCKED] Test chỉ được chạy trên database ecom_test_<timestamp>, hiện tại là "${activeDbName}".`);
    }
    if (isSeedProcess && activeDbName !== 'ecommerce_electronics_lab') {
      await mongoose.disconnect();
      throw new Error(`[SAFETY GUARD BLOCKED] Seed chỉ được chạy trên database demo ecommerce_electronics_lab, hiện tại là "${activeDbName}".`);
    }
    // KHÓA BẢO VỆ ANIMATION LAB: Tuyệt đối không cho phép kết nối MongoDB Atlas trong môi trường Lab
    if (isAtlas && !config.allowAtlas) {
      await mongoose.disconnect();
      throw new Error(
        `[SAFETY GUARD BLOCKED] MongoDB Atlas bị chặn mặc định ("${activeHost}"). Đặt ALLOW_ATLAS=true nếu bạn chủ động cho phép.`
      );
    }

    console.log(`[db] Đã kết nối MongoDB thành công:`);
    console.log(`     - Database: ${activeDbName}`);
    console.log(`     - Host: ${activeHost} (${isAtlas ? 'MongoDB Atlas' : 'Local MongoDB'})`);
  } catch (error) {
    console.error(`[db] Lỗi kết nối MongoDB:`, error.message);
    throw error;
  }
}

mongoose.connection.on('disconnected', () => {
  console.warn('[db] Cảnh báo: Mất kết nối tới MongoDB');
});

mongoose.connection.on('error', (err) => {
  console.error('[db] Sự cố MongoDB:', err.message);
});
