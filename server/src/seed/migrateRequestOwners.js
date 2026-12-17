import { connectDB, disconnectDB } from '../config/db.js';
import { BorrowRequest } from '../models/BorrowRequest.js';
import { Resource } from '../models/Resource.js';
import { User } from '../models/User.js';

const apply = process.argv.includes('--apply');

async function run() {
  await connectDB('sharesphere');

  const [requests, resources, users] = await Promise.all([
    BorrowRequest.find({}).lean(),
    Resource.find({}).select('_id ownerId').lean(),
    User.find({}).select('_id').lean(),
  ]);

  const resourceById = new Map(resources.map((r) => [String(r._id), r]));
  const userIds = new Set(users.map((u) => String(u._id)));

  let alreadyValid = 0;
  let needsOwnerUpdate = 0;
  const unrepairable = [];
  const toUpdate = [];

  for (const reqDoc of requests) {
    const resource = resourceById.get(String(reqDoc.resourceId));
    const hasBorrower = reqDoc.borrowerId && userIds.has(String(reqDoc.borrowerId));

    if (!resource || !resource.ownerId || !userIds.has(String(resource.ownerId)) || !hasBorrower) {
      unrepairable.push({
        requestId: String(reqDoc._id),
        reason: !resource
          ? 'Linked resource missing'
          : !resource.ownerId || !userIds.has(String(resource.ownerId))
          ? 'Resource owner missing'
          : 'Borrower user missing',
      });
      continue;
    }

    const expectedOwnerId = String(resource.ownerId);
    const currentOwnerId = reqDoc.ownerId ? String(reqDoc.ownerId) : null;

    if (currentOwnerId === expectedOwnerId) {
      alreadyValid += 1;
    } else {
      needsOwnerUpdate += 1;
      toUpdate.push({ requestId: reqDoc._id, ownerId: resource.ownerId });
    }
  }

  console.log(`Mode: ${apply ? 'APPLY' : 'DRY-RUN'}`);
  console.log(`Total BorrowRequest records: ${requests.length}`);
  console.log(`Already valid: ${alreadyValid}`);
  console.log(`Needs ownerId backfill/fix: ${needsOwnerUpdate}`);
  console.log(`Unrepairable (will NOT be deleted): ${unrepairable.length}`);
  if (unrepairable.length > 0) {
    console.log('Unrepairable records:', unrepairable);
  }

  if (apply && toUpdate.length > 0) {
    let updatedCount = 0;
    for (const item of toUpdate) {
      const res = await BorrowRequest.updateOne(
        { _id: item.requestId },
        { $set: { ownerId: item.ownerId } }
      );
      if (res.modifiedCount > 0) updatedCount += 1;
    }
    console.log(`Applied updates: ${updatedCount}`);
  }

  await disconnectDB();
}

run().catch(async (err) => {
  console.error('Migration failed:', err);
  await disconnectDB();
  process.exit(1);
});
