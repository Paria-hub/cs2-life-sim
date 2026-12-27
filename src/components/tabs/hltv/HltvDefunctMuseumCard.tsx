import type { LangCode } from "../../../types/game";
import { pickLang } from "../../../i18n/uiText";
import { TeamLogo } from "../../TeamLogo";

export interface DefunctOrgEntry {
  name: string;
  country: string;
  activeFrom: number;
  activeTo: number;
  successor?: string;
  note: string;
}

interface Props {
  year: number;
  defunctOrgs: ReadonlyArray<DefunctOrgEntry>;
  lang: LangCode;
}

export function HltvDefunctMuseumCard({ year, defunctOrgs, lang }: Props) {
  if (defunctOrgs.length === 0) return null;
  return (
    <div className="card">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10, flexWrap: "wrap", gap: 6 }}>
        <div>
          <h3 style={{ margin: 0 }}>
            🏛️{" "}
            {pickLang(lang, {
              fr: `Musée des Équipes Disparues (${year})`,
              en: `Defunct Orgs Museum (${year})`,
              es: `Museo de Equipos Desaparecidos (${year})`,
              pt: `Museu de Organizações Extintas (${year})`,
              ru: `Музей исчезнувших клубов (${year})`,
              de: `Museum aufgelöster Orgs (${year})`
            })}
          </h3>
          <div className="muted" style={{ fontSize: 12 }}>
            {pickLang(lang, {
              fr: `Organisations historiques fermées ou rebrandées avant ${year}.`,
              en: `Historic organizations closed or rebranded before ${year}.`,
              es: `Organizaciones históricas cerradas o renombradas antes de ${year}.`,
              pt: `Organizações históricas fechadas ou renomeadas antes de ${year}.`,
              ru: `Исторические организации, закрытые или сменившие название до ${year}.`,
              de: `Historische Organisationen, die vor ${year} geschlossen oder umbenannt wurden.`
            })}
          </div>
        </div>
        <span className="tag">
          {defunctOrgs.length}{" "}
          {pickLang(lang, { fr: "archives", en: "archives", es: "archivos", pt: "arquivos", ru: "архив", de: "Archive" })}
        </span>
      </div>
      <div className="grid-auto">
        {defunctOrgs.map((org) => (
          <div key={org.name} className="schedule-box" style={{ marginBottom: 0, display: "flex", gap: 10, alignItems: "flex-start" }}>
            <TeamLogo teamName={org.name} size={34} year={org.activeTo} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                <strong>{org.country} {org.name}</strong>
                <span className="tag">{org.activeFrom}–{org.activeTo}</span>
                {org.successor && <span className="tag tag-gold">→ {org.successor}</span>}
              </div>
              <div className="muted" style={{ fontSize: 11.5, marginTop: 3 }}>{org.note}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
