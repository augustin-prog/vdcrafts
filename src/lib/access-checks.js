// Fail closed if a privileged database query returns an unexpected record.
export function assertRecordMatch(record, expected) {
  if (!record || typeof record.id !== "string" || !record.id || !Object.entries(expected).every(([key,value]) => record[key] === value)) {
    throw Object.assign(new Error("Accès aux données refusé."), {status:403});
  }
  return record;
}
export function checkedRows(page, expected) {
  const rows=Array.isArray(page)?page:page?.items;
  if(!Array.isArray(rows)) throw new Error("Réponse de données invalide.");
  return rows.map(record=>assertRecordMatch(record,expected));
}
export function assertAdminUser(user) {
  if(typeof user?.id!=="string"||!user.id||user.role!=="admin")throw Object.assign(new Error("Forbidden"),{status:403});
}
