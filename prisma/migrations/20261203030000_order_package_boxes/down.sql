-- Rollback migration for 20261203030000_order_package_boxes
ALTER TABLE "order_packages"
  DROP COLUMN IF EXISTS "box_number",
  DROP COLUMN IF EXISTS "weight_kg",
  DROP COLUMN IF EXISTS "items";
