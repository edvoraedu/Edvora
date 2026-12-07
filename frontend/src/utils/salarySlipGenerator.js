import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { getInstituteBranding, getReportThemeColors } from './instituteBranding';

/**
 * Generates an official, beautifully styled Salary Payment Slip (Payslip) PDF
 * for Educo Institute of Higher Education.
 * 
 * @param {Object} employee - Employee object
 * @param {Object} payment - Payment details object
 */
export const generateSalarySlipPdf = (employee, payment = {}, options = {}) => {
  const withHeader = options.withHeader !== undefined 
    ? options.withHeader 
    : (payment.withHeader !== undefined ? payment.withHeader : true);

  try {
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4'
    });

    const pageWidth = doc.internal.pageSize.getWidth();
    const marginLeft = 16;
    const marginRight = 16;
    const contentWidth = pageWidth - marginLeft - marginRight;

    const branding = getInstituteBranding();
    const themeColors = branding.theme || getReportThemeColors();
    const instFullName = branding.fullName;
    const instShortName = branding.shortName;
    const instLogoData = branding.logoDataUrl;

    // Palette tokens
    const brandNavy = [11, 25, 44];       // #0b192c
    const brandBlue = themeColors.primaryRgb || [3, 105, 161];
    const brandDark = themeColors.primaryHoverRgb || [7, 89, 133];
    const accentSky = themeColors.brandAccentRgb || [56, 189, 248];
    const brandTint = themeColors.brandTintRgb || [240, 249, 255];
    const brandBorderTint = themeColors.brandBorderTintRgb || [186, 230, 253];
    const darkGray = [30, 41, 59];        // #1e293b
    const textGray = [71, 85, 105];       // #475569
    const lightBorder = [226, 232, 240];  // #e2e8f0
    const lightBg = [248, 250, 252];      // #f8fafc
    const greenDark = [21, 128, 61];      // #15803d
    const greenBg = [220, 252, 231];      // #dcfce7

    const payMonth = payment.month || 'Current Period';
    const payYear = payment.year || new Date().getFullYear();
    const slipNumber = `SLIP-${payYear}${String(payMonth).slice(0, 3).toUpperCase()}-${String(employee._id || '001').slice(-5).toUpperCase()}`;

    let currentY = 16;

    if (withHeader) {
      // 1. Top Decorative Brand Bar
      doc.setFillColor(...brandBlue);
      doc.rect(0, 0, pageWidth, 4.5, 'F');
      doc.setFillColor(...accentSky);
      doc.rect(0, 4.5, pageWidth, 1.2, 'F');

      // 2. Organization Header with Logo / Monogram
      let textX = marginLeft;
      if (instLogoData) {
        try {
          doc.addImage(instLogoData, 'PNG', marginLeft, currentY - 4.5, 12, 12);
          textX = marginLeft + 15;
        } catch (e) {
          doc.setFillColor(...brandBlue);
          doc.roundedRect(marginLeft, currentY - 4.5, 11, 11, 2, 2, 'F');
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(10);
          doc.setTextColor(255, 255, 255);
          doc.text(branding.initial, marginLeft + 5.5, currentY + 3, { align: 'center' });
          textX = marginLeft + 14;
        }
      } else {
        doc.setFillColor(...brandBlue);
        doc.roundedRect(marginLeft, currentY - 4.5, 11, 11, 2, 2, 'F');
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(10);
        doc.setTextColor(255, 255, 255);
        doc.text(branding.initial, marginLeft + 5.5, currentY + 3, { align: 'center' });
        textX = marginLeft + 14;
      }

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(15);
      doc.setTextColor(...brandNavy);
      doc.text(instFullName, textX, currentY);

      currentY += 5.5;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(...textGray);
      doc.text('Official Payroll Ledger & Compensation Disbursement Division', textX, currentY);

      // Document Slip Title Banner on Right
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      doc.setTextColor(...brandBlue);
      doc.text('SALARY PAYMENT SLIP', pageWidth - marginRight, currentY - 5.5, { align: 'right' });

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(...textGray);
      doc.text(`Voucher No: ${slipNumber}`, pageWidth - marginRight, currentY, { align: 'right' });

      currentY += 7;
      // Divider line
      doc.setDrawColor(...lightBorder);
      doc.setLineWidth(0.5);
      doc.line(marginLeft, currentY, pageWidth - marginRight, currentY);
      currentY += 6;
    } else {
      // WITHOUT HEADER: Leave space for pre-printed letterhead, start clean
      currentY = 28;

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(14);
      doc.setTextColor(...brandNavy);
      doc.text('SALARY DISBURSEMENT VOUCHER', marginLeft, currentY);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(...textGray);
      doc.text(`Voucher No: ${slipNumber}`, pageWidth - marginRight, currentY, { align: 'right' });

      currentY += 4.5;
      doc.text(`Disbursement Date: ${new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}`, pageWidth - marginRight, currentY, { align: 'right' });

      currentY += 3;
      doc.setDrawColor(...lightBorder);
      doc.setLineWidth(0.5);
      doc.line(marginLeft, currentY, pageWidth - marginRight, currentY);
      currentY += 6;
    }

    // 3. Employee & Payment Overview Cards (2 Columns Box)
    const cardHeight = 36;
    doc.setFillColor(...lightBg);
    doc.setDrawColor(...lightBorder);
    doc.roundedRect(marginLeft, currentY, contentWidth, cardHeight, 3, 3, 'FD');

    // Left Column: Employee Details
    const col1X = marginLeft + 6;
    let textY = currentY + 7;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(...brandBlue);
    doc.text('EMPLOYEE DETAILS', col1X, textY);

    textY += 5;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(...darkGray);
    doc.text(String(employee.name || 'Staff Member'), col1X, textY);

    textY += 4.5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(...textGray);
    doc.text(`Role / Designation: ${employee.role || 'Teacher'}`, col1X, textY);

    textY += 4.2;
    doc.text(`Staff ID: EMP-${String(employee._id || '').slice(-6).toUpperCase() || 'GENERAL'}`, col1X, textY);

    textY += 4.2;
    doc.text(`Email: ${employee.email || 'N/A'}`, col1X, textY);

    // Right Column: Payment Settlement Details
    const col2X = marginLeft + contentWidth / 2 + 6;
    textY = currentY + 7;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(...brandBlue);
    doc.text('PAYMENT DETAILS', col2X, textY);

    textY += 5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(...textGray);
    doc.text(`Pay Period: ${payMonth} ${payYear}`, col2X, textY);

    textY += 4.5;
    const paymentDateStr = payment.paymentDate 
      ? new Date(payment.paymentDate).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
      : new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
    doc.text(`Payment Date: ${paymentDateStr}`, col2X, textY);

    textY += 4.2;
    doc.text(`Payment Method: ${payment.paymentMethod || 'Bank Transfer'}`, col2X, textY);

    // Payment Status Pill (Green PAID)
    textY += 2;
    doc.setFillColor(...greenBg);
    doc.roundedRect(col2X, textY, 26, 5, 2, 2, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(...greenDark);
    doc.text('PAID', col2X + 13, textY + 3.6, { align: 'center' });

    currentY += cardHeight + 6;

    // 4. Payment Settlement Verification Card (Method specifics)
    const pMethod = payment.paymentMethod || 'Bank Transfer';
    const methodCardHeight = 22;

    doc.setFillColor(...brandTint);
    doc.setDrawColor(...brandBorderTint);
    doc.roundedRect(marginLeft, currentY, contentWidth, methodCardHeight, 3, 3, 'FD');

    let methodY = currentY + 5.5;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(...brandBlue);

    let methodTitle = 'PAYMENT SETTLEMENT DETAILS';
    if (pMethod === 'Cash') methodTitle = 'CASH DISBURSEMENT DETAILS';
    else if (pMethod === 'Bank Transfer') methodTitle = 'BANK TRANSFER SETTLEMENT ON FILE';
    else if (pMethod === 'Card') methodTitle = 'INSTITUTE CARD PAYMENT SETTLEMENT';
    else if (pMethod === 'Online') methodTitle = 'ONLINE BANKING / PORTAL DISBURSEMENT';
    else if (pMethod === 'Cheque') methodTitle = 'CHEQUE SETTLEMENT DETAILS';

    doc.text(methodTitle, marginLeft + 6, methodY);

    methodY += 4.8;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(...darkGray);

    if (pMethod === 'Cash') {
      const rec = payment.receiptNumber || 'REC-COUNTER';
      const payee = payment.payeeName || employee.name;
      doc.text(`Receipt / Voucher: ${rec}   •   Received By: ${payee}`, marginLeft + 6, methodY);
      methodY += 4.2;
      doc.setFontSize(7.5);
      doc.setTextColor(...textGray);
      doc.text(`Physical cash disbursement verified and handed over at Edvora Institute cashier counter.`, marginLeft + 6, methodY);
    } else if (pMethod === 'Card') {
      const cardName = payment.cardName || 'Edvora Operational Card';
      const cardLast4 = payment.cardLast4 ? `•••• ${payment.cardLast4}` : '';
      const ref = payment.transactionReference || payment.reference || 'SLIP-POS';
      doc.text(`Card: ${cardName} (${cardLast4})   •   Approval Code: ${ref}`, marginLeft + 6, methodY);
      methodY += 4.2;
      doc.setFontSize(7.5);
      doc.setTextColor(...textGray);
      doc.text(`Official institute corporate card transaction charged and verified.`, marginLeft + 6, methodY);
    } else if (pMethod === 'Online') {
      const portal = payment.onlinePlatform || 'Online Banking';
      const ref = payment.transactionReference || payment.reference || 'ONL-TXN';
      doc.text(`Platform: ${portal}   •   Online Ref: ${ref}`, marginLeft + 6, methodY);
      methodY += 4.2;
      doc.setFontSize(7.5);
      doc.setTextColor(...textGray);
      doc.text(`Digital transaction processed via institution's online gateway.`, marginLeft + 6, methodY);
    } else if (pMethod === 'Cheque') {
      const chqNum = payment.chequeNumber || '004521';
      const chqDate = payment.chequeDate ? new Date(payment.chequeDate).toLocaleDateString() : paymentDateStr;
      const chqBank = payment.issuingBankAndBranch || [employee.bankName, employee.branchName].filter(Boolean).join(', ') || 'Commercial Bank, Kandy';
      doc.text(`Cheque Number: ${chqNum}   •   Cheque Date: ${chqDate}`, marginLeft + 6, methodY);
      methodY += 4.2;
      doc.setFontSize(7.5);
      doc.setTextColor(...textGray);
      doc.text(`Issuing Bank & Branch: ${chqBank}`, marginLeft + 6, methodY);
    } else {
      // Bank Transfer default
      const bankName = employee.bankName || payment.bankName || 'Bank of Ceylon (BOC)';
      const accEnding = employee.accountNumber || '•••• 5555';
      const ref = payment.transactionReference || 'FT26092600123';
      doc.text(`Bank: ${bankName}   •   Account: ${accEnding}   •   Transaction Reference: ${ref}`, marginLeft + 6, methodY);
      methodY += 4.2;
      doc.setFontSize(7.5);
      doc.setTextColor(...textGray);
      doc.text(`Direct electronic fund transfer verified and credited to employee on file.`, marginLeft + 6, methodY);
    }

    currentY += methodCardHeight + 8;

    // 5. Earnings Breakdown Table
    const basicAmount = Number(payment.basicSalary !== undefined ? payment.basicSalary : (employee.basicSalary || 0));
    const commAmount = Number(payment.commission !== undefined ? payment.commission : (employee.commission || 0));
    const otAmount = Number(payment.overtimeAmount !== undefined ? payment.overtimeAmount : (payment.otAmount || 0));
    const otHours = Number(payment.overtimeHours !== undefined ? payment.overtimeHours : (payment.otHours || 0));
    const advanceAmount = Number(payment.advance !== undefined ? payment.advance : (employee.advance || 0));
    const leaveDeductionAmount = Number(payment.leaveDeduction !== undefined ? payment.leaveDeduction : (employee.leaveDeduction || 0));
    const excessDaysCount = Number(payment.excessLeaveDays !== undefined ? payment.excessLeaveDays : (employee.excessLeaveDays || 0));
    const grossEarnings = basicAmount + commAmount + otAmount;
    const netDisbursed = Number(payment.totalAmount !== undefined ? payment.totalAmount : Math.max(0, grossEarnings - advanceAmount - leaveDeductionAmount));

    const tableRows = [
      ['Basic Monthly Salary', 'Fixed contract basic monthly pay', `LKR ${basicAmount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`],
      ['Teaching Commission Payout (60%)', `60% share from student subject payments & commission for ${payMonth}`, `LKR ${commAmount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`],
      ...(otAmount > 0 ? [
        ['Overtime (OT) Allowance', `${otHours > 0 ? `${otHours} hours approved overtime` : 'Overtime compensation'} for ${payMonth}`, `LKR ${otAmount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`]
      ] : []),
      ['Total Gross Earnings', 'Sum of basic salary, commission, and overtime allowance', `LKR ${grossEarnings.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`],
      ...(advanceAmount > 0 ? [
        ['Salary Advance Deduction', `Advance deduction applied for ${payMonth}`, `- LKR ${advanceAmount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`]
      ] : []),
      ...(leaveDeductionAmount > 0 ? [
        ['Excess Leave Salary Deduction', `${excessDaysCount > 0 ? `${excessDaysCount} excess leave day(s) deducted` : 'Leave quota excess deduction'} for ${payMonth}`, `- LKR ${leaveDeductionAmount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`]
      ] : []),
      ['Statutory Deductions (EPF/ETF/Tax)', 'No deductions applied for current payout', 'LKR 0.00'],
      ['NET SALARY DISBURSED', 'Final confirmed disbursement amount credited', `LKR ${netDisbursed.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`]
    ];

    autoTable(doc, {
      startY: currentY,
      margin: { left: marginLeft, right: marginRight },
      head: [['COMPENSATION ITEM', 'DESCRIPTION & SCOPE', 'AMOUNT (LKR)']],
      body: tableRows,
      theme: 'grid',
      headStyles: {
        fillColor: brandBlue,
        textColor: [255, 255, 255],
        font: 'helvetica',
        fontStyle: 'bold',
        fontSize: 8.5,
        cellPadding: 3.5,
        halign: 'left'
      },
      columnStyles: {
        0: { cellWidth: 55, fontStyle: 'bold', textColor: darkGray, fontSize: 8.5 },
        1: { cellWidth: 'auto', textColor: textGray, fontSize: 8 },
        2: { cellWidth: 42, halign: 'right', fontStyle: 'bold', textColor: darkGray, fontSize: 8.5 }
      },
      didParseCell: (data) => {
        // Highlight Total row and Net Salary row
        if (data.row.index === 2) {
          data.cell.styles.fillColor = [241, 245, 249];
          data.cell.styles.fontStyle = 'bold';
        }
        if (data.row.index === tableRows.length - 1) {
          data.cell.styles.fillColor = brandTint; // dynamic theme soft tint highlight
          data.cell.styles.textColor = brandBlue;
          data.cell.styles.fontSize = 9.5;
          data.cell.styles.fontStyle = 'bold';
        }
      }
    });

    currentY = doc.lastAutoTable.finalY + 12;

    // 6. Signatures & Official Certification Block
    const sigBlockHeight = 28;
    const colWidth = (contentWidth - 20) / 3;

    // Signatures: Prepared By | Verified By | Employee Acknowledgment
    const sig1X = marginLeft;
    const sig2X = marginLeft + colWidth + 10;
    const sig3X = marginLeft + (colWidth + 10) * 2;

    doc.setDrawColor(...lightBorder);
    doc.line(sig1X, currentY + 18, sig1X + colWidth, currentY + 18);
    doc.line(sig2X, currentY + 18, sig2X + colWidth, currentY + 18);
    doc.line(sig3X, currentY + 18, sig3X + colWidth, currentY + 18);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(...darkGray);
    doc.text('Prepared By', sig1X + colWidth / 2, currentY + 22, { align: 'center' });
    doc.text('Authorized Finance Officer', sig2X + colWidth / 2, currentY + 22, { align: 'center' });
    doc.text('Employee Signature', sig3X + colWidth / 2, currentY + 22, { align: 'center' });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(...textGray);
    doc.text('Accounts Department', sig1X + colWidth / 2, currentY + 26, { align: 'center' });
    doc.text(instShortName, sig2X + colWidth / 2, currentY + 26, { align: 'center' });
    doc.text('Recipient Acknowledgment', sig3X + colWidth / 2, currentY + 26, { align: 'center' });

    currentY += sigBlockHeight + 10;

    // 7. Security Footer
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(148, 163, 184); // #94a3b8
    doc.text(
      `This document is an electronically authorized payment receipt generated by ${instShortName} LMS.`,
      pageWidth / 2,
      doc.internal.pageSize.getHeight() - 10,
      { align: 'center' }
    );
    doc.text(
      `Generated on ${new Date().toLocaleString()} • ${instShortName} Official Records`,
      pageWidth / 2,
      doc.internal.pageSize.getHeight() - 6.5,
      { align: 'center' }
    );

    // Save PDF
    const cleanEmpName = (employee.name || 'Employee').replace(/[^a-zA-Z0-9]/g, '_');
    const safeMonth = String(payMonth).replace(/[^a-zA-Z0-9]/g, '_');
    const headerSuffix = withHeader ? 'with-header' : 'without-header';
    const fileName = `Payment_Slip_${cleanEmpName}_${safeMonth}_${payYear}_${headerSuffix}.pdf`;
    doc.save(fileName);

    return true;
  } catch (error) {
    console.error('Error generating salary slip:', error);
    throw error;
  }
};
