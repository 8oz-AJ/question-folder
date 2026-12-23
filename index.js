import { env } from "cloudflare:workers";
import { httpServerHandler } from "cloudflare:node";
import express from "express";
import cors from "cors";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/d1";
import { questions, answers } from "./schema.js";

const db = drizzle(env.DB);

const app = express();
app.use(cors());
app.use(express.json());

app.get("/questions", async (req, res) => {
  const { answered } = req.query;

  if (answered === "false") {
    const list = await db
      .select()
      .from(questions)
      .where(eq(questions.answered, false))
      .all();
    return res.status(200).json(list);
  }

  if (answered === "true") {
    const list = await db
      .select()
      .from(questions)
      .where(eq(questions.answered, true))
      .all();
    return res.status(200).json(list);
  }

  const questionList = await db.select().from(questions).all();
  res.status(200).json(questionList);
});

app.get("/questions/:id", async (req, res) => {
  const id = Number(req.params.id);
  const item = await db
    .select()
    .from(questions)
    .where(eq(questions.id, id))
    .get();

  if (!item) {
    return res.status(404).json({ errorMessage: "Asuult oldsngu" });
  }

  res.status(200).json(item);
});

app.post("/questions", async (req, res) => {
  const { student, question } = req.body ?? {};

  if (!student || !question) {
    return res.status(400).json({ errorMessage: "Name, question required" });
  }

  const newQuestion = await db
    .insert(questions)
    .values({ student, question })
    .returning()
    .get();

  res.status(201).json(newQuestion);
});

app.put("/questions/:id/answered", async (req, res) => {
  const id = Number(req.params.id);

  const updated = await db
    .update(questions)
    .set({ answered: true })
    .where(eq(questions.id, id))
    .returning()
    .get();

  if (!updated) {
    return res.status(404).json({ errorMessage: "Asuult oldsngu" });
  }

  res.status(200).json(updated);
});

app.get("/questions/:id/answers", async (req, res) => {
  const id = Number(req.params.id);

  const item = await db
    .select()
    .from(questions)
    .where(eq(questions.id, id))
    .get();

  if (!item) {
    return res.status(404).json({ errorMessage: "Асуулт олдсонгүй" });
  }

  const rows = await db
    .select({
      id: answers.id,
      question_id: answers.question_id,
      author: answers.author,
      answer: answers.answer,
      question: questions.question,
      student: questions.student,
      answered: questions.answered,
    })
    .from(answers)
    .innerJoin(questions, eq(answers.question_id, questions.id))
    .where(eq(answers.question_id, id))
    .all();

  res.status(200).json(rows);
});

app.post("/questions/:id/answers", async (req, res) => {
  const id = Number(req.params.id);
  const { author, answer } = req.body ?? {};

  if (!author || !answer) {
    return res.status(400).json({ errorMessage: "Name, question required" });
  }

  const item = await db
    .select()
    .from(questions)
    .where(eq(questions.id, id))
    .get();

  if (!item) {
    return res.status(404).json({ errorMessage: "Asuult oldsngu" });
  }

  const results = await db.batch([
    db.insert(answers).values({ question_id: id, author, answer }).returning(),
    db
      .update(questions)
      .set({ answered: true })
      .where(eq(questions.id, id))
      .returning(),
  ]);

  const createdAnswer = results[0][0];
  res.status(201).json(createdAnswer);
});

app.delete("/questions/:id", async (req, res) => {
  const id = Number(req.params.id);

  const item = await db
    .select()
    .from(questions)
    .where(eq(questions.id, id))
    .get();

  if (!item) {
    return res.status(404).json({ errorMessage: "Asuult oldsngu" });
  }

  await db.batch([
    db.delete(answers).where(eq(answers.question_id, id)),
    db.delete(questions).where(eq(questions.id, id)),
  ]);

  res.status(200).json({ deletedId: id });
});

app.listen(3000);
export default httpServerHandler({ port: 3000 });
