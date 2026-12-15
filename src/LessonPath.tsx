import { Check, Compass, Crown, Sprout } from "lucide-react";
import { basics, beginnerId } from "../chess/beginner";
import { openings, endgames } from "../chess/learning";
import { Piece, type PieceStyle } from "./Piece";

type Translate = (key: string) => string;

export function LessonPath({
  id,
  choose,
  t,
}: {
  id: number;
  choose: (id: number) => void;
  t: Translate;
}) {
  const stages = [
    { name: "Beginner", icon: Sprout, first: beginnerId },
    { name: "Adventure", icon: Compass, first: openings[0] },
    { name: "Mastery", icon: Crown, first: endgames[0] },
  ];
  const current = id === beginnerId ? 0 : openings.includes(id) ? 1 : 2;
  return (
    <div className="lessonPath" role="group" aria-label={t("Lesson stages")}>
      {stages.map(({ name, icon: Icon, first }, i) => (
        <button
          key={name}
          aria-current={current === i ? "step" : undefined}
          onClick={() => choose(first)}
        >
          <Icon aria-hidden="true" />
          <span>
            {i + 1} · {t(name)}
          </span>
        </button>
      ))}
    </div>
  );
}

export function BeginnerPanel({
  index,
  solved,
  done,
  message,
  failed,
  style,
  select,
  hint,
  advance,
  t,
}: {
  index: number;
  solved: string[];
  done: boolean;
  message?: string;
  failed: boolean;
  style: PieceStyle;
  select: (index: number) => void;
  hint: () => void;
  advance: () => void;
  t: Translate;
}) {
  const lesson = basics[index];
  const last = index === basics.length - 1;
  return (
    <aside>
      <article className="basics">
        <small>
          {t("Beginner")} · {solved.length}/{basics.length} {t("Completed")}
        </small>
        <h2 key={lesson.key}>
          <span className="samplePiece">
            <Piece style={style} type={lesson.piece} color="w" />
          </span>
          {t(lesson.title)}
        </h2>
        <p>{t(lesson.rule)}</p>
        <div className="objective" aria-live="polite">
          <strong key={lesson.key + done}>
            {done ? t("Well played!") : t(lesson.goal)}
          </strong>
          {done && <p>{t(lesson.why)}</p>}
          {message && <p>{t(message)}</p>}
        </div>
        {failed && <small role="alert">{t("Game storage unavailable.")}</small>}
        <div className="row">
          <button onClick={done ? () => select(index) : hint}>
            {t(done ? "Retry" : "Get a hint")}
          </button>
          <button
            className="primary"
            onClick={last ? advance : () => select(index + 1)}
          >
            {t(last ? "Adventure" : "Next lesson")}
          </button>
        </div>
      </article>
      <article className="basicList">
        {basics.map((item, i) => (
          <button
            key={item.key}
            aria-current={i === index ? "step" : undefined}
            onClick={() => select(i)}
          >
            <span>{i + 1}</span>
            {t(item.title)}
            {solved.includes(item.key) && <Check aria-label={t("Completed")} />}
          </button>
        ))}
      </article>
    </aside>
  );
}
