import crypto from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { decryptToken, encryptToken } from '../_crypto.js';
import { computeInstagramBudget } from '../_tracking.js';
import { getLeadsForPack, verifyRazorpaySignature } from '../razorpay.js';

describe('Razorpay lead pack math', () => {
  it('scales linearly at 250 leads per ₹100 from ₹100 to ₹900', () => {
    expect(getLeadsForPack(100)).toBe(250);
    expect(getLeadsForPack(200)).toBe(500);
    expect(getLeadsForPack(500)).toBe(1250);
    expect(getLeadsForPack(900)).toBe(2250);
  });

  it('rejects invalid pack amounts including removed ₹10 pack', () => {
    expect(getLeadsForPack(10)).toBeNull();
    expect(getLeadsForPack(150)).toBeNull();
    expect(getLeadsForPack(1000)).toBeNull();
    expect(getLeadsForPack(0)).toBeNull();
    expect(getLeadsForPack(-100)).toBeNull();
  });
});

describe('Razorpay signature verification', () => {
  it('accepts valid HMAC-SHA256 signature and rejects tampered ones', () => {
    const secret = 'test_rzp_secret_123';
    const orderId = 'order_ABC123';
    const paymentId = 'pay_XYZ789';
    const sig = crypto
      .createHmac('sha256', secret)
      .update(`${orderId}|${paymentId}`)
      .digest('hex');

    expect(verifyRazorpaySignature(orderId, paymentId, sig, secret)).toBe(true);
    expect(verifyRazorpaySignature(orderId, paymentId, '0'.repeat(sig.length), secret)).toBe(false);
    expect(verifyRazorpaySignature(orderId, paymentId, sig, 'wrong_secret')).toBe(false);
    expect(verifyRazorpaySignature('', paymentId, sig, secret)).toBe(false);
  });
});

describe('Instagram wallet budget & cap math', () => {
  it('returns full wallet balance when no cap is set', () => {
    const res = computeInstagramBudget({
      purchased_balance_paise: 10000,
      promo_balance_paise: 5000,
      promo_expires_at: new Date(Date.now() + 86400000).toISOString(),
      total_recharged_paise: 10000,
      total_spent_paise: 0,
      total_api_cost_paise: 0,
      budget_cap_paise: null,
      budget_cap_baseline_spent_paise: 0,
    });

    expect(res.wallet_balance_paise).toBe(10000);
    expect(res.budget_cap_paise).toBeNull();
    expect(res.cap_remaining_paise).toBeNull();
    expect(res.effective_available_paise).toBe(10000);
  });

  it('caps effective available balance using baseline spent', () => {
    const res = computeInstagramBudget({
      purchased_balance_paise: 10000,
      promo_balance_paise: 0,
      promo_expires_at: new Date().toISOString(),
      total_recharged_paise: 15000,
      total_spent_paise: 5000,
      total_api_cost_paise: 0,
      budget_cap_paise: 2000,
      budget_cap_baseline_spent_paise: 4200,
    });

    expect(res.cap_spent_paise).toBe(800);
    expect(res.cap_remaining_paise).toBe(1200);
    expect(res.effective_available_paise).toBe(1200);
  });

  it('clamps effective available to 0 when cap is reached', () => {
    const res = computeInstagramBudget({
      purchased_balance_paise: 10000,
      promo_balance_paise: 0,
      promo_expires_at: new Date().toISOString(),
      total_recharged_paise: 15000,
      total_spent_paise: 7000,
      total_api_cost_paise: 0,
      budget_cap_paise: 2000,
      budget_cap_baseline_spent_paise: 4000,
    });

    expect(res.cap_remaining_paise).toBe(0);
    expect(res.effective_available_paise).toBe(0);
  });
});

describe('AES-256-GCM OAuth token encryption', () => {
  it('encrypts and decrypts round-trip with random IVs', () => {
    const key = 'super-secret-token-encryption-key';
    const raw = 'oauth_access_token_xyz_123';
    const enc1 = encryptToken(raw, key);
    const enc2 = encryptToken(raw, key);

    expect(enc1).toMatch(/^enc:v1:/);
    expect(enc2).toMatch(/^enc:v1:/);
    expect(enc1).not.toBe(enc2);
    expect(decryptToken(enc1, key)).toBe(raw);
    expect(decryptToken(enc2, key)).toBe(raw);
    expect(decryptToken(enc1, 'wrong-key')).toBeNull();
  });

  it('passes through legacy plaintext tokens gracefully', () => {
    expect(decryptToken('legacy_plain_token', 'any-key')).toBe('legacy_plain_token');
    expect(encryptToken(null, 'any-key')).toBeNull();
    expect(decryptToken(null, 'any-key')).toBeNull();
  });
});
