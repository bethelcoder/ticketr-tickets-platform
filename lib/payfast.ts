import * as crypto from "crypto";

// ─── Environment ──────────────────────────────────────────────────────────
const MERCHANT_ID = process.env.PAYFAST_MERCHANT_ID!;
const MERCHANT_KEY = process.env.PAYFAST_MERCHANT_KEY!;
const PASSPHRASE = process.env.PAYFAST_PASSPHRASE ?? "";

const IS_SANDBOX = process.env.NODE_ENV !== "production";

export const PAYFAST_URL = IS_SANDBOX
    ? "https://sandbox.payfast.co.za/eng/process"
    : "https://www.payfast.co.za/eng/process";

const PAYFAST_VALIDATE_URL = IS_SANDBOX
    ? "https://sandbox.payfast.co.za/eng/query/validate"
    : "https://www.payfast.co.za/eng/query/validate";

// ─── Types ────────────────────────────────────────────────────────────────

export type PayFastFormFields = {
    merchant_id: string;
    merchant_key: string;
    return_url: string;
    cancel_url: string;
    notify_url: string;
    name_first: string;
    email_address: string;
    m_payment_id: string;
    amount: string;
    item_name: string;
    item_description?: string;
    custom_str1: string; // eventId
    custom_str2: string; // userId
    custom_str3: string; // waitingListId
    passphrase?: string;
    signature: string;
};

export type PayFastITNPayload = {
    m_payment_id: string;
    pf_payment_id: string;
    payment_status: string;
    item_name: string;
    amount_gross: string;
    amount_fee: string;
    amount_net: string;
    custom_str1: string; // eventId
    custom_str2: string; // userId
    custom_str3: string; // waitingListId
    name_first: string;
    email_address: string;
    merchant_id: string;
    signature: string;
    [key: string]: string;
};

// ─── Signature helpers ────────────────────────────────────────────────────

/**
 * Generate a PayFast MD5 signature from a key→value record.
 * The passphrase is appended only if set.
 */
export function generateSignature(
    data: Record<string, string>,
    passphrase?: string
): string {
    // Build parameter string — alphabetically sorted, URL-encoded
    const paramString = Object.keys(data)
        .filter((k) => k !== "signature" && data[k] !== "")
        .sort()
        .map((k) => `${k}=${encodeURIComponent(data[k]).replace(/%20/g, "+")}`)
        .join("&");

    const withPassphrase =
        passphrase && passphrase.trim() !== ""
            ? `${paramString}&passphrase=${encodeURIComponent(passphrase).replace(/%20/g, "+")}`
            : paramString;

    return crypto.createHash("md5").update(withPassphrase).digest("hex");
}

// ─── Build PayFast form fields ────────────────────────────────────────────

export function buildPayFastForm(params: {
    returnUrl: string;
    cancelUrl: string;
    notifyUrl: string;
    nameFirst: string;
    email: string;
    /** Unique internal payment reference */
    mPaymentId: string;
    /** Amount in RANDS (e.g. 150.00) */
    amountRands: string;
    itemName: string;
    itemDescription?: string;
    eventId: string;
    userId: string;
    waitingListId: string;
}): Omit<PayFastFormFields, "passphrase"> {
    const data: Record<string, string> = {
        merchant_id: MERCHANT_ID,
        merchant_key: MERCHANT_KEY,
        return_url: params.returnUrl,
        cancel_url: params.cancelUrl,
        notify_url: params.notifyUrl,
        name_first: params.nameFirst,
        email_address: params.email,
        m_payment_id: params.mPaymentId,
        amount: params.amountRands,
        item_name: params.itemName,
        custom_str1: params.eventId,
        custom_str2: params.userId,
        custom_str3: params.waitingListId,
    };

    if (params.itemDescription) {
        data.item_description = params.itemDescription;
    }

    const signature = generateSignature(data, PASSPHRASE || undefined);

    return { ...data, signature } as Omit<PayFastFormFields, "passphrase">;
}

// ─── ITN Verification ─────────────────────────────────────────────────────

/**
 * Verify a PayFast ITN POST request.
 * Returns the parsed payload if valid, throws if invalid.
 */
export async function verifyPayFastITN(
    rawBody: string,
    _requestIP?: string
): Promise<PayFastITNPayload> {
    // 1. Parse URL-encoded body
    const params = Object.fromEntries(new URLSearchParams(rawBody));

    // 2. Verify signature
    const { signature, ...dataWithoutSig } = params;
    const expectedSig = generateSignature(dataWithoutSig, PASSPHRASE || undefined);

    if (signature !== expectedSig) {
        throw new Error(`PayFast ITN signature mismatch: expected ${expectedSig}, got ${signature}`);
    }

    // 3. Verify with PayFast validation endpoint
    const validateRes = await fetch(PAYFAST_VALIDATE_URL, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: rawBody,
    });

    const validateText = await validateRes.text();
    if (validateText.trim() !== "VALID") {
        throw new Error(`PayFast ITN validation failed: ${validateText}`);
    }

    return params as PayFastITNPayload;
}
