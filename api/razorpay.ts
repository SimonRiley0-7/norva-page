import crypto from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { createClient } from '@supabase/supabase-js';
import { computeInstagramBudget, ensureUserWallet } from './_tracking.js';

interface VercelRequest extends IncomingMessage {
  body?: Record<string, unknown> | string;
}

interface VercelResponse extends ServerResponse {
  status: (code: number) => VercelResponse;
  json: (body: unknown) => void;
}

function getSupabaseAdmin() {
  const rawUrl = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim();
  const key = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  if (!rawUrl || !key) return null;
  let url = rawUrl;
  try {
    url = new URL(rawUrl).origin;
  } catch {
    url = rawUrl;
  }
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function getBearerToken(req: IncomingMessage): string | null {
  const auth = req.headers.authorization;
  if (!auth || !auth.toLowerCase().startsWith('bearer ')) return null;
  return auth.slice(7).trim() || null;
}

function parseBody(body: VercelRequest['body']): Record<string, unknown> {
  if (!body) return {};
  if (typeof body === 'string') {
    try {
      return JSON.parse(body) as Record<string, unknown>;
    } catch {
      return {};
    }
  }
  return body;
}

export function getLeadsForPack(amountInr: number): number | null {
  if (amountInr >= 100 && amountInr <= 900 && amountInr % 100 === 0) {
    return (amountInr / 100) * 250;
  }
  return null;
}

export function verifyRazorpaySignature(
  orderId: string,
  paymentId: string,
  signature: string,
  keySecret: string,
): boolean {
  if (!orderId || !paymentId || !signature || !keySecret) return false;
  const expectedSig = crypto
    .createHmac('sha256', keySecret)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');
  const sigBuf = Buffer.from(signature, 'utf8');
  const expBuf = Buffer.from(expectedSig, 'utf8');
  return sigBuf.length === expBuf.length && crypto.timingSafeEqual(sigBuf, expBuf);
}

function getRazorpayCreds() {
  const keyId = (process.env.RAZORPAY_KEY_ID || '').trim();
  const keySecret = (process.env.RAZORPAY_KEY_SECRET || '').trim();
  if (!keyId || !keySecret) return null;
  return { keyId, keySecret };
}

async function buildWalletPayload(
  supabaseAdmin: NonNullable<ReturnType<typeof getSupabaseAdmin>>,
  userId: string,
) {
  const [wallet, ledgerRes] = await Promise.all([
    ensureUserWallet(supabaseAdmin, userId),
    supabaseAdmin
      .from('usage_ledger')
      .select('id, action_id, platform, action_type, quantity, customer_charge_paise, credit_source, execution_status, metadata, created_at')
      .eq('user_id', userId)
      .in('action_type', ['recharge', 'instagram_search', 'admin_grant'])
      .order('created_at', { ascending: false })
      .limit(30),
  ]);

  const budget = computeInstagramBudget(wallet);
  let igLeadsUsed = 0;
  let igSpentPaise = 0;
  for (const row of ledgerRes.data || []) {
    if (row.action_type === 'instagram_search' && row.execution_status === 'succeeded') {
      igLeadsUsed += Number(row.quantity || 0);
      igSpentPaise += Number(row.customer_charge_paise || 0);
    }
  }

  return {
    ...budget,
    total_recharged_paise: wallet?.total_recharged_paise ?? 0,
    total_spent_paise: wallet?.total_spent_paise ?? 0,
    instagram_leads_used: igLeadsUsed,
    instagram_spent_paise: igSpentPaise,
    transactions: ledgerRes.data || [],
  };
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) {
    return res.status(500).json({ error: 'Supabase admin client is not configured.' });
  }

  const jwt = getBearerToken(req);
  if (!jwt) {
    return res.status(401).json({ error: 'Missing Authorization token. Please sign in.' });
  }

  const { data: userData, error: userError } = await supabaseAdmin.auth.getUser(jwt);
  if (userError || !userData?.user) {
    return res.status(401).json({ error: 'Invalid or expired session.' });
  }
  const userId = userData.user.id;

  const url = new URL(req.url || '/api/razorpay', 'http://localhost');
  const action = url.searchParams.get('action') || 'wallet';

  // 1. GET ?action=wallet -> Real wallet balance, budget cap, and ledger history
  if (req.method === 'GET' && action === 'wallet') {
    const payload = await buildWalletPayload(supabaseAdmin, userId);
    return res.status(200).json({ wallet: payload });
  }

  // 2. POST ?action=set-cap -> Set or clear user's Instagram spending budget cap
  if (req.method === 'POST' && action === 'set-cap') {
    const body = parseBody(req.body);
    const rawCapInr = body.budget_cap_inr;
    let capPaise: number | null = null;

    if (rawCapInr !== null && rawCapInr !== undefined && rawCapInr !== '') {
      const parsed = Number(rawCapInr);
      if (!Number.isFinite(parsed) || parsed < 0 || parsed > 100000) {
        return res.status(400).json({ error: 'Invalid budget cap amount.' });
      }
      capPaise = Math.round(parsed * 100);
    }

    const wallet = await ensureUserWallet(supabaseAdmin, userId);
    if (!wallet) {
      return res.status(500).json({ error: 'Could not load user wallet.' });
    }

    const { error: updateErr } = await supabaseAdmin
      .from('user_wallets')
      .update({
        budget_cap_paise: capPaise,
        budget_cap_baseline_spent_paise: wallet.total_spent_paise,
      })
      .eq('user_id', userId);

    if (updateErr) {
      return res.status(500).json({
        error: `Could not update budget cap: ${updateErr.message}. Run the latest supabase/schema.sql migration if columns are missing.`,
      });
    }

    const payload = await buildWalletPayload(supabaseAdmin, userId);
    return res.status(200).json({ wallet: payload });
  }

  // 3. POST ?action=create-order -> Create real Razorpay Order
  if (req.method === 'POST' && action === 'create-order') {
    const creds = getRazorpayCreds();
    if (!creds) {
      return res.status(500).json({ error: 'Razorpay API keys are not configured on the server.' });
    }

    const body = parseBody(req.body);
    const amountInr = Number(body.amount_inr);
    const leads = getLeadsForPack(amountInr);
    if (!leads) {
      return res.status(400).json({ error: 'Invalid lead pack amount selected.' });
    }

    const amountPaise = amountInr * 100;
    const authHeader = `Basic ${Buffer.from(`${creds.keyId}:${creds.keySecret}`).toString('base64')}`;
    const receipt = `norva_${userId.slice(0, 8)}_${Date.now()}`;

    const rzpResp = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: authHeader,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: amountPaise,
        currency: 'INR',
        receipt,
        notes: {
          user_id: userId,
          pack_inr: String(amountInr),
          leads: String(leads),
        },
      }),
    });

    const rzpData = (await rzpResp.json()) as {
      id?: string;
      amount?: number;
      currency?: string;
      error?: { description?: string };
    };

    if (!rzpResp.ok || !rzpData.id) {
      return res.status(502).json({
        error: rzpData.error?.description || 'Failed to create Razorpay order.',
      });
    }

    return res.status(200).json({
      order_id: rzpData.id,
      amount_paise: rzpData.amount ?? amountPaise,
      currency: rzpData.currency || 'INR',
      key_id: creds.keyId,
      pack_inr: amountInr,
      leads,
    });
  }

  // 4. POST ?action=verify-payment -> Verify HMAC signature & credit wallet atomically
  if (req.method === 'POST' && action === 'verify-payment') {
    const creds = getRazorpayCreds();
    if (!creds) {
      return res.status(500).json({ error: 'Razorpay API keys are not configured on the server.' });
    }

    const body = parseBody(req.body);
    const orderId = typeof body.razorpay_order_id === 'string' ? body.razorpay_order_id.trim() : '';
    const paymentId = typeof body.razorpay_payment_id === 'string' ? body.razorpay_payment_id.trim() : '';
    const signature = typeof body.razorpay_signature === 'string' ? body.razorpay_signature.trim() : '';

    if (!orderId || !paymentId || !signature) {
      return res.status(400).json({ error: 'Missing Razorpay payment verification fields.' });
    }

    if (!verifyRazorpaySignature(orderId, paymentId, signature, creds.keySecret)) {
      return res.status(400).json({ error: 'Invalid Razorpay payment signature.' });
    }

    const actionId = `rzp_${paymentId}`;
    const { data: existingLedger } = await supabaseAdmin
      .from('usage_ledger')
      .select('id')
      .eq('action_id', actionId)
      .maybeSingle();

    if (existingLedger) {
      const payload = await buildWalletPayload(supabaseAdmin, userId);
      return res.status(200).json({ verified: true, already_credited: true, wallet: payload });
    }

    // Verify order and captured payment details directly with Razorpay
    const authHeader = `Basic ${Buffer.from(`${creds.keyId}:${creds.keySecret}`).toString('base64')}`;
    const [orderResp, paymentResp] = await Promise.all([
      fetch(`https://api.razorpay.com/v1/orders/${encodeURIComponent(orderId)}`, {
        headers: { Authorization: authHeader },
      }),
      fetch(`https://api.razorpay.com/v1/payments/${encodeURIComponent(paymentId)}`, {
        headers: { Authorization: authHeader },
      }),
    ]);
    const orderData = (await orderResp.json()) as {
      id?: string;
      amount?: number;
      notes?: { user_id?: string; pack_inr?: string; leads?: string };
    };
    const paymentData = (await paymentResp.json()) as {
      id?: string;
      order_id?: string;
      status?: string;
      amount?: number;
    };

    if (!orderResp.ok || !orderData.amount || !paymentResp.ok) {
      return res.status(502).json({ error: 'Could not verify payment with Razorpay.' });
    }

    if (
      paymentData.status !== 'captured' ||
      paymentData.order_id !== orderId ||
      Number(paymentData.amount) !== Number(orderData.amount)
    ) {
      return res.status(400).json({ error: 'Payment is not captured or does not match order.' });
    }

    if (orderData.notes?.user_id && orderData.notes.user_id !== userId) {
      return res.status(403).json({ error: 'Order does not belong to the signed-in user.' });
    }

    const amountPaise = Number(orderData.amount);
    const amountInr = Math.round(amountPaise / 100);
    const leadsCredited = getLeadsForPack(amountInr) ?? Math.floor(amountPaise / 40);

    const metadata = {
      razorpay_order_id: orderId,
      razorpay_payment_id: paymentId,
      pack_inr: amountInr,
      leads_credited: leadsCredited,
    };

    const { data: rpcCredit, error: rpcCreditErr } = await supabaseAdmin.rpc('credit_wallet_atomic', {
      p_action_id: actionId,
      p_user_id: userId,
      p_amount_paise: amountPaise,
      p_leads_credited: leadsCredited,
      p_payment_id: paymentId,
      p_metadata: metadata,
    });

    if (rpcCreditErr || !rpcCredit || typeof rpcCredit !== 'object') {
      return res.status(500).json({
        error: `Failed to credit wallet atomically: ${rpcCreditErr?.message || 'Unknown RPC error'}`,
      });
    }

    const creditRow = rpcCredit as { already_credited?: boolean };
    const payload = await buildWalletPayload(supabaseAdmin, userId);
    return res.status(200).json({
      verified: true,
      already_credited: Boolean(creditRow.already_credited),
      credited_paise: amountPaise,
      leads_credited: leadsCredited,
      wallet: payload,
    });
  }

  return res.status(405).json({ error: 'Method or action not allowed.' });
}
