-- General HUME reviews have no associated fragrance. Keep the foreign key
-- and all existing product associations intact.
ALTER TABLE reviews ALTER COLUMN product_id DROP NOT NULL;
