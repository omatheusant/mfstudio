import * as z from "zod";

export const createStaffMemberSchema = z.object({
  full_name: z.string().trim().min(2, { error: "Informe o nome completo." }),
  email: z.email({ error: "Informe um e-mail válido." }).trim(),
  password: z.string().min(8, { error: "A senha deve ter pelo menos 8 caracteres." }),
});

export type CreateStaffMemberInput = z.infer<typeof createStaffMemberSchema>;
