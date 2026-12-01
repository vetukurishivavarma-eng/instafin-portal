-- Migration 028: Make Vasu the Operations Head.
-- operations_head sees every lead and all ops screens (Leads, Customer Login,
-- Checklists, Processing & Query, Sanction, Disburse, Download Forms, Lead
-- Archives, Daily Hurdles, WhatsApp Intake) but NOT Revenue, and cannot delete.
-- Promotes Vasu's existing login in place, so his email/password are unchanged.
UPDATE users
SET role = 'operations_head'
WHERE name ILIKE 'vasu%'
  AND role IN ('executive', 'dsa');

-- Check: should return exactly one row, Vasu, with role operations_head.
SELECT id, name, email, role FROM users WHERE name ILIKE 'vasu%';
