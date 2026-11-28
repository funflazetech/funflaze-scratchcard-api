import dataSource from './data-source';
import { Product } from './entities';

const products = [
  { itemCode: 'BC-001', name: 'Book Cricket' },
  { itemCode: 'MR-002', name: 'Magno Rush' },
  { itemCode: 'MA-003', name: 'Mathzo Attack' },
  { itemCode: 'CD-004', name: 'Choco Doodle' },
  { itemCode: 'FS-005', name: 'FUSS' },
  { itemCode: 'BE-006', name: 'Build the Earth' },
  { itemCode: 'CS-007', name: 'Circle Shot' },
];

async function main() {
  await dataSource.initialize();
  await dataSource
    .getRepository(Product)
    .upsert(
      products.map((p, i) => ({ ...p, sortOrder: (i + 1) * 10 })),
      { conflictPaths: ['itemCode'], skipUpdateIfNoValuesChanged: true },
    );
  console.log(`Seeded ${products.length} products`);
  await dataSource.destroy();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
