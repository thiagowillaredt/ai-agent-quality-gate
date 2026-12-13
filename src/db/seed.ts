import type { Db } from "./database.js";

const daysAgo = (n: number) => new Date(Date.now() - n * 86_400_000).toISOString();

export function seedDemo(db: Db) {
  const order = db.prepare("INSERT INTO orders VALUES (?, ?, ?)");
  const pay = db.prepare("INSERT INTO payments VALUES (?, ?, ?)");
  order.run("1042", 100, daysAgo(5)); pay.run("1042", "confirmed", 100); // eligible
  order.run("1043", 80, daysAgo(60)); pay.run("1043", "confirmed", 80);  // outside window
  order.run("1044", 120, daysAgo(3)); pay.run("1044", "pending", 120);   // unpaid
}
