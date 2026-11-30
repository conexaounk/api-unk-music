import { z } from "zod";
import { questions, questionValid, type Answers } from "./model";

export const managedIntakeSchema = z
  .object({
    intakeId: z.string().uuid().optional(),
    artistName: z.string().trim().min(2).max(120),
    genre: z.string().trim().min(2).max(120),
    answers: z.record(z.union([z.string().max(4000), z.array(z.string().max(4000)).max(10)])),
    finish: z.boolean(),
  })
  .superRefine((data, ctx) => {
    for (const [key, answer] of Object.entries(data.answers)) {
      const question = questions.find((q) => q.id === key && q.type !== "logo");
      if (!question) {
        ctx.addIssue({ code: "custom", path: ["answers", key], message: "Campo não reconhecido." });
        continue;
      }
      const filled = Array.isArray(answer) ? answer.length > 0 : !!answer.trim();
      if (filled && !questionValid(question, answer))
        ctx.addIssue({
          code: "custom",
          path: ["answers", key],
          message: `Revise: ${question.title}`,
        });
    }
    if (data.finish)
      for (const q of questions.filter((q) => !q.optional)) {
        if (!questionValid(q, data.answers[q.id]))
          ctx.addIssue({
            code: "custom",
            path: ["answers", q.id],
            message: `Preencha: ${q.title}`,
          });
      }
    if (new TextEncoder().encode(JSON.stringify(data.answers)).length > 70000)
      ctx.addIssue({
        code: "custom",
        path: ["answers"],
        message: "As respostas ultrapassam o limite do questionário.",
      });
  });
export type ManagedIntakeInput = z.infer<typeof managedIntakeSchema>;
export const managedAnswers = (answers: Answers) =>
  Object.fromEntries(
    Object.entries(answers).filter(([key]) =>
      questions.some((q) => q.id === key && q.type !== "logo"),
    ),
  );
