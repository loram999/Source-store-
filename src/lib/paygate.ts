export interface WaveDepositSession {
  provider: string;
  auth_token: string;
  phone_number: string;
  account_name: string;
  amount: number;
}

export interface WaveVerifyResult {
  verified: boolean;
  provider: string;
  amount: number;
  trx_id: string;
}

export interface WaveWithdrawResult {
  provider: string;
  receiver_name: string;
  receiver: string;
  trx_id: string;
  disbursed_from: string;
}

async function postPayGate<T>(
  path: string,
  idToken: string,
  body: Record<string, unknown>
): Promise<T> {
  const res = await fetch(path, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify(body),
  });

  const text = await res.text();
  let json: Record<string, unknown> | null = null;
  try {
    json = text ? (JSON.parse(text) as Record<string, unknown>) : null;
  } catch {
    json = null;
  }

  if (!res.ok) {
    const message =
      json && typeof json.message === 'string' && json.message
        ? json.message
        : `Wave Pay gateway error (HTTP ${res.status}).`;
    throw new Error(message);
  }

  if (!json || typeof json !== 'object') {
    throw new Error(
      'Payment API returned an unexpected non-JSON response. Please refresh the page and try again.'
    );
  }

  return json as T;
}

export async function initiatePayGateWaveDeposit(
  idToken: string,
  amount: number
): Promise<WaveDepositSession> {
  const raw = await postPayGate<Partial<WaveDepositSession>>('/api/paygate/deposit', idToken, {
    amount,
  });
  const authToken = typeof raw.auth_token === 'string' ? raw.auth_token.trim() : '';
  const phoneNumber = typeof raw.phone_number === 'string' ? raw.phone_number.trim() : '';
  const accountName = typeof raw.account_name === 'string' ? raw.account_name.trim() : 'Wave Pay';
  const parsedAmount = Number(raw.amount);
  const safeAmount = Number.isFinite(parsedAmount) && parsedAmount > 0 ? parsedAmount : amount;

  if (!authToken || !phoneNumber) {
    throw new Error('Wave Pay gateway did not return deposit account details. Please try again.');
  }

  return {
    provider: typeof raw.provider === 'string' && raw.provider ? raw.provider : 'wave',
    auth_token: authToken,
    phone_number: phoneNumber,
    account_name: accountName,
    amount: safeAmount,
  };
}

export async function verifyPayGateWaveDeposit(
  idToken: string,
  authToken: string,
  transactionCode: string
): Promise<WaveVerifyResult> {
  const raw = await postPayGate<Partial<WaveVerifyResult>>('/api/paygate/verify', idToken, {
    auth_token: authToken,
    transaction_code: transactionCode,
  });
  const trxId = typeof raw.trx_id === 'string' ? raw.trx_id.trim() : '';
  const parsedAmount = Number(raw.amount);

  return {
    verified: Boolean(raw.verified ?? true),
    provider: typeof raw.provider === 'string' && raw.provider ? raw.provider : 'wave',
    amount: Number.isFinite(parsedAmount) && parsedAmount > 0 ? parsedAmount : 0,
    trx_id: trxId || transactionCode.trim(),
  };
}

export async function withdrawPayGateWavePayout(
  idToken: string,
  withdrawalId: string,
  amount: number,
  receiverPhone: string
): Promise<WaveWithdrawResult> {
  const raw = await postPayGate<Partial<WaveWithdrawResult>>('/api/paygate/withdraw', idToken, {
    withdrawalId,
    amount,
    receiver_phone: receiverPhone,
  });

  return {
    provider: typeof raw.provider === 'string' && raw.provider ? raw.provider : 'wave',
    receiver_name: typeof raw.receiver_name === 'string' ? raw.receiver_name : '',
    receiver: typeof raw.receiver === 'string' && raw.receiver ? raw.receiver : receiverPhone,
    trx_id: typeof raw.trx_id === 'string' ? raw.trx_id : '',
    disbursed_from: typeof raw.disbursed_from === 'string' ? raw.disbursed_from : '',
  };
}
