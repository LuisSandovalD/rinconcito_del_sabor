import { z } from "zod";

export const passwordChangeSchema = z.strictObject({
  currentPassword: z.string().min(1).max(128),
  newPassword: z.string().min(12, "Usa al menos 12 caracteres.").max(128).regex(/[A-Z]/, "Incluye una mayúscula.").regex(/[0-9]/, "Incluye un número."),
  confirmPassword: z.string().min(1).max(128)
}).refine(input => input.newPassword === input.confirmPassword, { path: ["confirmPassword"], message: "Las contraseñas no coinciden." })
  .refine(input => input.currentPassword !== input.newPassword, { path: ["newPassword"], message: "La nueva contraseña debe ser diferente." });

export type StaffProfile = {
  id: string;
  firstName: string;
  lastName: string;
  phone: string | null;
  email: string;
  avatarUrl: string | null;
  roles: string[];
  permissions: string[];
  status: string;
  createdAt: string;
  updatedAt: string;
  lastLoginAt: string | null;
};

export const profileInputSchema = z.strictObject({
  firstName: z.string().trim().min(2).max(80),
  lastName: z.string().trim().min(2).max(80),
  phone: z.string().trim().regex(/^\+?[0-9 ()-]{6,25}$/, "Ingresa un teléfono válido.").refine(value => { const digits = value.replace(/\D/g, "").length; return digits >= 6 && digits <= 15; }, "Ingresa entre 6 y 15 dígitos.").nullable().optional(),
  avatarUrl: z.url().refine(value => { try { const url = new URL(value); return url.protocol === "https:" && url.hostname === "res.cloudinary.com" && !url.username && !url.password && !url.port; } catch { return false; } }, "Imagen no válida").nullable()
});
