"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Upload } from "lucide-react";
import { Button, ButtonLink, Card, CardHeader, DemoNote, Field, PageHeader, inputClass } from "@/components/ui";
import { CITIES, RETAILER_TYPES } from "@/lib/data";

const documents = ["GST certificate", "Shop photo (with signboard)", "Owner ID proof"];

export default function NewRetailerPage() {
  const [saved, setSaved] = useState(false);

  if (saved) {
    return (
      <Card className="mx-auto mt-6 max-w-lg p-8 text-center">
        <CheckCircle2 className="mx-auto text-emerald-500" size={40} />
        <h1 className="mt-4 text-lg font-semibold text-slate-900">Retailer registered</h1>
        <p className="mt-1 text-sm text-slate-500">
          The shop is now under review. Check the documents, then approve it to issue its unique QR code.
        </p>
        <div className="mt-6 flex justify-center gap-2">
          <ButtonLink href="/admin/retailers" variant="outline">
            Back to retailers
          </ButtonLink>
          <Button onClick={() => setSaved(false)}>Register another</Button>
        </div>
      </Card>
    );
  }

  return (
    <>
      <Link href="/admin/retailers" className="mb-3 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-800">
        <ArrowLeft size={14} /> Retailers
      </Link>
      <PageHeader title="Register retailer" subtitle="Admin enters the shop details. Retailers do not sign up themselves." />

      <form
        onSubmit={(e) => {
          e.preventDefault();
          setSaved(true);
        }}
        className="grid gap-6 xl:grid-cols-[1fr_320px]"
      >
        <div className="space-y-6">
          <Card>
            <CardHeader title="1. Shop details" />
            <div className="grid gap-4 p-5 sm:grid-cols-2">
              <Field label="Shop name">
                <input className={inputClass} placeholder="e.g. Verma Gift Gallery" required />
              </Field>
              <Field label="Owner name">
                <input className={inputClass} placeholder="Owner full name" required />
              </Field>
              <Field label="Mobile number" hint="Used for the retailer's login">
                <div className="flex gap-2">
                  <span className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-500">+91</span>
                  <input className={inputClass} inputMode="numeric" maxLength={10} placeholder="10-digit number" required />
                </div>
              </Field>
              <Field label="Email">
                <input type="email" className={inputClass} placeholder="shop@example.com" />
              </Field>
              <Field label="Retailer type">
                <select className={inputClass} defaultValue="">
                  <option value="" disabled>
                    Choose a type
                  </option>
                  {RETAILER_TYPES.map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
              </Field>
              <Field label="City">
                <select className={inputClass} defaultValue="">
                  <option value="" disabled>
                    Choose a city
                  </option>
                  {CITIES.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </Field>
              <div className="sm:col-span-2">
                <Field label="Shop address">
                  <input className={inputClass} placeholder="Street, area" required />
                </Field>
              </div>
              <Field label="Pincode">
                <input className={inputClass} inputMode="numeric" maxLength={6} placeholder="6 digits" required />
              </Field>
            </div>
          </Card>

          <Card>
            <CardHeader title="2. Documents and tax" subtitle="Checked during approval" />
            <div className="grid gap-4 p-5 sm:grid-cols-2">
              <Field label="GST number (optional)">
                <input className={inputClass} placeholder="23ABCDE1234F1Z5" />
              </Field>
              <Field label="PAN">
                <input className={inputClass} placeholder="ABCDE1234F" required />
              </Field>
              {documents.map((doc) => (
                <Field key={doc} label={doc}>
                  <span className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-slate-300 px-3 py-4 text-sm text-slate-500 hover:bg-slate-50">
                    <Upload size={14} /> Upload
                  </span>
                </Field>
              ))}
              <Field label="UPI ID (for incentives)">
                <input className={inputClass} placeholder="shopname@upi" />
              </Field>
            </div>
          </Card>
        </div>

        <div className="space-y-4 xl:sticky xl:top-8 xl:self-start">
          <Card className="p-5">
            <p className="text-sm font-semibold text-slate-900">After saving</p>
            <ol className="mt-3 list-decimal space-y-2 pl-4 text-sm text-slate-600">
              <li>The shop appears as Under review.</li>
              <li>Check the documents and approve it.</li>
              <li>A unique QR code is issued to the shop.</li>
            </ol>
          </Card>
          <DemoNote>Nothing is saved yet. The API will create the retailer and send login details by SMS.</DemoNote>
          <Button type="submit" className="w-full">
            Save and send for review
          </Button>
        </div>
      </form>
    </>
  );
}
