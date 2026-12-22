// Reads bank accounts pasted as lines like
//   Account 1: Bank of Ceylon | Branch: Kandy | Name: A. B. Perera | Acc No: 0012345678
// Lines without an account number (such as the teacher's name) are skipped.
export const parseBankAccountText = (raw) => {
  const accounts = [];
  for (const line of String(raw || '').split(/\r?\n/)) {
    const parts = line.replace(/[*`]/g, '').split('|').map((p) => p.trim());
    const account = { bankName: '', branchName: '', accountName: '', accountNumber: '' };
    for (const [i, part] of parts.entries()) {
      const at = part.indexOf(':');
      const key = at < 0 ? '' : part.slice(0, at).trim().toLowerCase();
      const value = part.slice(at + 1).trim();
      if (/^acc(ount)?\.? *(no|num|number)\b/.test(key)) account.accountNumber = value.replace(/[\s-]/g, '');
      else if (key.startsWith('branch')) account.branchName = value;
      else if (/^((acc(ount)?|holder) *)?name/.test(key)) account.accountName = value;
      else if (i === 0 || key === 'bank') account.bankName = value;
    }
    if (account.accountNumber) accounts.push(account);
  }
  return accounts;
};
