import { request } from "@/lib/records";
import { useEffect } from "react";
import { Link } from "@tanstack/react-router";
import { Clock, HeartHandshake, SearchX } from "lucide-react";
import { useState } from "react";

import { officeName, submitSurvey, surveyGate } from "@/lib/actions";
import { useApp } from "@/lib/store";
import {
  BigButton,
  EmptyState,
  Field,
  PageHeader,
  Panel,
  TextArea,
  TextInput,
} from "@/modules/shared/ui";

const FACES = [
  { rating: 1, emoji: "😞", label: "Very poor" },
  { rating: 2, emoji: "🙁", label: "Poor" },
  { rating: 3, emoji: "😐", label: "Okay" },
  { rating: 4, emoji: "🙂", label: "Good" },
  { rating: 5, emoji: "😄", label: "Excellent" },
];

/** Three questions, shown only after service is marked complete. */
export function SurveyScreen({
  presetToken,
  kiosk,
}: {
  presetToken: string | undefined;
  kiosk: boolean;
}) {
  const { s, t, me, run } = useApp();
  const [token, setToken] = useState(presetToken ?? "");
  const [typed, setTyped] = useState("");
  const [rating, setRating] = useState(0);
  const [aware, setAware] = useState<boolean | null>(null);
  const [comment, setComment] = useState("");
  const [sent, setSent] = useState<number | null>(null);

  const [remote, lookup] = useState<{
    token: string;
    gate: string;
    visit: { officeId: string } | null;
  }>();
  useEffect(() => {
    let live = true;
    if (token)
      request("surveyGate", [token])
        .then((r) => {
          if (live) lookup({ ...r.result, token });
        })
        .catch(() => {
          if (live) lookup({ token, gate: "not_found", visit: null });
        });
    return () => {
      live = false;
    };
  }, [token]);
  const { gate, visit } = remote?.token === token ? remote : surveyGate(s, token);
  const mine = me
    ? s.visits.filter((v) => v.personId === me.id && v.status === "complete" && !v.surveyDone)
    : [];

  function reset() {
    setToken("");
    setTyped("");
    setRating(0);
    setAware(null);
    setComment("");
    setSent(null);
  }

  const header = (
    <PageHeader
      title={t("Tell us how we did")}
      subtitle={t("3 short questions. Your answers help us serve you better.")}
      back={!kiosk}
    />
  );

  if (sent !== null) {
    return (
      <div>
        {header}
        <EmptyState
          icon={HeartHandshake}
          title={t("Thank you for your feedback!")}
          text={
            sent <= 2
              ? t("We are sorry about your experience. The office head will follow up on it.")
              : t("Your answers were saved.")
          }
        >
          {kiosk ? (
            <BigButton className="mt-2" onClick={reset}>
              {t("Next visitor")}
            </BigButton>
          ) : (
            <BigButton asChild className="mt-2">
              <Link to="/">{t("Done")}</Link>
            </BigButton>
          )}
        </EmptyState>
      </div>
    );
  }

  if (!token) {
    return (
      <div>
        {header}
        {mine.length > 0 && (
          <Panel className="mb-4 grid gap-2">
            <p className="text-base font-bold">{t("Your finished visits")}</p>
            {mine.map((v) => (
              <BigButton key={v.id} onClick={() => setToken(v.token)}>
                {t("Rate {office}", { office: officeName(s, v.officeId) })}
              </BigButton>
            ))}
          </Panel>
        )}
        <form
          className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end"
          onSubmit={(e) => {
            e.preventDefault();
            setToken(typed.trim().toUpperCase());
          }}
        >
          <Field
            label={t("Scan or type the code on your visitor pass")}
            htmlFor="survey-code"
            hint={t("The code looks like ABCD-EFGH-JKLM.")}
          >
            <TextInput
              id="survey-code"
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              autoCapitalize="characters"
            />
          </Field>
          <BigButton type="submit" disabled={!typed.trim()}>
            {t("Start survey")}
          </BigButton>
        </form>
        {kiosk && (
          <p className="mt-6 text-base">
            <Link to="/" className="font-bold text-primary underline underline-offset-4">
              {t("Exit kiosk")}
            </Link>
          </p>
        )}
      </div>
    );
  }

  if (gate !== "ok" || !visit) {
    const info =
      gate === "not_found"
        ? {
            icon: SearchX,
            title: t("We could not find that code"),
            text: t("Check the code on your visitor pass and try again."),
          }
        : gate === "not_complete"
          ? {
              icon: Clock,
              title: t("The survey opens after your service is complete"),
              text: t("Please come back once the office marks your service complete."),
            }
          : {
              icon: HeartHandshake,
              title: t("You already answered this survey"),
              text: t("Thank you for your feedback!"),
            };
    return (
      <div>
        {header}
        <EmptyState icon={info.icon} title={info.title} text={info.text}>
          <BigButton className="mt-2" variant="outline" onClick={reset}>
            {t("Try another code")}
          </BigButton>
        </EmptyState>
      </div>
    );
  }

  return (
    <div>
      {header}
      <form
        className="grid gap-4"
        onSubmit={async (e) => {
          e.preventDefault();
          if (rating === 0 || aware === null) return;
          const result = await run("submitSurvey", { token, rating, ccAware: aware, comment });
          if (result === "ok") setSent(rating);
        }}
      >
        <Panel className="bg-secondary text-secondary-foreground">
          <p className="text-lg font-bold">{officeName(s, visit.officeId)}</p>
        </Panel>
        <Panel>
          <fieldset>
            <legend className="mb-2 text-lg font-bold">1. {t("How was the service?")}</legend>
            <div className="grid grid-cols-5 gap-2">
              {FACES.map((f) => (
                <button
                  key={f.rating}
                  type="button"
                  aria-pressed={rating === f.rating}
                  aria-label={`${f.rating}: ${t(f.label)}`}
                  onClick={() => setRating(f.rating)}
                  className="flex min-h-20 flex-col items-center justify-center rounded-xl border-2 border-border bg-card focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring aria-pressed:border-accent-foreground aria-pressed:bg-accent"
                >
                  <span className={kiosk ? "text-5xl" : "text-4xl"} aria-hidden>
                    {f.emoji}
                  </span>
                  <span className="mt-1 text-sm font-bold">{t(f.label)}</span>
                </button>
              ))}
            </div>
          </fieldset>
        </Panel>
        <Panel>
          <fieldset>
            <legend className="mb-2 text-lg font-bold">
              2. {t("Do you know about the Citizen's Charter?")}
            </legend>
            <div className="grid grid-cols-2 gap-2">
              {[true, false].map((v) => (
                <button
                  key={String(v)}
                  type="button"
                  aria-pressed={aware === v}
                  onClick={() => setAware(v)}
                  className="min-h-14 rounded-xl border-2 border-border bg-card text-lg font-bold focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring aria-pressed:border-accent-foreground aria-pressed:bg-accent aria-pressed:text-accent-foreground"
                >
                  {v ? t("Yes") : t("No")}
                </button>
              ))}
            </div>
          </fieldset>
        </Panel>
        <Panel>
          <Field label={`3. ${t("Any comment or suggestion? (optional)")}`} htmlFor="comment">
            <TextArea id="comment" value={comment} onChange={(e) => setComment(e.target.value)} />
          </Field>
        </Panel>
        <BigButton type="submit" disabled={rating === 0 || aware === null}>
          {t("Send my answers")}
        </BigButton>
      </form>
    </div>
  );
}
