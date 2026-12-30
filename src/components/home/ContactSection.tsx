"use client";

import { FormEvent, useState } from "react";
import { toast } from "sonner";

const CONTACT_PHONE = "+880 1712-345678";
const CONTACT_EMAIL = "support@pulsebridge.org";

export function ContactSection() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [sent, setSent] = useState(false);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) {
      toast.error("Message not sent", {
        description: "Please fill in your name, email, and message.",
      });
      return;
    }

    setSent(true);
    setName("");
    setEmail("");
    setMessage("");
    toast.success("Message received", {
      description:
        "Thanks for reaching out. The PulseBridge team will follow up soon.",
    });
  }

  return (
    <section
      id="contact"
      className="border-t border-slate-200 bg-white py-12"
    >
      <div className="mx-auto grid max-w-6xl gap-8 px-4 lg:grid-cols-2">
        <div className="space-y-4">
          <p className="text-xs font-semibold uppercase tracking-widest text-rose-600">
            Contact Us
          </p>
          <h2 className="text-2xl font-bold text-slate-950">
            Need help coordinating a request?
          </h2>
          <p className="max-w-lg text-sm leading-relaxed text-slate-600">
            Reach the PulseBridge coordination desk for assistance with donor
            accounts, hospital appeals, or urgent dispatch questions. For
            life-threatening emergencies, contact the nearest hospital blood
            bank directly.
          </p>
          <div className="space-y-2 rounded-2xl border border-slate-200 bg-slate-50 p-5 text-sm">
            <p className="font-semibold text-slate-900">Coordination desk</p>
            <p className="text-slate-600">
              Phone:{" "}
              <a
                href={`tel:${CONTACT_PHONE.replace(/[^+\d]/g, "")}`}
                className="font-semibold text-rose-600 hover:underline"
              >
                {CONTACT_PHONE}
              </a>
            </p>
            <p className="text-slate-600">
              Email:{" "}
              <a
                href={`mailto:${CONTACT_EMAIL}`}
                className="font-semibold text-rose-600 hover:underline"
              >
                {CONTACT_EMAIL}
              </a>
            </p>
            <p className="text-xs text-slate-500">
              Support hours: 8:00 AM – 10:00 PM (BST), every day.
            </p>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50 p-5 sm:p-6"
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label
                htmlFor="contact-name"
                className="text-xs font-semibold uppercase tracking-wide text-slate-600"
              >
                Your name
              </label>
              <input
                id="contact-name"
                type="text"
                required
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Full name"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-rose-500 focus:ring-4 focus:ring-rose-500/10"
              />
            </div>
            <div className="space-y-1.5">
              <label
                htmlFor="contact-email"
                className="text-xs font-semibold uppercase tracking-wide text-slate-600"
              >
                Email
              </label>
              <input
                id="contact-email"
                type="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="name@example.com"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-rose-500 focus:ring-4 focus:ring-rose-500/10"
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <label
              htmlFor="contact-message"
              className="text-xs font-semibold uppercase tracking-wide text-slate-600"
            >
              Message
            </label>
            <textarea
              id="contact-message"
              rows={4}
              required
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              placeholder="How can we help?"
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-rose-500 focus:ring-4 focus:ring-rose-500/10"
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="submit"
              className="rounded-xl bg-rose-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-rose-700"
            >
              Send message
            </button>
            {sent && (
              <p role="status" className="text-xs font-medium text-emerald-700">
                Thanks! Your message has been captured.
              </p>
            )}
          </div>
        </form>
      </div>
    </section>
  );
}
