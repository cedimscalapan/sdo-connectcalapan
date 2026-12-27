import { Attachment } from "@/lib/records";
import { FileSearch, SearchX, Send } from "lucide-react";
import { useState } from "react";

import { matchPerson, publicTrack, submitDocument } from "@/lib/actions";
import { fmtDateTime } from "@/lib/dates";
import { useApp } from "@/lib/store";
import type { Doc } from "@/lib/types";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { QrCode } from "@/modules/shared/QrCode";
import {
  BigButton,
  EmptyState,
  Field,
  PageHeader,
  Panel,
  StatusPill,
  TextInput,
} from "@/modules/shared/ui";

export function PublicDocuments({ presetTrack }: { presetTrack: string | undefined }) {
  const { s, t, lang, me, run } = useApp();
  const [tab, setTab] = useState("track");
  const [query, setQuery] = useState(presetTrack ?? "");
  const [asked, setAsked] = useState(presetTrack ?? "");
  const result = asked ? publicTrack(s, asked) : null;
  const mine = me ? s.documents.filter((d) => d.personId === me.id) : [];

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [file, setFile] = useState<File>();
  const [error, setError] = useState("");
  const [made, setMade] = useState<Doc | null>(null);
  const known = me ?? (phone || email ? matchPerson(s, phone, email) : null);

  function track(value: string) {
    setQuery(value);
    setAsked(value);
    setTab("track");
  }

  return (
    <div>
      <PageHeader
        title={t("Documents")}
        subtitle={t("Track a document or submit a new one. Files are private.")}
      />
      <Tabs
        value={tab}
        onValueChange={(value) => {
          setTab(value);
          setFile(undefined);
          setError("");
        }}
      >
        <TabsList className="mb-4 grid h-auto w-full grid-cols-2 rounded-xl p-1">
          <TabsTrigger value="track" className="min-h-11 rounded-lg text-base font-bold">
            {t("Track")}
          </TabsTrigger>
          <TabsTrigger value="submit" className="min-h-11 rounded-lg text-base font-bold">
            {t("Submit")}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="track" className="grid gap-4">
          <form
            className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end"
            onSubmit={(e) => {
              e.preventDefault();
              setAsked(query);
            }}
          >
            <Field label={t("Tracking number")} htmlFor="tracking">
              <TextInput
                id="tracking"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="SDOC-2026-IN-000123"
                autoCapitalize="characters"
              />
            </Field>
            <BigButton type="submit">
              <FileSearch aria-hidden /> {t("Track")}
            </BigButton>
          </form>

          {asked && !result && (
            <EmptyState
              icon={SearchX}
              title={t("We could not find that tracking number")}
              text={t("Check the number on your receipt. It looks like SDOC-2026-IN-000123.")}
            />
          )}
          {result && (
            <Panel className="grid gap-2" aria-live="polite">
              <p className="font-mono text-lg font-bold">{result.tracking}</p>
              <div>
                <StatusPill status={result.status} />
              </div>
              <p className="text-lg">
                {t("Current office")}: <strong>{result.office}</strong>
              </p>
              <p className="text-base text-muted-foreground">
                {t("Last update")}: {fmtDateTime(result.updatedAt, lang)}
              </p>
              <p className="text-sm text-muted-foreground">
                {t(
                  "For privacy, the tracker shows only the status and current office, never the content.",
                )}
              </p>
            </Panel>
          )}
          {!asked && mine.length === 0 && (
            <EmptyState icon={FileSearch} title={t("Enter a tracking number to see its status")} />
          )}

          {mine.length > 0 && (
            <Panel>
              <p className="mb-2 text-lg font-bold">{t("My documents")}</p>
              <ul className="grid gap-2">
                {mine.map((d) => (
                  <li key={d.id}>
                    <Attachment doc={d} />
                    <button
                      type="button"
                      onClick={() => track(d.tracking)}
                      className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-xl border-2 border-border p-3 text-left focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring"
                    >
                      <span className="truncate font-mono text-base font-bold">{d.tracking}</span>
                      <StatusPill status={d.status} />
                    </button>
                  </li>
                ))}
              </ul>
            </Panel>
          )}
        </TabsContent>

        <TabsContent value="submit">
          {made ? (
            <Panel className="grid justify-items-center gap-3 text-center">
              <p className="text-lg font-bold">
                {t("Document received. Keep this tracking number.")}
              </p>
              <p className="font-mono text-2xl font-bold text-primary">{made.tracking}</p>
              <QrCode token={made.token} label={t("QR code for {ref}", { ref: made.tracking })} />
              <p className="text-base text-muted-foreground">
                {t("Bring the paper copy to the Records Section and show this code.")}
              </p>
              <div className="flex flex-wrap justify-center gap-3">
                <BigButton onClick={() => track(made.tracking)}>
                  {t("Track this document")}
                </BigButton>
                <BigButton
                  variant="outline"
                  onClick={() => {
                    setMade(null);
                    setSubject("");
                    setFile(undefined);
                  }}
                >
                  {t("Submit another")}
                </BigButton>
              </div>
            </Panel>
          ) : (
            <form
              className="grid gap-4"
              onSubmit={async (e) => {
                e.preventDefault();
                if (file && file.size > 5242880) {
                  setError("Choose a file under 5 MB.");
                  return;
                }
                const doc = await run(
                  "submitDocument",
                  {
                    name: known?.name ?? name,
                    phone: known?.phone ?? phone,
                    email: known?.email ?? email,
                    subject,
                    fileName: file?.name ?? "",
                  },
                  file,
                );
                if (doc) {
                  setMade(doc);
                  setError("");
                } else
                  setError(
                    t(
                      "Please enter your name, a phone number or email, and what the document is about.",
                    ),
                  );
              }}
            >
              <Panel className="grid gap-4">
                {me ? (
                  <p className="text-base">
                    <strong>{t("Using your saved details")}</strong>
                    <br />
                    {me.name} · {me.phone}
                  </p>
                ) : (
                  <>
                    <Field label={t("Mobile number")} htmlFor="d-phone">
                      <TextInput
                        id="d-phone"
                        type="tel"
                        inputMode="tel"
                        autoComplete="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="09XX XXX XXXX"
                      />
                    </Field>
                    {known ? (
                      <p className="rounded-xl bg-success p-3 text-base font-bold text-success-foreground">
                        {t(
                          "Welcome back! We already have your details, so there is nothing more to type.",
                        )}
                      </p>
                    ) : (
                      <>
                        <Field label={t("Full name")} htmlFor="d-name">
                          <TextInput
                            id="d-name"
                            autoComplete="name"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                          />
                        </Field>
                        <Field label={t("Email (optional)")} htmlFor="d-email">
                          <TextInput
                            id="d-email"
                            type="email"
                            autoComplete="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                          />
                        </Field>
                      </>
                    )}
                  </>
                )}
                <Field label={t("What is the document about?")} htmlFor="d-subject">
                  <TextInput
                    id="d-subject"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder={t("e.g. Request for service record")}
                  />
                </Field>
                <Field
                  label={t("File (optional)")}
                  htmlFor="d-file"
                  hint={t("PDF, PNG or JPEG, up to 5 MB.")}
                >
                  <input
                    id="d-file"
                    type="file"
                    accept="application/pdf,image/jpeg,image/png"
                    className="block w-full rounded-xl border border-dashed border-input bg-muted p-2 text-sm file:mr-3 file:rounded-lg file:border file:border-border file:bg-card file:px-3 file:py-2 file:font-semibold file:text-primary"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (
                        f &&
                        (f.size > 5242880 ||
                          !f.size ||
                          !["application/pdf", "image/jpeg", "image/png"].includes(f.type))
                      ) {
                        e.target.value = "";
                        setFile(undefined);
                        setError("Choose a PDF, PNG or JPEG up to 5 MB.");
                        return;
                      }
                      setError("");
                      setFile(f);
                    }}
                  />
                </Field>
              </Panel>
              {error && (
                <p
                  role="alert"
                  className="rounded-xl bg-destructive p-3 text-base font-bold text-destructive-foreground"
                >
                  {error}
                </p>
              )}
              <BigButton type="submit">
                <Send aria-hidden /> {t("Submit document")}
              </BigButton>
            </form>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
