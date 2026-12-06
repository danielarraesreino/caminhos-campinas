-- Migration escrita à mão: `prisma migrate dev --name add_enrollment` falhou com
-- P1001 (db.prisma.io:5432 inacessível a partir deste ambiente), então o SQL foi
-- gerado manualmente seguindo exatamente o formato que o Prisma emitiria para o
-- model Enrollment. Aplicar com `prisma migrate deploy` (ou psql) quando o banco
-- estiver acessível.

-- CreateTable
CREATE TABLE "enrollments" (
    "id" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "whatsapp" TEXT,
    "email" TEXT,
    "proxyName" TEXT,
    "proxyService" TEXT,
    "document" TEXT,
    "area" TEXT,
    "interest" TEXT,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "userId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "enrollments_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "enrollments_type_status_idx" ON "enrollments"("type", "status");

-- CreateIndex
CREATE INDEX "enrollments_createdAt_idx" ON "enrollments"("createdAt");
