-- Orders placed before the timeline existed start with one step: their status at that time.
INSERT INTO "OrderStatusHistory" ("orderId", "status", "by", "note", "createdAt")
SELECT o."id", o."status", 'System', 'Status before the timeline was added', o."createdAt"
FROM "Order" o
WHERE NOT EXISTS (SELECT 1 FROM "OrderStatusHistory" h WHERE h."orderId" = o."id");

-- Fully paid bKash orders cannot be known for sure, so every old order starts as unpaid (the default).
