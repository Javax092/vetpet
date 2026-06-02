import crypto from "node:crypto";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { Prisma, UserRole } from "@prisma/client";

import { prisma } from "@/lib/prisma";
import { sessionTtlSeconds, signSessionJwt, verifySessionJwt } from "@/server/auth/token";
import { AppError } from "@/server/errors";

const SESSION_COOKIE = "vetflow_session";

function hashToken(token: string) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

function slugifyWorkspaceName(value: string) {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 50) || "workspace";
}

async function generateBusinessSlug(name: string) {
  const baseSlug = slugifyWorkspaceName(name);

  for (let attempt = 0; attempt < 10; attempt += 1) {
    const candidate = attempt === 0 ? baseSlug : `${baseSlug}-${crypto.randomBytes(3).toString("hex")}`;
    const existing = await prisma.business.findUnique({
      where: { slug: candidate },
      select: { id: true }
    });

    if (!existing) {
      return candidate;
    }
  }

  throw new AppError("Nao foi possivel reservar o identificador do workspace.", 500, false);
}

export async function createSession(user: {
  id: string;
  businessId: string;
  role: string;
}) {
  const opaqueToken = crypto.randomBytes(32).toString("hex");
  const session = await prisma.session.create({
    data: {
      businessId: user.businessId,
      userId: user.id,
      tokenHash: hashToken(opaqueToken),
      expiresAt: new Date(Date.now() + sessionTtlSeconds * 1000),
      ipAddress: (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim(),
      userAgent: (await headers()).get("user-agent")
    }
  });

  const jwt = await signSessionJwt({
    sid: session.id,
    sub: user.id,
    bid: user.businessId,
    role: user.role
  });

  const store = await cookies();
  store.set(SESSION_COOKIE, `${opaqueToken}.${jwt}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: sessionTtlSeconds
  });
}

export async function destroySession() {
  const store = await cookies();
  const raw = store.get(SESSION_COOKIE)?.value;
  if (raw) {
    const [opaqueToken] = raw.split(".");
    if (opaqueToken) {
      await prisma.session.deleteMany({
        where: { tokenHash: hashToken(opaqueToken) }
      });
    }
  }
  await clearSessionCookie();
}

export async function clearSessionCookie() {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}

export async function getSession() {
  const store = await cookies();
  const raw = store.get(SESSION_COOKIE)?.value;
  if (!raw) return null;

  const splitIndex = raw.indexOf(".");
  if (splitIndex === -1) return null;

  const opaqueToken = raw.slice(0, splitIndex);
  const jwt = raw.slice(splitIndex + 1);

  try {
    const payload = await verifySessionJwt(jwt);
    const dbSession = await prisma.session.findUnique({
      where: { id: payload.sid },
      include: {
        user: true,
        business: true
      }
    });

    if (!dbSession || dbSession.expiresAt < new Date() || dbSession.tokenHash !== hashToken(opaqueToken) || !dbSession.user.isActive) {
      return null;
    }

    if (dbSession.user.businessId !== dbSession.businessId || !dbSession.business) {
      return {
        sessionId: dbSession.id,
        user: dbSession.user,
        business: null
      };
    }

    return {
      sessionId: dbSession.id,
      user: dbSession.user,
      business: dbSession.business
    };
  } catch {
    return null;
  }
}

export async function requireUser() {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }

  return session.user;
}

export async function requireBusiness() {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }

  if (!session.business) {
    redirect("/create-workspace");
  }

  return session.business;
}

export async function registerAccount(input: {
  fullName: string;
  email: string;
  passwordHash: string;
  workspaceName: string;
  whatsappPhone?: string;
}) {
  const email = input.email.trim().toLowerCase();
  const workspaceName = input.workspaceName.trim();
  const fullName = input.fullName.trim();
  const whatsappPhone = input.whatsappPhone?.trim() || null;

  const existingUser = await prisma.user.findUnique({
    where: { email },
    select: { id: true }
  });

  if (existingUser) {
    throw new AppError("Ja existe uma conta com este e-mail.", 409);
  }

  let result:
    | {
        business: { id: string };
        user: { id: string; role: UserRole };
      }
    | null = null;

  for (let attempt = 0; attempt < 3 && !result; attempt += 1) {
    const slug = await generateBusinessSlug(workspaceName);

    try {
      result = await prisma.$transaction(async (tx) => {
        const business = await tx.business.create({
          data: {
            name: workspaceName,
            slug,
            whatsappPhone
          },
          select: { id: true }
        });

        const user = await tx.user.create({
          data: {
            businessId: business.id,
            fullName,
            email,
            phone: whatsappPhone,
            passwordHash: input.passwordHash,
            role: UserRole.ADMIN
          },
          select: { id: true, role: true }
        });

        return { business, user };
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        continue;
      }

      throw error;
    }
  }

  if (!result) {
    throw new AppError("Nao foi possivel criar o workspace agora. Tente novamente.", 500, false);
  }

  await createSession({
    id: result.user.id,
    businessId: result.business.id,
    role: result.user.role
  });

  return result;
}

export async function login(email: string, password: string) {
  const user = await prisma.user.findUnique({
    where: { email: email.toLowerCase() },
    include: { business: true }
  });

  if (!user || !user.isActive || !user.businessId) {
    throw new AppError("Credenciais invalidas.", 401);
  }

  const { verifyPassword } = await import("@/server/auth/password");
  const valid = await verifyPassword(password, user.passwordHash);
  if (!valid) {
    throw new AppError("Credenciais invalidas.", 401);
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { lastLoginAt: new Date() }
  });

  await createSession({
    id: user.id,
    businessId: user.businessId,
    role: user.role
  });

  return user;
}

export async function logout() {
  await destroySession();
}
