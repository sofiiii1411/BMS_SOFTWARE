import React from 'react';
import { CheckCircle2, Download, Printer } from 'lucide-react';
import { SentinelPayOrder } from '../../services/sentinelPayService';

interface SentinelPayReceiptProps {
  order: SentinelPayOrder;
}

export const SentinelPayReceipt: React.FC<SentinelPayReceiptProps> = ({ order }) => {
  const isTest = order.status === 'test_successful' || order.mode === 'test';

  const handleDownload = () => {
    const lines = [
      'BMS SENTINELAI-X — SENTINELPAY RECEIPT',
      isTest ? '*** TEST PAYMENT (SIMULATED) ***' : 'VERIFIED PAYMENT RECEIPT',
      '======================================',
      `Receipt Number: ${order.receiptNumber || 'N/A'}`,
      `Booking ID: ${order.bookingId}`,
      `Payment Reference: ${order.paymentReference}`,
      `UPI Transaction Ref (UTR): ${order.submittedUtr || 'N/A'}`,
      `Customer Name: ${order.customerName}`,
      `Room Number: ${order.roomNumber}`,
      `Booking Duration: ${order.durationLabel}`,
      `Amount Paid: INR ${order.amountInr.toLocaleString('en-IN')}`,
      `Verification Status: ${order.status.toUpperCase()}`,
      `Verified By: ${order.verifiedBy || 'N/A'}`,
      `Verified At: ${order.verifiedAt || 'N/A'}`,
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `SentinelPay-Receipt-${order.paymentReference}.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      style={{
        position: 'relative',
        padding: 12,
        borderRadius: 10,
        background: isTest ? '#fffbeb' : '#ecfdf5',
        border: `1px solid ${isTest ? '#fde68a' : '#a7f3d0'}`,
        color: isTest ? '#92400e' : '#065f46',
        fontSize: 11.5,
        display: 'flex',
        flexDirection: 'column',
        gap: 4,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 800, fontSize: 12.5 }}>
          <CheckCircle2 size={16} />
          SentinelPay Receipt
        </span>
        {isTest && (
          <span
            style={{
              padding: '2px 7px',
              borderRadius: 999,
              background: '#f59e0b',
              color: '#ffffff',
              fontSize: 10,
              fontWeight: 800,
            }}
          >
            TEST PAYMENT
          </span>
        )}
      </div>
      <div><strong>Receipt #:</strong> {order.receiptNumber || 'N/A'}</div>
      <div><strong>Booking ID:</strong> {order.bookingId}</div>
      <div><strong>Payment Ref:</strong> {order.paymentReference}</div>
      <div><strong>UTR / Ref:</strong> {order.submittedUtr || 'N/A'}</div>
      <div><strong>Room:</strong> {order.roomNumber} • {order.durationLabel}</div>
      <div><strong>Amount:</strong> ₹{order.amountInr.toLocaleString('en-IN')}</div>
      <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
        <button
          type="button"
          onClick={handleDownload}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 5,
            padding: '5px 10px',
            borderRadius: 7,
            border: '1px solid currentColor',
            background: '#ffffff',
            color: 'inherit',
            fontSize: 11,
            fontWeight: 700,
            cursor: 'pointer',
          }}
        >
          <Download size={12} /> Download
        </button>
        <button
          type="button"
          onClick={() => window.print()}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 5,
            padding: '5px 10px',
            borderRadius: 7,
            border: '1px solid currentColor',
            background: '#ffffff',
            color: 'inherit',
            fontSize: 11,
            fontWeight: 700,
            cursor: 'pointer',
          }}
        >
          <Printer size={12} /> Print
        </button>
      </div>
    </div>
  );
};
