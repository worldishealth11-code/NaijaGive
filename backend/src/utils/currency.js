const SUPPORTED_CURRENCIES = {
  NGN: { name: "Nigerian Naira", exponent: 2 },
  USD: { name: "US Dollar", exponent: 2 },
  EUR: { name: "Euro", exponent: 2 },
  GBP: { name: "British Pound", exponent: 2 },
  GHS: { name: "Ghanaian Cedi", exponent: 2 },
  KES: { name: "Kenyan Shilling", exponent: 2 },
  ZAR: { name: "South African Rand", exponent: 2 },
  XOF: { name: "West African CFA Franc", exponent: 0 }
};

const isSupportedCurrency = (currency) => {
  return Object.prototype.hasOwnProperty.call(
    SUPPORTED_CURRENCIES,
    currency
  );
};

const toMinorUnits = (amount, currency) => {
  if (!isSupportedCurrency(currency)) {
    throw new Error("Unsupported currency");
  }

  const value = Number(amount);

  if (!Number.isFinite(value) || value <= 0) {
    throw new Error("Amount must be a positive number");
  }

  const exponent = SUPPORTED_CURRENCIES[currency].exponent;
  const multiplier = 10 ** exponent;
  const minorAmount = value * multiplier;

  if (!Number.isSafeInteger(Math.round(minorAmount))) {
    throw new Error("Amount is too large");
  }

  if (Math.abs(minorAmount - Math.round(minorAmount)) > 1e-7) {
    throw new Error("Too many decimal places for this currency");
  }

  return Math.round(minorAmount);
};

module.exports = {
  SUPPORTED_CURRENCIES,
  isSupportedCurrency,
  toMinorUnits
};