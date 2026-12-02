-- Renombra la categoria "Balones" a "Camiseros" conservando sus productos.
UPDATE "Category" SET "slug" = 'camiseros', "name" = 'Camiseros'
WHERE "slug" = 'balones'
  AND NOT EXISTS (SELECT 1 FROM "Category" WHERE "slug" = 'camiseros');
