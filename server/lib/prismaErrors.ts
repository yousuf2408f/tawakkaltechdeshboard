import { Prisma } from '@prisma/client';
import type { Response } from 'express';

function prismaMessage(err: Prisma.PrismaClientKnownRequestError): string {
  switch (err.code) {
    case 'P2002': {
      const field = (err.meta?.target as string[] | undefined)?.join(', ') ?? 'field';
      return `A record with this ${field} already exists`;
    }
    case 'P2003':
      return 'Related record not found';
    case 'P2021':
      return 'Database tables are missing. Run migrations and seed the database.';
    case 'P2025':
      return 'Record not found';
    case 'P2014':
      return 'Cannot delete: this record is linked to other data';
    default:
      return `Database error (${err.code})`;
  }
}

export function getErrorMessage(err: unknown, fallback = 'Something went wrong'): string {
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    return prismaMessage(err);
  }
  if (err instanceof Prisma.PrismaClientInitializationError) {
    return 'Database connection failed. Check DATABASE_URL and DIRECT_URL in your environment.';
  }
  if (err instanceof Prisma.PrismaClientValidationError) {
    return 'Invalid data sent to the database';
  }
  if (err instanceof Error && err.message) {
    return process.env.NODE_ENV === 'production' ? fallback : err.message;
  }
  return fallback;
}

export function handleRouteError(
  res: Response,
  err: unknown,
  fallback = 'Something went wrong',
  status = 500,
): void {
  console.error(err);

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    const message = prismaMessage(err);
    const code =
      err.code === 'P2002' ? 409 : err.code === 'P2025' ? 404 : err.code === 'P2021' ? 503 : status;
    res.status(code).json({ message });
    return;
  }

  if (err instanceof Prisma.PrismaClientInitializationError) {
    res.status(503).json({
      message: 'Database connection failed. Check DATABASE_URL and DIRECT_URL in your environment.',
    });
    return;
  }

  res.status(status).json({ message: getErrorMessage(err, fallback) });
}

export function handleAuthError(res: Response, err: unknown, fallback = 'Server error'): void {
  console.error(err);

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    res.status(err.code === 'P2021' ? 503 : 500).json({
      success: false,
      message: prismaMessage(err),
    });
    return;
  }

  if (err instanceof Prisma.PrismaClientInitializationError) {
    res.status(503).json({
      success: false,
      message: 'Database connection failed. Check DATABASE_URL and DIRECT_URL in your environment.',
    });
    return;
  }

  res.status(500).json({ success: false, message: getErrorMessage(err, fallback) });
}
