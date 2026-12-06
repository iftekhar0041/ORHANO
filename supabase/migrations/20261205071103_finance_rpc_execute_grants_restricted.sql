-- Restrict finance SECURITY DEFINER RPCs to signed-in callers.
-- Each admin RPC also checks public.is_admin() inside its function body.
REVOKE EXECUTE ON FUNCTION public.admin_review_seller_payout(bigint,text,text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.admin_mark_seller_payout_paid(bigint,text,text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.admin_review_refund_request(bigint,text,text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.admin_mark_refund_processed(bigint,text,text,text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.seller_request_payout() FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.admin_review_seller_payout(bigint,text,text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_mark_seller_payout_paid(bigint,text,text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_review_refund_request(bigint,text,text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_mark_refund_processed(bigint,text,text,text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.seller_request_payout() TO authenticated;
