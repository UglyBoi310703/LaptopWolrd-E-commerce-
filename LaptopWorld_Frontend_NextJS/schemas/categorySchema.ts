import { z } from "zod";

export const categorySchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, { message: "Tên danh mục phải có ít nhất 2 ký tự" })
    .max(100, { message: "Tên danh mục không được vượt quá 100 ký tự" }),
  slug: z
    .string()
    .trim()
    .min(2, { message: "Slug phải có ít nhất 2 ký tự" })
    .max(100, { message: "Slug không được vượt quá 100 ký tự" })
    .regex(/^[a-z0-9-]+$/, {
      message: "Slug chỉ được chứa chữ thường, số và dấu gạch ngang",
    }),
  description: z
    .string()
    .trim()
    .max(500, { message: "Mô tả không được vượt quá 500 ký tự" })
    .optional(),
  status: z.enum(["active", "inactive"], {
    required_error: "Vui lòng chọn trạng thái",
  }),
});

export type CategoryFormData = z.infer<typeof categorySchema>;
