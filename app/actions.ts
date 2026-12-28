"use server";

import { revalidatePath } from "next/cache";
import { currentUser } from "@/lib/auth";
import { db } from "@/lib/db";

export type Result = { ok: boolean; message: string } | null;

const fail = (message: string): Result => ({ ok: false, message });
const done = (message: string): Result => {
  revalidatePath("/");
  return { ok: true, message };
};

async function requireUser() {
  const user = await currentUser();
  if (!user) throw new Error("Not signed in");
  return user;
}

/** "12,500.50" -> 1250050 tambala, or null if invalid */
function money(value: FormDataEntryValue | null) {
  const text = String(value ?? "").replace(/[,\s]/g, "");
  if (!/^\d{1,10}(\.\d{1,2})?$/.test(text)) return null;
  return Math.round(Number(text) * 100) || null;
}

function count(value: FormDataEntryValue | null) {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 && n <= 100_000 ? n : null;
}

export async function addCost(_: Result, form: FormData): Promise<Result> {
  const user = await requireUser();
  const description = String(form.get("description") ?? "").trim().slice(0, 200);
  const amount = money(form.get("amount"));
  if (!description) return fail("Add a description.");
  if (!amount) return fail("Enter an amount above zero.");
  await (await db()).execute({
    sql: `INSERT INTO entries (type, description, amount, user_name, user_email, created_at)
          VALUES ('cost', ?, ?, ?, ?, ?)`,
    args: [description, amount, user.name, user.email, new Date().toISOString()],
  });
  return done("Cost saved.");
}

export async function addSale(_: Result, form: FormData): Promise<Result> {
  const user = await requireUser();
  const qty = count(form.get("quantity"));
  if (!qty) return fail("Enter a whole number of chickens.");
  const label = qty === 1 ? "Sold 1 chicken" : `Sold ${qty} chickens`;
  // One statement, so the price is read and the stock checked at the moment of saving.
  const res = await (await db()).execute({
    sql: `INSERT INTO entries (type, description, amount, quantity, unit_price, user_name, user_email, created_at)
          SELECT 'sale', ?, value * ?, ?, value, ?, ?, ?
          FROM settings
          WHERE key = 'price'
            AND ? + (SELECT COALESCE(SUM(quantity), 0) FROM entries WHERE type = 'sale' AND deleted_at IS NULL)
                <= COALESCE((SELECT value FROM settings WHERE key = 'batch_size'), 1000000000)`,
    args: [label, qty, qty, user.name, user.email, new Date().toISOString(), qty],
  });
  if (res.rowsAffected) return done("Sale saved.");
  const price = await (await db()).execute("SELECT 1 FROM settings WHERE key = 'price'");
  return fail(price.rows.length ? "That is more chickens than you have left." : "Set the price per chicken first.");
}

async function setSetting(key: "price" | "batch_size", value: number) {
  await (await db()).execute({
    sql: `INSERT INTO settings (key, value) VALUES (?, ?)
          ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
    args: [key, value],
  });
}

export async function setPrice(_: Result, form: FormData): Promise<Result> {
  await requireUser();
  const price = money(form.get("price"));
  if (!price) return fail("Enter a price above zero.");
  await setSetting("price", price);
  return done("Price updated. Past sales keep their old price.");
}

export async function setBatchSize(_: Result, form: FormData): Promise<Result> {
  await requireUser();
  const size = count(form.get("size"));
  if (!size) return fail("Enter a whole number of chickens.");
  await setSetting("batch_size", size);
  return done("Batch size saved.");
}

/** Soft delete: the row stays in the database with who removed it. */
export async function removeEntry(id: number) {
  const user = await requireUser();
  await (await db()).execute({
    sql: "UPDATE entries SET deleted_at = ?, deleted_by = ? WHERE id = ? AND deleted_at IS NULL",
    args: [new Date().toISOString(), user.name, id],
  });
  revalidatePath("/");
}
