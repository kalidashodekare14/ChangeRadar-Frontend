import { z } from "zod";

export const createComparisonSchema = z
  .object({
    documentId: z.string().min(1, "Document is required."),
    sourceVersionId: z.string().min(1, "Source version is required."),
    targetVersionId: z.string().min(1, "Target version is required."),
    ignoreWhitespace: z.boolean().default(false),
    ignoreCase: z.boolean().default(false),
  })
  .refine((v) => v.sourceVersionId !== v.targetVersionId, {
    message: "Source and target versions must be different.",
    path: ["targetVersionId"],
  });

export type CreateComparisonFormValues = z.infer<typeof createComparisonSchema>;
