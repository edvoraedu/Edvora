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

const isAccountLine = (line) => line.includes('|');

// Splits a list covering several teachers, where each teacher's name is a line of
// its own above their account lines. Returns the groups that have accounts, plus the
// account lines that had no number, so they are reported and not lost.
export const parseTeacherBankText = (raw) => {
  const groups = [];
  const unread = [];
  let current = { heading: '', accounts: [] };
  for (const line of String(raw || '').split(/\r?\n/)) {
    if (!line.trim()) continue;
    if (isAccountLine(line)) {
      const found = parseBankAccountText(line);
      if (!found.length) unread.push(line.trim());
      else {
        if (!current.accounts.length) groups.push(current);
        current.accounts.push(...found);
      }
    } else {
      current = { heading: line.replace(/[*`#]/g, '').replace(/^\s*\d+\s*[.)]\s*/, '').trim(), accounts: [] };
    }
  }
  return { groups, unread };
};

const nameKey = (name) => String(name || '').normalize('NFC').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]/gu, '');

// Only a full match counts (ignoring capitals, dots and spaces). A wrong guess would
// send students' money to the wrong teacher, so anything else is left for the admin.
export const matchTeacher = (heading, teachers) => {
  const key = nameKey(heading);
  const hits = key ? teachers.filter((t) => nameKey(t.name) === key) : [];
  return hits.length === 1 ? hits[0] : null;
};

const BANK_SHORT_NAMES = ['boc', 'nsb', 'hnb', 'ntb', 'dfcc', 'ndb', 'rdb'];
export const looksLikeBankName = ({ accountName, bankName }) => {
  const key = nameKey(accountName);
  return Boolean(key) && (key === nameKey(bankName) || BANK_SHORT_NAMES.includes(key) || /bank/.test(key));
};
