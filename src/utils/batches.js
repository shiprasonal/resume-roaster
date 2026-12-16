// Skills ko chhote batches mein todta hai. Default 4 per batch.
// Example: 10 skills -> [4, 4, 2]
export function splitIntoBatches(skills, size = 4) {
  const batches = [];
  for (let i = 0; i < skills.length; i += size) {
    batches.push(skills.slice(i, i + size));
  }
  return batches;
}