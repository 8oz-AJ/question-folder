import { sqliteTable, integer, text } from "drizzle-orm/sqlite-core";

export const questions = sqliteTable("questions", {
  id: integer().primaryKey(),
  student: text().notNull(),
  question: text().notNull(),
  answered: integer({ mode: "boolean" }).notNull().default(false),
});
export const answers = sqliteTable("answers", {
  id: integer().primaryKey(),
  question_id: integer()
    .notNull()
    .references(() => questions.id),
  author: text().notNull(),
  answer: text().notNull(),
});
