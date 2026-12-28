// "LKR 4,500 / month" for a class's monthly fee, or '' when no fee is set
export const classFeeLabel = (fee, lang = 'en') => {
  const amount = Number(fee) || 0;
  if (amount <= 0) return '';
  const money = `LKR ${amount.toLocaleString('en-US')}`;
  return lang === 'si' ? `මාසිකව ${money}` : `${money} / month`;
};
