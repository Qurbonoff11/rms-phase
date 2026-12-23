export const formatMoney = (value, currency = 'UZS') =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency, maximumFractionDigits: 0 })
    .format(Number(value) || 0);
