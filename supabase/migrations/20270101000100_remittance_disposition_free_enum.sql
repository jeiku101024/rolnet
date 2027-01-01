-- Feature 031 (specs/031-free-disposition), migration 1 of 2: the "Free" disposition.
--
-- A free day is a day the driver owes nothing (no rental, no payment, no allowance). It is a separate
-- file because a new enum value cannot be used in the transaction that adds it; migration 2 uses it.

alter type public.remittance_disposition add value if not exists 'free';
