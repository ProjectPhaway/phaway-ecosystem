-- CreateEnum
CREATE TYPE "SaleMode" AS ENUM ('stock', 'custom');

-- AlterTable
ALTER TABLE "Product" ADD COLUMN "saleMode" "SaleMode" NOT NULL DEFAULT 'stock',
ADD COLUMN "minQuantity" INTEGER,
ADD COLUMN "sizeGuideUrl" TEXT,
ADD COLUMN "referenceSize" TEXT,
ADD COLUMN "fabric" TEXT,
ADD COLUMN "collar" TEXT,
ADD COLUMN "finish" TEXT;

ALTER TABLE "OrderItem" ADD COLUMN "tracksStock" BOOLEAN NOT NULL DEFAULT true;

-- CreateIndex
CREATE INDEX "Product_saleMode_isActive_idx" ON "Product"("saleMode", "isActive");

-- Categoria nueva pedida por Phaway.
INSERT INTO "Category" ("id", "slug", "name", "sortOrder")
VALUES ('cat_leggings', 'leggings', 'Leggings', 8)
ON CONFLICT ("slug") DO NOTHING;
