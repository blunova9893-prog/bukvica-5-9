import { TrainerView } from "@/components/trainer/trainer-view";

export default async function TrainerPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const s = (key: string) => (typeof sp[key] === "string" ? (sp[key] as string) : "");
  const gradeNum = s("grade") ? Number(s("grade")) : null;
  const ids = s("ids") ? s("ids").split(",").filter(Boolean) : [];
  return (
    <TrainerView
      modeParam={s("mode")}
      gradeParam={gradeNum && [6, 7, 8, 9].includes(gradeNum) ? gradeNum : null}
      ruleSlug={s("rule")}
      topicParam={s("topic")}
      mistakesFlag={s("mistakes") === "1"}
      checkFlag={s("check") === "1"}
      idsParam={ids}
    />
  );
}
