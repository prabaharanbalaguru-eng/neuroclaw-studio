// src/app/api/auth/register/route.ts
import { NextRequest } from "next/server";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { ok, err, apiHandler } from "@/lib/api";
import { registerSchema, formatZodErrors } from "@/lib/validations";

export const POST = apiHandler(async (req: NextRequest) => {
  const body = await req.json();
  const parsed = registerSchema.safeParse(body);

  if (!parsed.success) {
    return err("Validation failed", 422, formatZodErrors(parsed.error));
  }

  const { name, email, password } = parsed.data;
  const normalizedEmail = email.toLowerCase().trim();

  const existing = await db.user.findUnique({ where: { email: normalizedEmail } });
  if (existing) {
    return err("Email already registered", 409);
  }

  const hashedPassword = await bcrypt.hash(password, 12);

  const user = await db.user.create({
    data: { name, email: normalizedEmail, password: hashedPassword },
    select: { id: true, email: true, name: true, plan: true, createdAt: true },
  });

  // Copy global symbolic rules for the new user
  const globalRules = await db.symbolicRule.findMany({ where: { isGlobal: true } });
  if (globalRules.length > 0) {
    await db.symbolicRule.createMany({
      data: globalRules.map((r) => ({
        name: r.name,
        description: r.description,
        category: r.category,
        code: r.code,
        isActive: r.isActive,
        isGlobal: false,
        userId: user.id,
      })),
    });
  }

  return ok(user, 201);
});
