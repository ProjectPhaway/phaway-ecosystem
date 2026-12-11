-- Renombra la categoria "Leggings" a "Licras" conservando sus productos.
UPDATE "Category" SET "slug" = 'licras', "name" = 'Licras'
WHERE "slug" = 'leggings'
  AND NOT EXISTS (SELECT 1 FROM "Category" WHERE "slug" = 'licras');
