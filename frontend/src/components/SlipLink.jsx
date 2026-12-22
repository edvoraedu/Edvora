import React, { useState } from 'react';
import { staffApi, studentApi } from '../utils/videoApi';

// Payment slips are private, so they have no plain link: the file is fetched with
// the viewer's login and then shown in a new tab.
export default function SlipLink({ paymentId, staff = false, className, children }) {
  const [opening, setOpening] = useState(false);

  const open = async () => {
    const tab = window.open('', '_blank'); // opened first, or the browser blocks it as a pop-up
    setOpening(true);
    try {
      const res = staff
        ? await staffApi(`/students/finance/slips/${paymentId}/file`, { raw: true })
        : await studentApi(`/students/payments/${paymentId}/slip`, { raw: true });
      const url = URL.createObjectURL(await res.blob());
      if (tab) tab.location.href = url;
      else window.location.href = url;
      setTimeout(() => URL.revokeObjectURL(url), 5 * 60 * 1000);
    } catch (err) {
      tab?.close();
      window.alert(err.message || 'Could not open the slip.');
    } finally {
      setOpening(false);
    }
  };

  return (
    <button type="button" onClick={open} disabled={opening} className={`${className} cursor-pointer disabled:opacity-60`}>
      {children}
    </button>
  );
}
