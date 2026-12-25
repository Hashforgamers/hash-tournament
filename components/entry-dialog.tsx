"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FieldError } from "@/components/ui/field-error";
import { ApiError } from "@/lib/http";
import { area, caption, input as field } from "@/components/ui";
import type { EntryInput, Registration } from "@/lib/types";
import { emailError, phoneError, sanitizePhoneInput } from "@/lib/validation";


export function EntryDialog({ entry, solo, fee, maxPlayers, onClose, onSave, onSaved }: {
  entry: Registration | null; solo: boolean; fee: boolean; maxPlayers: number;
  onClose: () => void; onSave: (values: EntryInput) => Promise<unknown>; onSaved: () => void;
}) {
  // Players with a Hash account cannot be edited here; `players` lists them with the typed names.
  const online = entry?.source === "online";
  const [name, setName] = useState(entry?.team_name || "");
  const [contact, setContact] = useState(entry?.contact_name || "");
  const [phone, setPhone] = useState(entry?.contact_phone || "");
  const [email, setEmail] = useState(entry?.contact_email || "");
  const [players, setPlayers] = useState((entry?.players || []).join("\n"));
  const [notes, setNotes] = useState(entry?.notes || "");
  const [paid, setPaid] = useState(false);
  const [here, setHere] = useState(true);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    const bad = phone !== (entry?.contact_phone || "") ? phoneError(phone, { required: false }) : null;
    if (!name.trim()) return setErrors({ team_name: solo ? "Enter the player's name" : "Enter the team's name" });
    if (bad) return setErrors({ contact_phone: bad });
    const badEmail = email.trim() ? emailError(email.trim()) : null;
    if (badEmail) return setErrors({ contact_email: badEmail });
    setSaving(true);
    setErrors({});
    try {
      await onSave({
        team_name: name.trim(), contact_name: contact.trim(), contact_phone: phone.trim(), contact_email: email.trim(), notes: notes.trim(),
        ...(online || solo ? {} : { players: players.split(/[\n,]/).map((p) => p.trim()).filter(Boolean) }),
        ...(entry ? {} : { paid, checked_in: here }),
      });
      onClose();
      onSaved();
    } catch (cause) {
      const at = cause instanceof ApiError ? (cause.details as { field?: string } | null)?.field : undefined;
      setErrors({ [at || "form"]: cause instanceof Error ? cause.message : "Could not save. Try again." });
      setSaving(false);
    }
  };

  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="max-w-md" aria-describedby={undefined}>
        <DialogHeader><DialogTitle>{entry ? "Edit entry" : solo ? "Add walk-in player" : "Add walk-in team"}</DialogTitle></DialogHeader>
        <form onSubmit={submit} className="space-y-3">
          <div>
            <label className={caption} htmlFor="e-name">{solo ? "Player name" : "Team name"}</label>
            <input id="e-name" autoFocus className={field} maxLength={120} value={name} onChange={(e) => setName(e.target.value)} />
            <FieldError message={errors.team_name} className="mt-1" />
          </div>
          {!solo && !online && (
            <div>
              <label className={caption} htmlFor="e-players">Players, one on each line (up to {maxPlayers})</label>
              <textarea id="e-players" rows={Math.min(5, maxPlayers)} className={area} value={players} onChange={(e) => setPlayers(e.target.value)} />
              <FieldError message={errors.players} className="mt-1" />
            </div>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            {!solo && <div>
              <label className={caption} htmlFor="e-contact">Captain</label>
              <input id="e-contact" className={field} maxLength={120} value={contact} onChange={(e) => setContact(e.target.value)} />
              <FieldError message={errors.contact_name} className="mt-1" />
            </div>}
            <div>
              <label className={caption} htmlFor="e-phone">Mobile number</label>
              <input id="e-phone" type="tel" className={field} value={phone} onChange={(e) => setPhone(sanitizePhoneInput(e.target.value))} />
              <FieldError message={errors.contact_phone} className="mt-1" />
            </div>
          </div>
          <div>
            <label className={caption} htmlFor="e-email">Email for the passes</label>
            <input id="e-email" type="email" className={field} maxLength={254} value={email} onChange={(e) => setEmail(e.target.value)} />
            <FieldError message={errors.contact_email} className="mt-1" />
          </div>
          <div>
            <label className={caption} htmlFor="e-notes">Note for staff</label>
            <input id="e-notes" className={field} maxLength={500} value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
          {!entry && (
            <div className="flex flex-wrap gap-4 text-sm text-foreground">
              <label className="flex items-center gap-2"><input type="checkbox" checked={here} onChange={(e) => setHere(e.target.checked)} />They are here</label>
              {fee && <label className="flex items-center gap-2"><input type="checkbox" checked={paid} onChange={(e) => setPaid(e.target.checked)} />Entry fee paid</label>}
            </div>
          )}
          <FieldError message={errors.form} />
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={saving}>{!entry && <Plus />}{saving ? "Saving…" : entry ? "Save" : "Add"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
