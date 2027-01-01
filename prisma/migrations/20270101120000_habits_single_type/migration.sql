DELETE FROM "HabitLog" AS log USING "Habit" AS habit
WHERE log."habitId" = habit."id" AND (habit."kind" = 'AVOID' OR log."value" < habit."target");

ALTER TABLE "Habit" DROP COLUMN "kind", DROP COLUMN "target", DROP COLUMN "step", DROP COLUMN "unit";

ALTER TABLE "HabitLog" DROP COLUMN "value";
