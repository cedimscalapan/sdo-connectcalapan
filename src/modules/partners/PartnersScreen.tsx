import { Handshake, Send } from "lucide-react";
import { useState } from "react";

import { proposePartner, publicPartners } from "@/lib/actions";
import { flags } from "@/lib/flags";
import { useApp } from "@/lib/store";
import {
  BigButton,
  EmptyState,
  Field,
  PageHeader,
  Panel,
  Pill,
  SelectInput,
  TextArea,
  TextInput,
} from "@/modules/shared/ui";

const SECTORS = [
  "Private business",
  "Non-government organization",
  "Cooperative",
  "Alumni group",
  "Government agency",
  "Other",
];

export function PartnersScreen() {
  const { s, t, run } = useApp();
  const list = publicPartners(s);
  const [name, setName] = useState("");
  const [sector, setSector] = useState(SECTORS[0] ?? "Other");
  const [project, setProject] = useState("");
  const [received, setReceived] = useState("");
  const [contact, setContact] = useState("");
  const [sent, setSent] = useState(false);

  if (!flags.partners) {
    return (
      <div>
        <PageHeader title={t("Partners")} />
        <EmptyState icon={Handshake} title={t("Partner pages are switched off")} />
      </div>
    );
  }

  return (
    <div className="grid gap-4">
      <PageHeader
        title={t("Partners")}
        subtitle={t("Groups that work with SDO Calapan for our schools.")}
      />
      {list.length === 0 && (
        <EmptyState
          icon={Handshake}
          title={t("No partner projects to show yet")}
          text={t("Approved projects will appear here.")}
        />
      )}
      <ul className="grid gap-3 sm:grid-cols-2">
        {list.map((p) => (
          <li key={p.id}>
            <Panel className="grid h-full content-start gap-2">
              <div>
                <h2 className="text-xl font-bold">{p.name}</h2>
                <Pill tone="info">{t(p.sector)}</Pill>
              </div>
              <p className="text-base font-bold text-primary">{p.project}</p>
              <p className="text-base">
                <strong>{t("Support received")}:</strong> {p.received}
              </p>
              <p className="text-base">
                <strong>{t("Support provided")}:</strong> {p.provided}
              </p>
            </Panel>
          </li>
        ))}
      </ul>

      <Panel>
        <h2 className="text-2xl font-bold">{t("Propose a collaboration")}</h2>
        <p className="mb-3 text-base text-muted-foreground">
          {t(
            "Nothing is shown to the public until the division approves it. Please do not include learners' photos or personal data.",
          )}
        </p>
        {sent ? (
          <EmptyState
            icon={Handshake}
            title={t("Thank you! Your proposal was sent.")}
            text={t("The Partnership Focal will review it and contact you.")}
          >
            <BigButton
              variant="outline"
              className="mt-2"
              onClick={() => {
                setSent(false);
                setName("");
                setProject("");
                setReceived("");
                setContact("");
              }}
            >
              {t("Send another proposal")}
            </BigButton>
          </EmptyState>
        ) : (
          <form
            className="grid gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              if (
                run((state, ctx) =>
                  proposePartner(state, { name, sector, project, received, contact }, ctx),
                )
              )
                setSent(true);
            }}
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={t("Organization name")} htmlFor="p-name">
                <TextInput
                  id="p-name"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </Field>
              <Field label={t("Kind of organization")} htmlFor="p-sector">
                <SelectInput
                  id="p-sector"
                  value={sector}
                  onChange={(e) => setSector(e.target.value)}
                >
                  {SECTORS.map((x) => (
                    <option key={x} value={x}>
                      {t(x)}
                    </option>
                  ))}
                </SelectInput>
              </Field>
            </div>
            <Field label={t("What project do you propose?")} htmlFor="p-project">
              <TextArea
                id="p-project"
                required
                value={project}
                onChange={(e) => setProject(e.target.value)}
              />
            </Field>
            <Field label={t("What support can you give?")} htmlFor="p-received">
              <TextInput
                id="p-received"
                value={received}
                onChange={(e) => setReceived(e.target.value)}
              />
            </Field>
            <Field
              label={t("Contact number or email")}
              htmlFor="p-contact"
              hint={t("Seen only by the division, never shown publicly.")}
            >
              <TextInput
                id="p-contact"
                required
                value={contact}
                onChange={(e) => setContact(e.target.value)}
              />
            </Field>
            <BigButton type="submit">
              <Send aria-hidden /> {t("Send proposal")}
            </BigButton>
          </form>
        )}
      </Panel>
    </div>
  );
}
