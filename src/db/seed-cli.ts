import { connect } from "./client";
import { seedDatabase } from "./import";

const url = process.env.DATABASE_URL;
const { db, close } = await connect(url);
const result = await seedDatabase(db);
await close();
console.log(`Stammdaten und Beispielpreise: ${result.offers} Angebote, ${result.historyPoints} Preispunkte.`);
if (!url) console.log("Ohne DATABASE_URL läuft die Datenbank nur im Speicher; es wurde nichts dauerhaft gespeichert.");
