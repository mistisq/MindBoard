import { basics, beginnerId } from "../chess/beginner";
import { lessonTasks } from "../chess/lessonTasks";
import { lessonIds } from "../chess/learning";

export type LessonProgress = {
  id: number;
  updatedAt: number;
  solved: string[];
};
type Progress = Partial<Record<number, LessonProgress>>;
const storageKey = (id: number) => "mistichess.lesson." + id;

export function readProgress(): Progress {
  const progress: Progress = {};
  for (const id of [beginnerId, ...lessonIds]) {
    try {
      const record = JSON.parse(localStorage.getItem(storageKey(id)) ?? "null");
      if (
        record?.id !== id ||
        !Number.isFinite(record.updatedAt) ||
        !Array.isArray(record.solved)
      )
        continue;
      const solved = (id === beginnerId ? basics : lessonTasks(id))
        .map((task) => task.key)
        .filter((key) => record.solved.includes(key));
      progress[id] = { id, updatedAt: record.updatedAt, solved };
    } catch {
      // A corrupt record or unavailable storage must not block practice.
    }
  }
  return progress;
}

export function solve(
  progress: Progress,
  id: number,
  key: string,
): LessonProgress {
  const previous = progress[id];
  if (previous?.solved.includes(key)) return previous;
  return {
    id,
    updatedAt: Date.now(),
    solved: [...(previous?.solved ?? []), key],
  };
}

export function saveProgress(record: LessonProgress) {
  try {
    localStorage.setItem(storageKey(record.id), JSON.stringify(record));
    return true;
  } catch {
    return false;
  }
}
