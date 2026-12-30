import { z } from "zod";

export const registerPaymentSchema = z.object({
  amount: z
    .string()
    .trim()
    .min(1, "El monto es obligatorio")
    .refine((value) => {
      const parsed = Number(value.replace(",", "."));
      return Number.isFinite(parsed) && parsed > 0;
    }, "El monto debe ser mayor a 0"),
  plan_name: z.string().trim().min(1, "Seleccioná un plan"),
  end_date: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "La fecha de fin es obligatoria"),
});

export type RegisterPaymentFormInput = z.infer<typeof registerPaymentSchema>;
