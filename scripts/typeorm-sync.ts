import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { dataSourceOptions } from '../src/infrastructure/database/database.config';

async function synchronizeSchema() {
  const dataSource = new DataSource({
    ...dataSourceOptions,
    synchronize: true,
    migrationsRun: false,
    dropSchema: true,
  });

  try {
    await dataSource.initialize();
    console.log('🔄 Dropping and recreating database schema from TypeORM metadata...');
    await dataSource.synchronize(true);
    console.log('✅ Schema synchronization completed');
  } finally {
    if (dataSource.isInitialized) {
      await dataSource.destroy();
    }
  }
}

synchronizeSchema().catch(error => {
  console.error('❌ Schema synchronization failed:', error);
  process.exit(1);
});
