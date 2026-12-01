/** Links created before `viewedDate` existed count as viewed when they were created */
export default defineNitroPlugin(async () => {
  try {
    const result = await MongoUserGroups.updateMany(
      { viewedDate: { $exists: false } },
      [{ $set: { viewedDate: { $toDate: '$_id' } } }],
    ).exec();
    if (result.modifiedCount > 0) {
      console.log(`Backfilled viewedDate for ${result.modifiedCount} user groups`);
    }
  } catch (error) {
    console.error('Failed to backfill viewedDate', error);
  }
});
