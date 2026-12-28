"use client";

import { useActionState, useState, useTransition } from "react";
import { signIn, signOut } from "next-auth/react";
import { addCost, addSale, removeEntry, setBatchSize, setPrice, type Result } from "@/app/actions";

function Note({ state }: { state: Result }) {
  return state ? <p role="status" className={state.ok ? "note" : "note bad"}>{state.message}</p> : null;
}

export function RecordPanel({ price }: { price: number | null }) {
  const [tab, setTab] = useState<"sale" | "cost">("sale");
  const [qty, setQty] = useState("");
  const [sale, saleAction, selling] = useActionState(addSale, null);
  const [cost, costAction, costing] = useActionState(addCost, null);
  const total = price && Number(qty) > 0 ? (price * Number(qty)) / 100 : null;

  return (
    <>
      <div className="head">
        <h2>Record</h2>
        <div className="toggle">
          {(["sale", "cost"] as const).map((t) => (
            <button key={t} type="button" className={tab === t ? "on" : ""} onClick={() => setTab(t)}>
              {t === "sale" ? "Sale" : "Cost"}
            </button>
          ))}
        </div>
      </div>

      {tab === "sale" ? (
        <form action={(f) => { saleAction(f); setQty(""); }}>
          <label>Number of chickens sold
            <input name="quantity" type="number" inputMode="numeric" min={1} step={1} required value={qty} onChange={(e) => setQty(e.target.value)} />
          </label>
          <p className="hint">{total ? `Total: MK ${total.toLocaleString("en-US")}` : price ? `MK ${(price / 100).toLocaleString("en-US")} each` : "Set the price below first."}</p>
          <button className="lime" disabled={selling}>{selling ? "Saving…" : "Save sale"}</button>
          <Note state={sale} />
        </form>
      ) : (
        <form action={costAction}>
          <label>Description<input name="description" maxLength={200} required placeholder="e.g. Feed, 50 kg bag" /></label>
          <label>Amount (MK)<input name="amount" inputMode="decimal" required /></label>
          <button className="lime" disabled={costing}>{costing ? "Saving…" : "Save cost"}</button>
          <Note state={cost} />
        </form>
      )}
    </>
  );
}

export function Settings({ price, batchSize }: { price: number | null; batchSize: number | null }) {
  const [p, priceAction, savingP] = useActionState(setPrice, null);
  const [b, batchAction, savingB] = useActionState(setBatchSize, null);
  return (
    <div className="settings">
      <form action={priceAction}>
        <label>Price per chicken (MK)
          <span className="row">
            <input key={price} name="price" inputMode="decimal" required defaultValue={price ? price / 100 : ""} />
            <button disabled={savingP}>Update</button>
          </span>
        </label>
        <Note state={p} />
      </form>
      <form action={batchAction}>
        <label>Chickens bought in this batch
          <span className="row">
            <input key={batchSize} name="size" type="number" inputMode="numeric" min={1} required defaultValue={batchSize ?? ""} />
            <button disabled={savingB}>Save</button>
          </span>
        </label>
        <Note state={b} />
      </form>
    </div>
  );
}

export function RemoveButton({ id }: { id: number }) {
  const [pending, start] = useTransition();
  return (
    <button
      className="remove" aria-label="Remove entry" disabled={pending}
      onClick={() => confirm("Remove this entry?") && start(() => removeEntry(id))}
    >×</button>
  );
}

export const SignInButton = () => <button className="lime" onClick={() => signIn("google", { callbackUrl: "/" })}>Continue with Google</button>;
export const SignOutButton = () => <button className="pill" onClick={() => signOut({ callbackUrl: "/login" })}>Sign out</button>;
