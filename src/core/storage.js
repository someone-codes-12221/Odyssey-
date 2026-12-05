import { openDatabase, handleDatabaseErrors } from "./database.js";

export async function initializeStorage() {
  try {
    const database = await openDatabase();
    return { available: true, name: database.name, version: database.version };
  } catch (error) {
    throw handleDatabaseErrors(error, "checking local storage");
  }
}
