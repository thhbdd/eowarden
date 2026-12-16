export function hasManagedSchema(db: D1Database): boolean {
  return (db as D1Database & { managedSchema?: true }).managedSchema === true;
}
