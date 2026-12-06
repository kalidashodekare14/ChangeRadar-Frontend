import { z } from "zod";

export const createDocumentSchema = z.object({
  title: z.string().trim().min(1, "Title is required.").max(255, "Title must be 255 characters or fewer."),
  description: z
    .string()
    .trim()
    .max(10000, "Description must be 10000 characters or fewer.")
    .optional()
    .or(z.literal("")),
});

export type CreateDocumentFormValues = z.infer<typeof createDocumentSchema>;

export const updateDocumentSchema = z.object({
  title: z.string().trim().min(1, "Title is required.").max(255, "Title must be 255 characters or fewer."),
  description: z
    .string()
    .trim()
    .max(10000, "Description must be 10000 characters or fewer.")
    .optional()
    .or(z.literal("")),
});

export type UpdateDocumentFormValues = z.infer<typeof updateDocumentSchema>;
