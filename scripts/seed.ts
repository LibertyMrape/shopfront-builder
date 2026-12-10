/**
 * Reset the JSON database to the demo shops.
 *   npm run seed            → writes .data/db.json (or $DATA_DIR/db.json)
 */
import { buildSeedData, DEMO_OWNER_KEY } from "../src/lib/seed-data";
import { dataFile, store } from "../src/lib/store";

async function main() {
  const data = buildSeedData();
  await store.reset(data);
  console.log(`Seeded ${data.shops.length} shops and ${data.orders.length} orders → ${dataFile()}`);
  for (const s of data.shops) {
    console.log(`  • ${s.name.padEnd(24)} /s/${s.slug}   (owner view: /api/shops/${s.id}/claim?key=${DEMO_OWNER_KEY})`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
